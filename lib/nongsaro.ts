import { readNongsaroSettings } from "./nongsaro-settings";

export type NongsaroReference = { id: string; title: string; summary: string; sourceUrl: string; license: string };

const DEFAULT_PATH = "/service/varietyInfo/varietyList";

function decodeXml(value: string) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function pickTag(xml: string, tags: string[]) {
  for (const tag of tags) {
    const match = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i"));
    if (match?.[1]) {
      const cleaned = decodeXml(match[1]);
      if (cleaned) return cleaned;
    }
  }
  return "";
}

function parseNongsaroXml(xml: string): NongsaroReference[] {
  const resultCode = pickTag(xml, ["resultCode"]);
  const resultMsg = pickTag(xml, ["resultMsg"]);
  if (resultCode && !["00", "0", "200"].includes(resultCode)) {
    throw new Error(resultMsg || `농사로 API 오류 (${resultCode})`);
  }
  const blocks = Array.from(xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)).map(m => m[1]);
  return blocks.slice(0, 5).map((block, index) => {
    const title = pickTag(block, ["svcCodeNm", "cntntsSj", "prdlstNm", "cropName", "title"]) || `농사로 자료 ${index + 1}`;
    const summaryParts = [
      pickTag(block, ["mainChartrInfo", "chartrInfo", "summary", "cn", "content"]),
      pickTag(block, ["brtYear", "registDt", "frstRegistDt"]),
      pickTag(block, ["atpn", "caution", "useMthd"]),
    ].filter(Boolean);
    const id = pickTag(block, ["cntntsNo", "svcCode", "id"]) || `nongsaro-${index + 1}`;
    return {
      id,
      title: title.slice(0, 120),
      summary: (summaryParts.join(" · ") || title).slice(0, 500),
      sourceUrl: "https://www.nongsaro.go.kr",
      license: "농촌진흥청 농사로 공공데이터",
    };
  }).filter(item => item.title || item.summary);
}

export async function getNongsaroReferences(query = "") {
  const settings = await readNongsaroSettings();
  if (!settings.apiKey) {
    return {
      stage: "prepared" as const,
      configured: false,
      serviceName: settings.serviceName,
      items: [] as NongsaroReference[],
      message: "농사로 API 인증키를 등록하면 품종·원물 특성을 조회해 카피에 자연스럽게 반영합니다.",
    };
  }
  const path = (settings.endpointPath || DEFAULT_PATH).replace(/^\/+/, "");
  const cleanQuery = query.trim().slice(0, 40);
  const params = new URLSearchParams({
    apiKey: settings.apiKey,
    pageNo: "1",
    numOfRows: "5",
  });
  if (cleanQuery) params.set("sText", cleanQuery);

  const url = `https://api.nongsaro.go.kr/${path}?${params.toString()}`;
  const response = await fetch(url, { signal: AbortSignal.timeout(8000), cache: "no-store" });
  if (!response.ok) throw new Error(`농사로 API 응답 오류 (${response.status})`);
  const xml = await response.text();
  const items = parseNongsaroXml(xml);
  return {
    stage: "connected" as const,
    configured: true,
    serviceName: settings.serviceName || "품종정보 (varietyInfo)",
    items,
    message: items.length
      ? `농사로에서 참고 자료 ${items.length}건을 불러왔습니다.`
      : "농사로 API에 연결되었으나 일치하는 품종 자료가 없습니다.",
  };
}
