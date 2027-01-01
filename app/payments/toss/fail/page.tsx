"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { XCircle } from "lucide-react";
import { ServiceHeader } from "@/components/service-header";
import { ServiceFooter } from "@/components/service-footer";
import "@/app/commerce.css";

function TossFailContent() {
  const params = useSearchParams();
  const code = params.get("code") || "";
  const message = params.get("message") || "결제가 취소되었거나 실패했습니다.";

  return (
    <main className="fd-container fd-legal-main">
      <section className="fd-legal-card" style={{ textAlign: "center", alignItems: "center" }}>
        <XCircle size={38} color="#b55443" />
        <h1 style={{ fontSize: 22 }}>결제가 완료되지 않았습니다</h1>
        <p className="fd-legal-meta">
          {message}
          {code ? ` (${code})` : ""}
        </p>
        <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
          <a className="fd-button" href="/pricing">
            요금제로 돌아가기
          </a>
          <a className="fd-button outline" href="/mypage">
            마이페이지로 이동
          </a>
        </div>
      </section>
    </main>
  );
}

export default function TossFailPage() {
  return (
    <div className="fd-app">
      <ServiceHeader active="/pricing" />
      <Suspense fallback={null}>
        <TossFailContent />
      </Suspense>
      <ServiceFooter />
    </div>
  );
}
