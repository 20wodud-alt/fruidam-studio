"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowRight, CheckCircle2, LoaderCircle, XCircle } from "lucide-react";
import { ServiceHeader } from "@/components/service-header";
import { ServiceFooter } from "@/components/service-footer";
import { won } from "@/lib/commerce";
import "@/app/commerce.css";

type IssueResult = {
  ok: boolean;
  cardHint: string;
  trialEndsAt: string;
  nextBillingPlan: string;
  nextBillingPlanName?: string;
  nextBillingAmount: number;
};

function BillingSuccessContent() {
  const params = useSearchParams();
  const authKey = params.get("authKey") || "";
  const customerKey = params.get("customerKey") || "";
  const plan = params.get("plan") || "";
  const missingParams = !authKey || !customerKey;
  const [state, setState] = useState<"loading" | "done" | "error">("loading");
  const [result, setResult] = useState<IssueResult | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (missingParams) return;

    void fetch("/api/payments/toss/billing/issue", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ authKey, customerKey, ...(plan ? { plan } : {}) }),
    })
      .then(async res => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "카드 등록 및 체험 시작에 실패했습니다.");
        setResult(data);
        setState("done");
      })
      .catch(e => {
        setError(e instanceof Error ? e.message : "카드 등록 및 체험 시작에 실패했습니다.");
        setState("error");
      });
  }, [authKey, customerKey, plan, missingParams]);

  const effectiveState = missingParams ? "error" : state;
  const effectiveError = missingParams ? "카드 등록 확인 파라미터가 올바르지 않습니다." : error;

  return (
    <main className="fd-container fd-legal-main">
      <section className="fd-legal-card" style={{ textAlign: "center", alignItems: "center" }}>
        {effectiveState === "loading" && (
          <>
            <LoaderCircle className="spin" size={34} color="#315b42" />
            <h1 style={{ fontSize: 22 }}>카드를 등록하고 있습니다...</h1>
            <p className="fd-legal-meta">잠시만 기다려 주세요.</p>
          </>
        )}

        {effectiveState === "error" && (
          <>
            <XCircle size={38} color="#b55443" />
            <h1 style={{ fontSize: 22 }}>카드 등록에 실패했습니다</h1>
            <p className="fd-legal-meta">{effectiveError}</p>
            <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
              <a className="fd-button" href="/pricing">
                요금제로 돌아가기
              </a>
              <a className="fd-button outline" href="/mypage?tab=plan">
                마이페이지로 이동
              </a>
            </div>
          </>
        )}

        {effectiveState === "done" && result && (
          <>
            <CheckCircle2 size={38} color="#315b42" />
            <h1 style={{ fontSize: 22 }}>3일 무료 체험이 시작되었습니다</h1>
            <p className="fd-legal-meta">
              카드 등록이 완료되었으며 지금 바로 체험을 이용할 수 있습니다.
            </p>
            <div
              style={{
                width: "100%",
                maxWidth: 440,
                padding: "18px 20px",
                borderRadius: 12,
                background: "#f4f8f4",
                border: "1px solid #cfe0d2",
                textAlign: "left",
                display: "flex",
                flexDirection: "column",
                gap: 8,
                fontSize: 13.5,
              }}
            >
              <div>
                <strong>등록 카드:</strong> {result.cardHint}
              </div>
              <div>
                <strong>무료 체험 종료:</strong>{" "}
                {new Date(result.trialEndsAt).toLocaleString("ko-KR")}
              </div>
              <div>
                <strong>자동 전환 예정:</strong> {result.nextBillingPlanName || "기본 구독"} ({won(result.nextBillingAmount)}/월)
              </div>
              <p style={{ margin: "6px 0 0", fontSize: 12.5, color: "#4e5e54" }}>
                체험 종료 전에 마이페이지에서 해지하면 결제되지 않으며, 남은 체험 기간은 끝까지 유지됩니다.
              </p>
            </div>
            <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
              <a className="fd-button" href="/mypage?tab=plan">
                이용권 관리 보기 <ArrowRight size={16} />
              </a>
              <a className="fd-button outline" href="/studio">
                스튜디오 열기
              </a>
            </div>
          </>
        )}
      </section>
    </main>
  );
}

export default function BillingSuccessPage() {
  return (
    <div className="fd-app">
      <ServiceHeader active="/pricing" />
      <Suspense fallback={<main className="fd-container fd-legal-main"><LoaderCircle className="spin" size={28} /></main>}>
        <BillingSuccessContent />
      </Suspense>
      <ServiceFooter />
    </div>
  );
}
