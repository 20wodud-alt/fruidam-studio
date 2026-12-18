import { NextResponse } from "next/server";
import { readAISettings } from "@/lib/ai-settings";
import { sameOrigin } from "@/lib/commerce-auth";
import { geminiError } from "@/lib/gemini-client";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const settings = await readAISettings();
    if (!settings.apiKey || !settings.enabled) {
      return NextResponse.json(
        { error: "고정밀 음성 인식을 사용하려면 운영 관리 > AI 연결 설정에서 Gemini 키를 연결해주세요." },
        { status: 503 }
      );
    }

    const form = await request.formData();
    const audio = form.get("audio");
    if (!(audio instanceof File)) {
      return NextResponse.json({ error: "음성 파일이 전달되지 않았습니다." }, { status: 400 });
    }
    if (audio.size === 0 || audio.size > 5_000_000) {
      return NextResponse.json(
        { error: "음성 길이가 너무 길거나 비어 있습니다. 5초 내외로 다시 말씀해주세요." },
        { status: 400 }
      );
    }

    const mimeType = (audio.type || "audio/webm").split(";")[0].trim();
    if (!mimeType.startsWith("audio/")) {
      return NextResponse.json({ error: "지원하지 않는 오디오 형식입니다." }, { status: 400 });
    }

    const base64 = Buffer.from(await audio.arrayBuffer()).toString("base64");
    const model = settings.model || "gemini-3.8-flash";
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": settings.apiKey,
        },
        signal: AbortSignal.timeout(20000),
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: "당신은 한국어 농산물·과일·식품 쇼핑몰 '산지록'의 음성 검색어 추출기입니다. 첨부된 음성을 듣고 사용자가 찾으려는 상품 검색어만 정확히 1줄로 출력하세요. (예: 제주 황금향, 샤인머스캣, 감홍사과, 설향 딸기). 따옴표·마침표·설명 없이 검색어 텍스트만 반환하고, 알아들을 수 없으면 빈 문자열을 반환하세요.",
                },
                {
                  inlineData: {
                    mimeType,
                    data: base64,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 60,
          },
        }),
      }
    );

    const data = await response.json();
    if (!response.ok) {
      throw new Error(
        geminiError(
          response.status,
          data.error?.status,
          data.error?.details?.find((d: { reason?: string }) => d.reason)?.reason
        )
      );
    }

    const rawText =
      data.candidates?.[0]?.content?.parts
        ?.map((p: { text?: string }) => p.text || "")
        .join(" ") || "";
    const text = rawText.replace(/["'`.,!?]/g, "").trim().slice(0, 80);

    return NextResponse.json({ text });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "음성 검색을 처리하지 못했습니다.",
      },
      { status: 400 }
    );
  }
}
