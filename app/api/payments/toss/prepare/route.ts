import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { requireApprovedMember, withApiAccess } from "@/lib/api-access";
import { sameOrigin } from "@/lib/commerce-auth";
import { CommerceError, commerceAccess } from "@/lib/commerce-store";
import { plans } from "@/lib/commerce";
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
    const input = await request.json();
    const kind = input.kind as "plan" | "wallet" | "order";

    let orderId = "";
    let amount = 0;
    let orderName = "";

    await commerceAccess(state => {
      const actor = state.members.find(m => m.id === member.id);
      if (!actor) throw new CommerceError("회원 정보를 찾을 수 없습니다.", 404);

      if (kind === "plan") {
        const plan = plans.find(p => p.id === input.plan);
        if (!plan) throw new CommerceError("결제할 요금제를 선택해주세요.");
        const nextId = `plan-${randomUUID()}`;
        state.purchases.unshift({
          id: nextId,
          memberId: actor.id,
          plan: plan.id,
          amount: plan.price,
          status: "pending",
          createdAt: new Date().toISOString(),
        });
        orderId = nextId;
        amount = plan.price;
        orderName = `산지록 ${plan.name}`;
      } else if (kind === "wallet") {
        const chargeAmount = Number(input.amount);
        if (!Number.isSafeInteger(chargeAmount) || chargeAmount < 1000 || chargeAmount > 50000000) {
          throw new CommerceError("충전 금액은 1,000원 이상 5,000만원 이하로 입력해주세요.");
        }
        const nextId = `wallet-${randomUUID()}`;
        const list = state.walletTransactions || [];
        list.unshift({
          id: randomUUID(),
          memberId: actor.id,
          wallet: "deposit",
          kind: "charge_request",
          amount: chargeAmount,
          balanceAfter: actor.depositBalance || 0,
          orderNo: nextId,
          memo: "토스페이먼츠 예치금 충전 대기",
          status: "pending",
          createdAt: new Date().toISOString(),
        });
        state.walletTransactions = list.slice(0, 2000);
        orderId = nextId;
        amount = chargeAmount;
        orderName = "산지록 예치금 충전";
      } else if (kind === "order") {
        const order = state.orders.find(o => o.id === input.orderId);
        if (!order || (actor.role !== "admin" && order.sellerId !== actor.id)) {
          throw new CommerceError("결제할 주문을 찾을 수 없습니다.", 404);
        }
        if (order.status !== "payment_pending") {
          throw new CommerceError("결제 대기 중인 주문만 결제할 수 있습니다.");
        }
        orderId = order.id;
        amount = order.amount;
        orderName = order.productName;
      } else {
        throw new CommerceError("지원하지 않는 결제 유형입니다.");
      }
    });

    if (!orderId || amount <= 0) throw new CommerceError("결제 정보를 준비하지 못했습니다.");

    return NextResponse.json({
      clientKey: getTossClientKey(),
      orderId,
      amount,
      orderName,
      customerName: member.name === "열매담" ? "산지록" : member.name,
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
            : "결제 준비 중 오류가 발생했습니다.",
      },
      { status: error instanceof CommerceError ? error.status : 400 }
    );
  }
}

export const POST = withApiAccess(handlePOST);
