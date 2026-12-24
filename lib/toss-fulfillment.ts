import { randomUUID } from "node:crypto";
import { plans, won, type CommerceState } from "@/lib/commerce";
import type { TossPaymentResponse } from "@/lib/toss-payments";

export function findPendingTossTarget(state: CommerceState, orderId: string) {
  const purchase = state.purchases.find(p => p.id === orderId);
  if (purchase) {
    return { kind: "plan" as const, amount: purchase.amount, memberId: purchase.memberId };
  }
  const walletTx = (state.walletTransactions || []).find(t => t.orderNo === orderId);
  if (walletTx) {
    return { kind: "wallet" as const, amount: walletTx.amount, memberId: walletTx.memberId };
  }
  const order = state.orders.find(o => o.id === orderId);
  if (order) {
    return { kind: "order" as const, amount: order.amount, memberId: order.sellerId };
  }
  return null;
}

export function applyTossPaymentResult(
  state: CommerceState,
  payment: TossPaymentResponse
) {
  const { orderId, paymentKey, status } = payment;
  const purchase = state.purchases.find(p => p.id === orderId);
  if (purchase) {
    purchase.paymentKey = paymentKey;
    if (status === "DONE" && purchase.status !== "paid") {
      purchase.status = "paid";
      const actor = state.members.find(m => m.id === purchase.memberId);
      const plan = plans.find(p => p.id === purchase.plan);
      if (actor && plan) {
        actor.plan = plan.id;
        actor.credits = (actor.credits || 0) + plan.count;
        if (plan.id !== "single") {
          const baseMs =
            actor.periodEnd && new Date(actor.periodEnd).getTime() > Date.now()
              ? new Date(actor.periodEnd).getTime()
              : Date.now();
          actor.periodEnd = new Date(baseMs + 30 * 24 * 60 * 60 * 1000).toISOString();
        }
        state.notices.unshift({
          id: randomUUID(),
          memberId: actor.id,
          title: "요금제 결제 완료",
          body: `${plan.name} (${won(plan.price)}) 결제가 완료되었습니다.`,
          createdAt: new Date().toISOString(),
          read: false,
        });
      }
    } else if (status === "CANCELED") {
      purchase.status = "cancelled";
    }
    return "plan" as const;
  }

  const walletTx = (state.walletTransactions || []).find(t => t.orderNo === orderId);
  if (walletTx) {
    if (status === "DONE" && walletTx.status !== "completed") {
      const actor = state.members.find(m => m.id === walletTx.memberId);
      if (actor) {
        actor.depositBalance = (actor.depositBalance || 0) + walletTx.amount;
        walletTx.kind = "charge";
        walletTx.status = "completed";
        walletTx.balanceAfter = actor.depositBalance;
        walletTx.memo = `토스페이먼츠 예치금 충전 (${won(walletTx.amount)})`;
        state.notices.unshift({
          id: randomUUID(),
          memberId: actor.id,
          title: "예치금 충전 완료",
          body: `예치금 ${won(walletTx.amount)} 충전이 완료되었습니다.`,
          createdAt: new Date().toISOString(),
          read: false,
        });
      }
    } else if (status === "CANCELED" || status === "ABORTED" || status === "EXPIRED") {
      walletTx.status = "rejected";
    }
    return "wallet" as const;
  }

  const order = state.orders.find(o => o.id === orderId);
  if (order) {
    order.paymentKey = paymentKey;
    if (status === "DONE" && order.status === "payment_pending") {
      order.status = "paid";
      state.notices.unshift({
        id: randomUUID(),
        memberId: order.sellerId,
        title: "주문 결제 완료",
        body: `${order.productName} (${won(order.amount)}) 결제가 확인되었습니다.`,
        createdAt: new Date().toISOString(),
        read: false,
      });
    } else if (status === "CANCELED") {
      order.status = "cancelled";
    }
    return "order" as const;
  }

  return null;
}
