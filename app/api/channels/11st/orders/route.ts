import { NextResponse } from "next/server";
import { approvedAccess } from "@/lib/member-access";
import { requireMember } from "@/lib/commerce-auth";
import { CommerceError, commerceAccess } from "@/lib/commerce-store";
import { ElevenStApiError, fetchElevenStOrders } from "@/lib/elevenst-api";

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
    const eleven = (state.channelIntegrations?.[member.id] || []).find(
      c => c.channel === "11st" && c.enabled,
    );

    if (!eleven || !eleven.apiKey) {
      return NextResponse.json(
        { error: "11번가 Open API Key를 마이페이지 > 연동 관리에서 먼저 등록해주세요." },
        { status: 400 },
      );
    }

    const url = new URL(request.url);
    const start = url.searchParams.get("start") || "";
    const end = url.searchParams.get("end") || "";

    const result = await fetchElevenStOrders({
      apiKey: eleven.apiKey.trim(),
      start,
      end,
    });

    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof ElevenStApiError || error instanceof CommerceError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    const detail = error instanceof Error ? error.message.slice(0, 140) : "";
    return NextResponse.json(
      { error: `11번가 주문을 불러오지 못했습니다.${detail ? ` (${detail})` : " 잠시 후 다시 시도해주세요."}` },
      { status: 500 },
    );
  }
}
