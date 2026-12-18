import { NextResponse } from "next/server";
import { requireApprovedMember, withApiAccess } from "@/lib/api-access";
import { sameOrigin } from "@/lib/commerce-auth";
import { CommerceError, commerceAccess } from "@/lib/commerce-store";
import { isTossConfigured, tossCancelPayment } from "@/lib/toss-payments";

export const runtime = "nodejs";

async function handlePOST(request: Request) {
  try {
    sameOrigin(request);
    if (!isTossConfigured()) {
      throw new CommerceError("토스페이먼츠 API 키가 설정되어 있지 않습니다.", 503);
    }
    const member = await requireApprovedMember();
    const input = await request.json();
    const orderId = typeof input.orderId === "string" ? input.orderId.trim() : "";
    const cancelReason =
      typeof input.cancelReason === "string" && input.cancelReason.trim()
        ? input.cancelReason.trim().slice(0, 200)
        : "고객 요청에 의한 결제 취소";

    if (!orderId) throw new CommerceError("취소할 주문 번호가 필요합니다.");

    const state = await commerceAccess();
    const order = state.orders.find(o => o.id === orderId);
    const purchase = !order ? state.purchases.find(p => p.id === orderId) : undefined;
    const target = order || purchase;
    if (!target) throw new CommerceError("결제 내역을 찾을 수 없습니다.", 404);

    const ownerId = order ? order.sellerId : purchase!.memberId;
    if (member.role !== "admin" && ownerId !== member.id) {
      throw new CommerceError("결제 취소 권한이 없습니다.", 403);
    }
    if (!target.paymentKey) {
      throw new CommerceError("PG 결제 키가 없는 주문입니다.");
    }

    const cancelled = await tossCancelPayment({
      paymentKey: target.paymentKey,
      cancelReason,
      cancelAmount: typeof input.cancelAmount === "number" ? input.cancelAmount : undefined,
    });

    await commerceAccess(s => {
      const o = s.orders.find(item => item.id === orderId);
      if (o) o.status = "cancelled";
      const p = s.purchases.find(item => item.id === orderId);
      if (p) p.status = "cancelled";
    });

    return NextResponse.json({
      ok: true,
      status: cancelled.status,
      orderId,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof CommerceError
            ? error.message
            : error instanceof Error
            ? error.message
            : "결제 취소에 실패했습니다.",
      },
      { status: error instanceof CommerceError ? error.status : 400 }
    );
  }
}

export const POST = withApiAccess(handlePOST);
