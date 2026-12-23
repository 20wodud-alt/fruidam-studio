import { NextResponse } from "next/server";
import { approvedAccess } from "@/lib/member-access";
import { requireMember } from "@/lib/commerce-auth";
import { CommerceError, commerceAccess } from "@/lib/commerce-store";
import { CoupangApiError, fetchCoupangOrders, type CoupangOrderStatus } from "@/lib/coupang-api";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

const ALLOWED_STATUSES = new Set<CoupangOrderStatus>([
  "ACCEPT",
  "INSTRUCT",
  "DEPARTURE",
  "DELIVERING",
  "FINAL_DELIVERY",
  "NONE_TRACKING",
]);

export async function GET(request: Request) {
  try {
    const member = await requireMember();
    if (!approvedAccess(member)) {
      throw new CommerceError("운영자 승인 완료 후 이용해주세요.", 403);
    }

    const state = await commerceAccess();
    const list = state.channelIntegrations?.[member.id] || [];
    const coupang = list.find(c => c.channel === "coupang" && c.enabled);

    if (!coupang || !coupang.apiKey) {
      return NextResponse.json(
        { error: "쿠팡 API 연동이 아직 등록되지 않았습니다. 마이페이지 > 연동 관리에서 키를 등록해주세요." },
        { status: 400 },
      );
    }
    if (!coupang.secretKey || !coupang.vendorId) {
      return NextResponse.json(
        { error: "쿠팡 연동에는 Access Key, Secret Key, 업체코드(Vendor ID)가 모두 필요합니다. 마이페이지 > 연동 관리에서 입력해주세요." },
        { status: 400 },
      );
    }

    const url = new URL(request.url);
    const start = url.searchParams.get("start") || "";
    const end = url.searchParams.get("end") || "";
    const statusParam = url.searchParams.get("status") || "";
    const statuses =
      statusParam && ALLOWED_STATUSES.has(statusParam as CoupangOrderStatus)
        ? [statusParam as CoupangOrderStatus]
        : undefined;

    const result = await fetchCoupangOrders({
      vendorId: coupang.vendorId.trim(),
      accessKey: coupang.apiKey.trim(),
      secretKey: coupang.secretKey.trim(),
      start,
      end,
      statuses,
    });

    return NextResponse.json(
      {
        ...result,
        vendorIdHint: coupang.vendorId.length > 3 ? `${coupang.vendorId.slice(0, 3)}•••` : "•••",
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof CoupangApiError || error instanceof CommerceError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: "쿠팡 주문을 불러오지 못했습니다. 잠시 후 다시 시도해주세요." },
      { status: 500 },
    );
  }
}
