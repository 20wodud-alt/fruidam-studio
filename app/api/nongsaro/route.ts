import { withApiAccess } from "@/lib/api-access";
import { NextResponse } from "next/server";
import { getNongsaroReferences } from "@/lib/nongsaro";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
async function handleGET(request: Request) {
  try {
    const q = new URL(request.url).searchParams.get("q") || "";
    return NextResponse.json(await getNongsaroReferences(q));
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "농사로 공공데이터를 조회하지 못했어요." }, { status: 400 });
  }
}

export const GET = withApiAccess(handleGET);
