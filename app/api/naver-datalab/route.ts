import { NextResponse } from "next/server";
import { withApiAccess } from "@/lib/api-access";

type TrendRequest = {
  keywords?: string[];
  startDate?: string;
  endDate?: string;
  timeUnit?: "date" | "week" | "month";
};

async function handlePOST(request: Request) {
  try {
    const body = (await request.json()) as TrendRequest;
    const keywords = (body.keywords || []).map(k => k.trim()).filter(Boolean).slice(0, 5);
    if (!keywords.length) {
      return NextResponse.json({ error: "검색할 키워드를 1개 이상 입력해주세요." }, { status: 400 });
    }

    const ncpId = request.headers.get("x-naver-client-id")?.trim() || process.env.NCP_API_KEY_ID?.trim() || process.env.NAVER_CLIENT_ID?.trim();
    const ncpKey = request.headers.get("x-naver-client-secret")?.trim() || process.env.NCP_API_KEY?.trim() || process.env.NAVER_CLIENT_SECRET?.trim();
    if (!ncpId || !ncpKey) {
      return NextResponse.json(
        {
          error: "네이버 클라우드(NAVER API HUB) 키가 설정되지 않았습니다. 우측 상단 '네이버 API 키 설정'에 Client ID / Secret을 입력하거나 .env.local에 NCP_API_KEY_ID, NCP_API_KEY를 추가해주세요.",
          needsKey: true,
        },
        { status: 400 },
      );
    }

    const end = body.endDate || new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
    const start = body.startDate || new Date(Date.now() - 365 * 86_400_000).toISOString().slice(0, 10);

    const payload = {
      startDate: start,
      endDate: end,
      timeUnit: body.timeUnit || "date",
      keywordGroups: keywords.map(kw => ({ groupName: kw, keywords: [kw] })),
    };

    const useLegacy = Boolean(!request.headers.get("x-naver-client-id") && !process.env.NCP_API_KEY_ID && process.env.NAVER_CLIENT_ID);
    const endpoint = useLegacy
      ? "https://openapi.naver.com/v1/datalab/search"
      : "https://naverapihub.apigw.ntruss.com/search-trend/v1/search";
    const headers: Record<string, string> = useLegacy
      ? { "Content-Type": "application/json", "X-Naver-Client-Id": ncpId, "X-Naver-Client-Secret": ncpKey }
      : { "Content-Type": "application/json", "X-NCP-APIGW-API-KEY-ID": ncpId, "X-NCP-APIGW-API-KEY": ncpKey };

    const res = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15_000),
    });

    const data = await res.json();
    if (!res.ok) {
      return NextResponse.json(
        { error: data?.error?.message || data?.errorMessage || `네이버 데이터랩 조회 실패 (${res.status})` },
        { status: res.status },
      );
    }
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "네이버 데이터랩 요청 중 오류가 발생했습니다." },
      { status: 500 },
    );
  }
}

export const POST = withApiAccess(handlePOST, "admin");
