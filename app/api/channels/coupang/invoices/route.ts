import { NextResponse } from "next/server";
import { approvedAccess } from "@/lib/member-access";
import { requireMember, sameOrigin } from "@/lib/commerce-auth";
import { CommerceError, commerceAccess } from "@/lib/commerce-store";
import { CoupangApiError, uploadCoupangInvoices, type CoupangInvoiceInput } from "@/lib/coupang-api";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const member = await requireMember();
    if (!approvedAccess(member)) {
      throw new CommerceError("운영자 승인 완료 후 이용해주세요.", 403);
    }

    const body = (await request.json()) as { invoices?: unknown };
    const rawList = Array.isArray(body.invoices) ? body.invoices : [];
    if (!rawList.length || rawList.length > 50) {
      return NextResponse.json(
        { error: "한 번에 1~50건의 송장을 전송할 수 있습니다." },
        { status: 400 },
      );
    }

    const invoices: CoupangInvoiceInput[] = [];
    for (const row of rawList) {
      if (!row || typeof row !== "object") continue;
      const r = row as Record<string, unknown>;
      const shipmentBoxId = String(r.shipmentBoxId ?? "").trim();
      const orderId = String(r.orderId ?? "").trim();
      const vendorItemId = Number(r.vendorItemId || 0);
      const carrier = String(r.carrier ?? "").trim();
      const invoiceNumber = String(r.invoiceNumber ?? "").trim();
      if (!shipmentBoxId || !orderId || !vendorItemId || !carrier || !invoiceNumber) {
        return NextResponse.json(
          { error: "배송번호·주문번호·옵션ID·택배사·송장번호를 모두 확인해주세요." },
          { status: 400 },
        );
      }
      invoices.push({ shipmentBoxId, orderId, vendorItemId, carrier, invoiceNumber });
    }

    const state = await commerceAccess();
    const coupang = (state.channelIntegrations?.[member.id] || []).find(
      c => c.channel === "coupang" && c.enabled,
    );
    if (!coupang || !coupang.apiKey || !coupang.secretKey || !coupang.vendorId) {
      return NextResponse.json(
        { error: "쿠팡 API 연동 정보(Access Key · Secret Key · 업체코드)를 마이페이지 > 연동 관리에서 먼저 등록해주세요." },
        { status: 400 },
      );
    }

    const result = await uploadCoupangInvoices({
      vendorId: coupang.vendorId.trim(),
      accessKey: coupang.apiKey.trim(),
      secretKey: coupang.secretKey.trim(),
      invoices,
    });

    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof CoupangApiError || error instanceof CommerceError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: "쿠팡 송장 전송에 실패했습니다. 잠시 후 다시 시도해주세요." },
      { status: 500 },
    );
  }
}
