import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { requireApprovedMember, withApiAccess } from "@/lib/api-access";
import { sameOrigin } from "@/lib/commerce-auth";
import { CommerceError, commerceAccess } from "@/lib/commerce-store";
import { isTrialActive, publicMember, subscribed } from "@/lib/commerce";

export const runtime = "nodejs";

async function handlePOST(request: Request) {
  try {
    sameOrigin(request);
    const member = await requireApprovedMember();
    let updatedMember = null as ReturnType<typeof publicMember> | null;
    let untilIso = "";

    await commerceAccess(state => {
      const actor = state.members.find(m => m.id === member.id);
      if (!actor) throw new CommerceError("회원 정보를 찾을 수 없습니다.", 404);

      const trialActive = isTrialActive(actor);
      const subActive = subscribed(actor);
      if (!subActive && !actor.autoRenew) {
        throw new CommerceError("해지할 구독 또는 무료 체험이 없습니다.", 400);
      }

      actor.autoRenew = false;
      actor.cancelAtPeriodEnd = true;
      actor.canceledAt = new Date().toISOString();

      const untilDate = actor.periodEnd && new Date(actor.periodEnd).getTime() > Date.now()
        ? actor.periodEnd
        : actor.trialEndsAt || "";
      untilIso = untilDate;
      const untilLabel = untilDate ? new Date(untilDate).toLocaleDateString("ko-KR") : "현재 기간 종료일";

      state.notices.unshift({
        id: randomUUID(),
        memberId: actor.id,
        title: trialActive ? "무료 체험 해지 예약 완료" : "구독 해지 예약 완료",
        body: trialActive
          ? `해지 예약이 완료되어 기본 구독으로 자동 전환되지 않습니다. ${untilLabel}까지 무료 체험을 계속 이용할 수 있습니다.`
          : `자동결제가 중지되었습니다. 남은 이용 기간(${untilLabel})까지 기존 혜택을 그대로 이용할 수 있습니다.`,
        createdAt: new Date().toISOString(),
        read: false,
      });

      updatedMember = publicMember(actor);
    });

    return NextResponse.json({
      ok: true,
      until: untilIso || null,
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
            : "해지 예약 처리에 실패했습니다.",
      },
      { status: error instanceof CommerceError ? error.status : 400 }
    );
  }
}

export const POST = withApiAccess(handlePOST);
