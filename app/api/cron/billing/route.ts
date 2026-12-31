import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { commerceAccess } from "@/lib/commerce-store";
import { plans, won, type PlanId } from "@/lib/commerce";
import { isTossConfigured, tossChargeBillingKey } from "@/lib/toss-payments";

export const runtime = "nodejs";
export const maxDuration = 60;

type ChargeCandidate = {
  memberId: string;
  billingKey: string;
  customerKey: string;
  email: string;
  name: string;
  targetPlan: PlanId;
  amount: number;
  reason: "trial_conversion" | "renewal";
};

function authorized(request: Request) {
  const secret = (process.env.CRON_SECRET || "").trim();
  if (!secret) return false;
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

export async function GET(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isTossConfigured()) {
    return NextResponse.json({ ok: false, skipped: "toss_not_configured" }, { status: 503 });
  }

  const nowMs = Date.now();
  const state = await commerceAccess();
  const candidates: ChargeCandidate[] = [];

  for (const m of state.members) {
    if (!m.autoRenew || m.cancelAtPeriodEnd || !m.billingKey || !m.customerKey) continue;

    const hasActivePeriod = !!m.periodEnd && new Date(m.periodEnd).getTime() > nowMs;
    const trialDue =
      !!m.trialEndsAt &&
      new Date(m.trialEndsAt).getTime() <= nowMs &&
      (!m.plan || m.plan === "single") &&
      !hasActivePeriod;
    const renewalDue =
      !!m.periodEnd &&
      new Date(m.periodEnd).getTime() <= nowMs &&
      !!m.plan &&
      m.plan !== "single";

    if (!trialDue && !renewalDue) continue;

    const targetPlanId: PlanId =
      trialDue
        ? m.nextBillingPlan && m.nextBillingPlan !== "single"
          ? m.nextBillingPlan
          : "basic"
        : m.nextBillingPlan && m.nextBillingPlan !== "single"
        ? m.nextBillingPlan
        : m.plan!;
    const plan = plans.find(p => p.id === targetPlanId);
    if (!plan) continue;

    candidates.push({
      memberId: m.id,
      billingKey: m.billingKey,
      customerKey: m.customerKey,
      email: m.email,
      name: m.name === "열매담" ? "산지훅" : m.name,
      targetPlan: plan.id,
      amount: plan.price,
      reason: trialDue ? "trial_conversion" : "renewal",
    });
  }

  const results: Array<{ memberId: string; status: "charged" | "failed"; error?: string }> = [];

  for (const c of candidates) {
    const orderId = `sub-${randomUUID()}`;
    const plan = plans.find(p => p.id === c.targetPlan)!;
    const orderName =
      c.reason === "trial_conversion"
        ? `산지훅 ${plan.name} (3일 무료 체험 자동 전환)`
        : `산지훅 ${plan.name} 정기결제`;

    try {
      const payment = await tossChargeBillingKey({
        billingKey: c.billingKey,
        customerKey: c.customerKey,
        amount: c.amount,
        orderId,
        orderName,
        customerEmail: c.email,
        customerName: c.name,
      });

      await commerceAccess(s => {
        const actor = s.members.find(m => m.id === c.memberId);
        if (!actor) return;
        const paidAt = new Date();
        const nextPeriodEnd = new Date(paidAt.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();

        actor.plan = plan.id;
        actor.credits = (actor.credits || 0) + plan.count;
        actor.periodEnd = nextPeriodEnd;
        actor.nextBillingPlan = plan.id;
        actor.autoRenew = true;
        actor.cancelAtPeriodEnd = false;
        actor.lastBillingError = undefined;

        s.purchases.unshift({
          id: orderId,
          memberId: actor.id,
          plan: plan.id,
          amount: c.amount,
          status: "paid",
          paymentKey: payment.paymentKey,
          createdAt: paidAt.toISOString(),
        });

        s.notices.unshift({
          id: randomUUID(),
          memberId: actor.id,
          title: c.reason === "trial_conversion" ? "무료 체험 종료 · 기본 구독 전환" : "월 구독 자동결제 완료",
          body: `${plan.name}(${won(c.amount)}) 결제가 완료되었습니다. 다음 이용 기한은 ${new Date(nextPeriodEnd).toLocaleDateString("ko-KR")}입니다.`,
          createdAt: paidAt.toISOString(),
          read: false,
        });
      });

      results.push({ memberId: c.memberId, status: "charged" });
    } catch (error) {
      const msg = error instanceof Error ? error.message : "자동결제 실패";
      await commerceAccess(s => {
        const actor = s.members.find(m => m.id === c.memberId);
        if (!actor) return;
        actor.lastBillingError = msg;
        actor.autoRenew = false;
        s.notices.unshift({
          id: randomUUID(),
          memberId: actor.id,
          title: "자동결제 실패 안내",
          body: `${plan.name} 자동결제에 실패했습니다(${msg}). 마이페이지에서 카드 또는 요금제를 확인해주세요.`,
          createdAt: new Date().toISOString(),
          read: false,
        });
      });
      results.push({ memberId: c.memberId, status: "failed", error: msg });
    }
  }

  return NextResponse.json({
    ok: true,
    checked: candidates.length,
    charged: results.filter(r => r.status === "charged").length,
    failed: results.filter(r => r.status === "failed").length,
    results,
  });
}
