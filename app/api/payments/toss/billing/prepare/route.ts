import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { requireApprovedMember, withApiAccess } from "@/lib/api-access";
import { sameOrigin } from "@/lib/commerce-auth";
import { CommerceError, commerceAccess } from "@/lib/commerce-store";
import { plans, subscribed, type PlanId } from "@/lib/commerce";
import { getTossClientKey, isTossConfigured } from "@/lib/toss-payments";

export const runtime = "nodejs";

async function handlePOST(request: Request) {
  try {
    sameOrigin(request);
    if (!isTossConfigured()) {
      throw new CommerceError(
        "토스페이먼츠 API 키가 아직 연결되지 않았습니다. 환경변수를 설정해주세요.",
        503
      );
    }
    const member = await requireApprovedMember();
    const input = await request.json().catch(() => ({}));
    const requestedPlan: PlanId =
      input.plan === "season" || input.plan === "team" || input.plan === "basic"
        ? input.plan
        : "basic";
    const chosenPlan = plans.find(p => p.id === requestedPlan)!;
    let customerKey = "";

    await commerceAccess(state => {
      const actor = state.members.find(m => m.id === member.id);
      if (!actor) throw new CommerceError("회원 정보를 찾을 수 없습니다.", 404);
      if (actor.trialUsed) {
        throw new CommerceError("이미 3일 무료 체험을 이용하신 계정입니다.", 409);
      }
      if (subscribed(actor) && actor.plan && actor.plan !== "single") {
        throw new CommerceError("현재 유료 구독을 이용 중입니다.", 409);
      }
      if (!actor.customerKey) {
        const cleanId = actor.id.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24) || randomUUID().slice(0, 12);
        actor.customerKey = `sh_${cleanId}_${randomUUID().slice(0, 8)}`;
      }
      actor.nextBillingPlan = chosenPlan.id;
      customerKey = actor.customerKey;
    });

    return NextResponse.json({
      clientKey: getTossClientKey(),
      customerKey,
      plan: chosenPlan.id,
      planName: chosenPlan.name,
      customerName: member.name === "열매담" ? "산지훅" : member.name,
      customerEmail: member.email,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof CommerceError
            ? error.message
            : error instanceof Error
            ? error.message
            : "카드 등록 준비 중 오류가 발생했습니다.",
      },
      { status: error instanceof CommerceError ? error.status : 400 }
    );
  }
}

export const POST = withApiAccess(handlePOST);
