import { NextResponse } from "next/server";
import { approvedAccess } from "@/lib/member-access";
import { requireMember, sameOrigin } from "@/lib/commerce-auth";
import { CommerceError, commerceAccess } from "@/lib/commerce-store";
import { CoupangApiError, fetchCoupangProducts, updateCoupangVendorItem } from "@/lib/coupang-api";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

async function loadCoupangCreds(memberId: string) {
  const state = await commerceAccess();
  const coupang = (state.channelIntegrations?.[memberId] || []).find(
    c => c.channel === "coupang" && c.enabled,
  );
  if (!coupang || !coupang.apiKey || !coupang.secretKey || !coupang.vendorId) {
    throw new CommerceError(
      "쿠팡 API 연동 정보(Access Key · Secret Key · 업체코드)를 마이페이지 > 연동 관리에서 먼저 등록해주세요.",
      400,
    );
  }
  return {
    vendorId: coupang.vendorId.trim(),
    accessKey: coupang.apiKey.trim(),
    secretKey: coupang.secretKey.trim(),
  };
}

export async function GET() {
  try {
    const member = await requireMember();
    if (!approvedAccess(member)) {
      throw new CommerceError("운영자 승인 완료 후 이용해주세요.", 403);
    }
    const creds = await loadCoupangCreds(member.id);
    const result = await fetchCoupangProducts({ ...creds, maxProducts: 20 });
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof CoupangApiError || error instanceof CommerceError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: "쿠팡 상품 목록을 불러오지 못했습니다. 잠시 후 다시 시도해주세요." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const member = await requireMember();
    if (!approvedAccess(member)) {
      throw new CommerceError("운영자 승인 완료 후 이용해주세요.", 403);
    }
    const body = (await request.json()) as {
      vendorItemId?: unknown;
      action?: unknown;
      value?: unknown;
    };
    const vendorItemId = Number(body.vendorItemId || 0);
    const action = body.action;
    if (!vendorItemId || !Number.isSafeInteger(vendorItemId)) {
      return NextResponse.json({ error: "유효한 쿠팡 옵션 ID(vendorItemId)가 필요합니다." }, { status: 400 });
    }
    if (action !== "price" && action !== "quantity" && action !== "resume" && action !== "stop") {
      return NextResponse.json({ error: "지원하지 않는 변경 요청입니다." }, { status: 400 });
    }
    const creds = await loadCoupangCreds(member.id);
    await updateCoupangVendorItem({
      ...creds,
      vendorItemId,
      action,
      value: body.value !== undefined ? Number(body.value) : undefined,
    });
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof CoupangApiError || error instanceof CommerceError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: "쿠팡 상품 상태를 변경하지 못했습니다. 잠시 후 다시 시도해주세요." },
      { status: 500 },
    );
  }
}
