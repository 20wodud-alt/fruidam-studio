import { NextResponse } from "next/server";
import { commerceAccess } from "@/lib/commerce-store";
import { applyTossPaymentResult } from "@/lib/toss-fulfillment";
import { isTossConfigured, tossGetPayment } from "@/lib/toss-payments";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    if (!isTossConfigured()) {
      return NextResponse.json({ error: "Not configured" }, { status: 503 });
    }
    const body = await request.json().catch(() => ({}));
    const paymentKey =
      typeof body?.data?.paymentKey === "string"
        ? body.data.paymentKey
        : typeof body?.paymentKey === "string"
        ? body.paymentKey
        : "";

    if (!paymentKey) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    // Always verify webhook payload directly against Toss Payments API.
    const verified = await tossGetPayment(paymentKey);
    await commerceAccess(state => {
      applyTossPaymentResult(state, verified);
    });

    return NextResponse.json({ ok: true, status: verified.status });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Webhook error" },
      { status: 400 }
    );
  }
}
