"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowRight, CheckCircle2, Copy, Landmark, LoaderCircle, XCircle } from "lucide-react";
import { ServiceHeader } from "@/components/service-header";
import { ServiceFooter } from "@/components/service-footer";
import { won } from "@/lib/commerce";
import "@/app/commerce.css";

type ConfirmResult = {
  ok: boolean;
  kind: "plan" | "wallet" | "order" | null;
  status: string;
  orderId: string;
  orderName: string;
  totalAmount: number;
  method?: string;
  virtualAccount?: {
    accountNumber: string;
    bankCode: string;
    bankName?: string;
    customerName: string;
    dueDate: string;
  } | null;
};

function TossSuccessContent() {
  const params = useSearchParams();
  const [state, setState] = useState<"loading" | "done" | "error">("loading");
  const [result, setResult] = useState<ConfirmResult | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const paymentKey = params.get("paymentKey") || "";
    const orderId = params.get("orderId") || "";
    const amount = Number(params.get("amount") || 0);
    if (!paymentKey || !orderId || !amount) {
      setState("error");
      setError("결제 확인 파라미터가 올바르지 않습니다.");
      return;
    }

    void fetch("/api/payments/toss/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paymentKey, orderId, amount }),
    })
      .then(async res => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "결제 승인에 실패했습니다.");
        setResult(data);
        setState("done");
      })
      .catch(e => {
        setError(e instanceof Error ? e.message : "결제 승인에 실패했습니다.");
        setState("error");
      });
  }, [params]);

  const nextHref =
    result?.kind === "wallet"
      ? "/mypage?tab=wallet"
      : result?.kind === "order"
      ? "/orders?tab=history"
      : "/mypage?tab=plan";

  return (
    <main className="fd-container fd-legal-main">
      <section className="fd-legal-card" style={{ textAlign: "center", alignItems: "center" }}>
        {state === "loading" && (
          <>
            <LoaderCircle className="spin" size={34} color="#315b42" />
            <h1 style={{ fontSize: 22 }}>결제를 확인하고 있습니다...</h1>
            <p className="fd-legal-meta">잠시만 기다려 주세요.</p>
          </>
        )}

        {state === "error" && (
          <>
            <XCircle size={38} color="#b55443" />
            <h1 style={{ fontSize: 22 }}>결제 승인에 실패했습니다</h1>
            <p className="fd-legal-meta">{error}</p>
            <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
              <a className="fd-button" href="/pricing">
                요금제로 돌아가기
              </a>
              <a className="fd-button outline" href="/mypage">
                마이페이지로 이동
              </a>
            </div>
          </>
        )}

        {state === "done" && result && (
          <>
            {result.virtualAccount ? (
              <>
                <Landmark size={38} color="#315b42" />
                <h1 style={{ fontSize: 22 }}>가상계좌가 발급되었습니다</h1>
                <p className="fd-legal-meta">
                  아래 계좌로 입금하시면 자동으로 결제 완료 처리됩니다.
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
                    <strong>상품명:</strong> {result.orderName}
                  </div>
                  <div>
                    <strong>입금 은행:</strong>{" "}
                    {result.virtualAccount.bankName || result.virtualAccount.bankCode}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <strong>계좌번호:</strong>{" "}
                    <code style={{ fontSize: 15, fontWeight: 800 }}>
                      {result.virtualAccount.accountNumber}
                    </code>
                    <button
                      type="button"
                      className="fd-button small outline"
                      onClick={() => {
                        void navigator.clipboard.writeText(result.virtualAccount!.accountNumber);
                        setCopied(true);
                      }}
                    >
                      <Copy size={13} /> {copied ? "복사됨" : "복사"}
                    </button>
                  </div>
                  <div>
                    <strong>입금 금액:</strong> {won(result.totalAmount)}
                  </div>
                  <div>
                    <strong>입금 기한:</strong>{" "}
                    {new Date(result.virtualAccount.dueDate).toLocaleString("ko-KR")}
                  </div>
                </div>
              </>
            ) : (
              <>
                <CheckCircle2 size={38} color="#315b42" />
                <h1 style={{ fontSize: 22 }}>결제가 완료되었습니다</h1>
                <p className="fd-legal-meta">
                  {result.orderName} · {won(result.totalAmount)} ({result.method || "카드"})
                </p>
              </>
            )}

            <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
              <a className="fd-button" href={nextHref}>
                확인하러 가기 <ArrowRight size={16} />
              </a>
            </div>
          </>
        )}
      </section>
    </main>
  );
}

export default function TossSuccessPage() {
  return (
    <div className="fd-app">
      <ServiceHeader active="/pricing" />
      <Suspense
        fallback={
          <main className="fd-container fd-legal-main">
            <section className="fd-legal-card" style={{ textAlign: "center" }}>
              <p>결제를 확인하고 있습니다...</p>
            </section>
          </main>
        }
      >
        <TossSuccessContent />
      </Suspense>
      <ServiceFooter />
    </div>
  );
}
