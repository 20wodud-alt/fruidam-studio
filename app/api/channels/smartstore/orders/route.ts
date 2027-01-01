import { NextResponse } from "next/server";
import { approvedAccess } from "@/lib/member-access";
import { requireMember } from "@/lib/commerce-auth";
import { CommerceError, commerceAccess } from "@/lib/commerce-store";
import { fetchSmartStoreOrders, SmartStoreApiError } from "@/lib/smartstore-api";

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
    const smart = (state.channelIntegrations?.[member.id] || []).find(
      c => c.channel === "smartstore" && c.enabled,
    );

    if (!smart || !smart.apiKey || !smart.secretKey) {
      return NextResponse.json(
        { error: "스마트스토어 연동 정보(애플리케이션 ID · 시크릿)를 마이페이지 > 연동 관리에서 먼저 등록해주세요." },
        { status: 400 },
      );
    }

    const url = new URL(request.url);
    const start = url.searchParams.get("start") || "";
    const end = url.searchParams.get("end") || "";

    const result = await fetchSmartStoreOrders({
      clientId: smart.apiKey.trim(),
      clientSecret: smart.secretKey.trim(),
      start,
      end,
    });

    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof SmartStoreApiError || error instanceof CommerceError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: "스마트스토어 주문을 불러오지 못했습니다. 잠시 후 다시 시도해주세요." },
      { status: 500 },
    );
  }
}
