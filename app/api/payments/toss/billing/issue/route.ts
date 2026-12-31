import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { requireApprovedMember, withApiAccess } from "@/lib/api-access";
import { sameOrigin } from "@/lib/commerce-auth";
import { CommerceError, commerceAccess } from "@/lib/commerce-store";
import { plans, won } from "@/lib/commerce";
import { isTossConfigured, tossIssueBillingKey } from "@/lib/toss-payments";

export const runtime = "nodejs";

function maskCardHint(company?: string, number?: string) {
  const digits = (number || "").replace(/\s+/g, "");
  const last4 = digits.length >= 4 ? digits.slice(-4) : "";
  const label = (company || "카드").trim();
  return last4 ? `${label} •••• ${last4}` : label;
}

async function handlePOST(request: Request) {
  try {
    sameOrigin(request);
    if (!isTossConfigured()) {
      throw new CommerceError("토스페이먼츠 API 키가 설정되어 있지 않습니다.", 503);
    }
    const member = await requireApprovedMember();
    const input = await request.json();
    const authKey = typeof input.authKey === "string" ? input.authKey.trim() : "";
    const customerKey = typeof input.customerKey === "string" ? input.customerKey.trim() : "";

    if (!authKey || !customerKey) {
      throw new CommerceError("카드 인증 정보가 올바르지 않습니다.");
    }

    const current = await commerceAccess();
    const actorBefore = current.members.find(m => m.id === member.id);
    if (!actorBefore) {
      throw new CommerceError("회원 정보를 찾을 수 없습니다.", 404);
    }
    if (actorBefore.customerKey !== customerKey) {
      throw new CommerceError("본인의 카드 등록 요청만 승인할 수 있습니다.", 403);
    }
    if (actorBefore.trialUsed) {
      throw new CommerceError("이미 3일 무료 체험을 이용하신 계정입니다.", 409);
    }

    const issued = await tossIssueBillingKey({ authKey, customerKey });
    const requestedPlan =
      input.plan === "season" || input.plan === "team" || input.plan === "basic"
        ? input.plan
        : actorBefore.nextBillingPlan && actorBefore.nextBillingPlan !== "single"
        ? actorBefore.nextBillingPlan
        : "basic";
    const targetPlan = plans.find(p => p.id === requestedPlan)!;
    const now = new Date();
    const trialEndsAt = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
    const cardHint = maskCardHint(issued.cardCompany, issued.card?.number || issued.cardNumber);

    await commerceAccess(state => {
      const actor = state.members.find(m => m.id === member.id);
      if (!actor) throw new CommerceError("회원 정보를 찾을 수 없습니다.", 404);
      actor.billingKey = issued.billingKey;
      actor.customerKey = issued.customerKey;
      actor.cardHint = cardHint;
      actor.trialStartedAt = now.toISOString();
      actor.trialEndsAt = trialEndsAt.toISOString();
      actor.trialUsed = true;
      actor.nextBillingPlan = targetPlan.id;
      actor.autoRenew = true;
      actor.cancelAtPeriodEnd = false;
      actor.canceledAt = undefined;
      actor.lastBillingError = undefined;

      state.notices.unshift({
        id: randomUUID(),
        memberId: actor.id,
        title: "3일 무료 체험 시작",
        body: `카드(${cardHint}) 등록이 완료되었습니다. ${trialEndsAt.toLocaleDateString("ko-KR")} 이후 해지하지 않으면 선택한 ${targetPlan.name}(${won(targetPlan.price)}/월)으로 자동 전환됩니다.`,
        createdAt: now.toISOString(),
        read: false,
      });
    });

    return NextResponse.json({
      ok: true,
      cardHint,
      trialEndsAt: trialEndsAt.toISOString(),
      nextBillingPlan: targetPlan.id,
      nextBillingPlanName: targetPlan.name,
      nextBillingAmount: targetPlan.price,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof CommerceError
            ? error.message
            : error instanceof Error
            ? error.message
            : "빌링키 발급 및 체험 등록에 실패했습니다.",
      },
      { status: error instanceof CommerceError ? error.status : 400 }
    );
  }
}

export const POST = withApiAccess(handlePOST);
