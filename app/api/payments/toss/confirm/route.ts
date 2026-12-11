import { NextResponse } from "next/server";
import { requireApprovedMember, withApiAccess } from "@/lib/api-access";
import { sameOrigin } from "@/lib/commerce-auth";
import { CommerceError, commerceAccess } from "@/lib/commerce-store";
import { applyTossPaymentResult, findPendingTossTarget } from "@/lib/toss-fulfillment";
import { isTossConfigured, tossBankName, tossConfirmPayment } from "@/lib/toss-payments";

export const runtime = "nodejs";

async function handlePOST(request: Request) {
  try {
    sameOrigin(request);
    if (!isTossConfigured()) {
      throw new CommerceError("토스페이먼츠 API 키가 설정되어 있지 않습니다.", 503);
    }
    const member = await requireApprovedMember();
    const input = await request.json();
    const paymentKey = typeof input.paymentKey === "string" ? input.paymentKey.trim() : "";
    const orderId = typeof input.orderId === "string" ? input.orderId.trim() : "";
    const amount = Number(input.amount);

    if (!paymentKey || !orderId || !Number.isFinite(amount) || amount <= 0) {
      throw new CommerceError("결제 승인 요청 정보가 올바르지 않습니다.");
    }

    const currentState = await commerceAccess();
    const target = findPendingTossTarget(currentState, orderId);
    if (!target) {
      throw new CommerceError("결제 대상 내역을 찾을 수 없습니다.", 404);
    }
    if (member.role !== "admin" && target.memberId !== member.id) {
      throw new CommerceError("본인의 결제 건만 승인할 수 있습니다.", 403);
    }
    if (target.amount !== amount) {
      throw new CommerceError("결제 금액이 주문 금액과 일치하지 않습니다.", 400);
    }

    const payment = await tossConfirmPayment({ paymentKey, orderId, amount });

    let resolvedKind: "plan" | "wallet" | "order" | null = null;
    await commerceAccess(state => {
      resolvedKind = applyTossPaymentResult(state, payment);
    });

    return NextResponse.json({
      ok: true,
      kind: resolvedKind,
      status: payment.status,
      orderId: payment.orderId,
      orderName: payment.orderName,
      totalAmount: payment.totalAmount,
      method: payment.method,
      virtualAccount: payment.virtualAccount
        ? {
            ...payment.virtualAccount,
            bankName: tossBankName(payment.virtualAccount.bankCode),
          }
        : null,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof CommerceError
            ? error.message
            : error instanceof Error
            ? error.message
            : "결제 승인 처리에 실패했습니다.",
      },
      { status: error instanceof CommerceError ? error.status : 400 }
    );
  }
}

export const POST = withApiAccess(handlePOST);
