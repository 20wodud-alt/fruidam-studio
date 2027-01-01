import { NextResponse } from "next/server";
import { sameOrigin } from "@/lib/commerce-auth";
import { verifyBusinessWithNts } from "@/lib/business-verify";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const input = await request.json();
    const result = await verifyBusinessWithNts({
      businessNumber: String(input.businessNumber || ""),
      representative: String(input.representative || ""),
      openingDate: String(input.openingDate || ""),
      businessName: String(input.businessName || ""),
    });
    return NextResponse.json(result, { status: result.ok ? 200 : 400 });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        verified: false,
        message:
          error instanceof Error
            ? error.message
            : "사업자 진위확인을 처리하지 못했습니다.",
      },
      { status: 400 }
    );
  }
}
