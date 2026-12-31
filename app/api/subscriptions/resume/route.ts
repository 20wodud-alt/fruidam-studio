import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { requireApprovedMember, withApiAccess } from "@/lib/api-access";
import { sameOrigin } from "@/lib/commerce-auth";
import { CommerceError, commerceAccess } from "@/lib/commerce-store";
import { isTrialActive, plans, publicMember, subscribed, won } from "@/lib/commerce";

export const runtime = "nodejs";

async function handlePOST(request: Request) {
  try {
    sameOrigin(request);
    const member = await requireApprovedMember();
    let updatedMember = null as ReturnType<typeof publicMember> | null;

    await commerceAccess(state => {
      const actor = state.members.find(m => m.id === member.id);
      if (!actor) throw new CommerceError("회원 정보를 찾을 수 없습니다.", 404);
      if (!actor.billingKey || !actor.customerKey) {
        throw new CommerceError("등록된 자동결제 카드가 없어 해지를 철회할 수 없습니다.", 400);
      }
      if (!subscribed(actor) && !isTrialActive(actor)) {
        throw new CommerceError("이용 기간이 이미 종료되었습니다. 요금제 페이지에서 다시 시작해주세요.", 400);
      }

      actor.autoRenew = true;
      actor.cancelAtPeriodEnd = false;
      actor.canceledAt = undefined;
      actor.lastBillingError = undefined;
      const nextPlanId = actor.nextBillingPlan || (actor.plan && actor.plan !== "single" ? actor.plan : "basic");
      actor.nextBillingPlan = nextPlanId;
      const plan = plans.find(p => p.id === nextPlanId);

      state.notices.unshift({
        id: randomUUID(),
        memberId: actor.id,
        title: "자동결제 다시 켜기 완료",
        body: plan
          ? `해지 예약이 철회되었습니다. 이용 기간 종료 후 ${plan.name}(${won(plan.price)}/월)으로 자동 갱신됩니다.`
          : "해지 예약이 철회되었습니다.",
        createdAt: new Date().toISOString(),
        read: false,
      });

      updatedMember = publicMember(actor);
    });

    return NextResponse.json({
      ok: true,
      member: updatedMember,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof CommerceError
            ? error.message
            : error instanceof Error
            ? error.message
            : "해지 철회 처리에 실패했습니다.",
      },
      { status: error instanceof CommerceError ? error.status : 400 }
    );
  }
}

export const POST = withApiAccess(handlePOST);
