import { NextResponse } from "next/server";
import { approvedAccess } from "@/lib/member-access";
import { requireMember } from "@/lib/commerce-auth";
import { CommerceError, commerceAccess } from "@/lib/commerce-store";
import { CoupangApiError, fetchCoupangClaims } from "@/lib/coupang-api";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const member = await requireMember();
    if (!approvedAccess(member)) {
      throw new CommerceError("운영자 승인 완료 후 이용해주세요.", 403);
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

    const url = new URL(request.url);
    const start = url.searchParams.get("start") || "";
    const end = url.searchParams.get("end") || "";
    const kindParam = url.searchParams.get("kind") || "all";
    const kind = kindParam === "return" || kindParam === "exchange" ? kindParam : "all";

    const result = await fetchCoupangClaims({
      vendorId: coupang.vendorId.trim(),
      accessKey: coupang.apiKey.trim(),
      secretKey: coupang.secretKey.trim(),
      start,
      end,
      kind,
    });

    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof CoupangApiError || error instanceof CommerceError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: "쿠팡 반품·교환 내역을 불러오지 못했습니다. 잠시 후 다시 시도해주세요." },
      { status: 500 },
    );
  }
}
