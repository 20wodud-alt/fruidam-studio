"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ArrowLeft, Check, CreditCard, Info, LoaderCircle, Lock } from "lucide-react";
import { ServiceHeader } from "@/components/service-header";
import { ServiceFooter } from "@/components/service-footer";
import { approvedAccess } from "@/lib/member-access";
import { plans, subscribed, won, type Member, type PlanId } from "@/lib/commerce";
import { startTossPayment, startTossTrialBillingAuth } from "@/lib/toss-client";
import "@/app/commerce.css";

function formatKoDate(date: Date) {
  return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일`;
}

function CheckoutContent() {
  const router = useRouter();
  const params = useSearchParams();
  const planParam = params.get("plan") as PlanId | null;
  const modeParam = params.get("mode");
  const plan = plans.find(p => p.id === planParam) || plans.find(p => p.id === "basic")!;
  const isMonthly = plan.id !== "single";

  const [member, setMember] = useState<Member | null | undefined>(undefined);
  const [paymentReady, setPaymentReady] = useState(false);
  const [mode, setMode] = useState<"trial" | "paid">(
    isMonthly && modeParam !== "paid" ? "trial" : "paid"
  );
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    void fetch("/api/commerce", { cache: "no-store" })
      .then(r => r.json())
      .then(d => {
        const m: Member | null = d.member || null;
        setMember(m);
        setPaymentReady(Boolean(d.paymentReady));
        setNowMs(Date.now());
        if (m && (m.trialUsed || (subscribed(m) && m.plan && m.plan !== "single") || m.role === "admin")) {
          setMode("paid");
        }
      })
      .catch(() => setMember(null));
  }, []);

  const permitted = approvedAccess(member);
  const canTrial = Boolean(
    isMonthly &&
      member &&
      !member.trialUsed &&
      !subscribed(member) &&
      member.role !== "admin"
  );
  const effectiveMode: "trial" | "paid" = canTrial && mode === "trial" ? "trial" : "paid";
  const nextChargeDate = nowMs
    ? new Date(nowMs + (effectiveMode === "trial" ? 3 : 30) * 24 * 60 * 60 * 1000)
    : null;
  const depositBalance = member?.depositBalance || 0;
  const enoughDeposit = depositBalance >= plan.price;

  const features =
    plan.id === "single"
      ? [
          "상세페이지 1건 제작 및 다운로드",
          "제작 건당 AI 이미지 생성 3회",
          `추가 AI 이미지 생성 장당 ${won(plan.extraImagePrice)}`,
          "전체·구간별 이미지 다운로드",
          "구매한 상품 위탁 발주",
        ]
      : [
          `월 상세페이지 ${plan.count}건${plan.id === "team" ? "부터" : ""} 제작`,
          "제작 건당 AI 이미지 생성 5회",
          `추가 AI 이미지 생성 장당 ${won(plan.extraImagePrice)}`,
          "전체·구간별 이미지 다운로드",
          "상품명·판매 문구 제공",
          "구독 중 전체 공급상품 위탁 발주",
          ...(plan.id === "team" ? ["관리자 포함 5명 공동 사용"] : []),
        ];

  async function handleTrialStart() {
    if (!isMonthly) return;
    if (!member) {
      router.push("/login?mode=signup");
      return;
    }
    if (!permitted) {
      setError("운영자 승인 완료 후 무료 체험을 시작할 수 있습니다.");
      return;
    }
    if (!paymentReady) {
      setError("토스페이먼츠 API 키가 아직 연결되지 않았습니다.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await startTossTrialBillingAuth(plan.id as "basic" | "season" | "team");
    } catch (e) {
      setError(e instanceof Error ? e.message : "카드 등록창을 열지 못했습니다.");
    } finally {
      setBusy(false);
    }
  }

  async function handleTossPaid(method: "카드" | "가상계좌") {
    if (!paymentReady) {
      setError("토스페이먼츠 API 키가 아직 연결되지 않았습니다.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await startTossPayment({ kind: "plan", method, plan: plan.id });
    } catch (e) {
      setError(e instanceof Error ? e.message : "결제창을 열지 못했습니다.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDepositPaid() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const r = await fetch("/api/commerce", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "purchasePlanWithDeposit", plan: plan.id }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "예치금 결제에 실패했습니다.");
      setMember(d.member || member);
      setMessage(`${plan.name} 결제가 완료되었습니다. 마이페이지로 이동해 확인해보세요.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "예치금 결제에 실패했습니다.");
    } finally {
      setBusy(false);
    }
  }

  if (member === undefined) {
    return (
      <main className="fd-container fd-checkout-page">
        <div className="fd-empty">
          <LoaderCircle className="spin" size={28} />
          <p>요금제 정보를 불러오고 있습니다.</p>
        </div>
      </main>
    );
  }

  if (!member) {
    return (
      <main className="fd-container fd-checkout-page">
        <div className="fd-empty">
          <CreditCard size={28} />
          <h2>로그인 후 진행할 수 있습니다.</h2>
          <p>회원가입·로그인 후 카드를 등록하면 3일 무료 체험을 바로 시작할 수 있습니다.</p>
          <a className="fd-button" href="/login?mode=signup">
            로그인 · 회원가입
          </a>
        </div>
      </main>
    );
  }

  return (
    <main className="fd-container fd-checkout-page">
      <a className="fd-checkout-back" href="/pricing">
        <ArrowLeft size={15} /> 요금제 목록으로 돌아가기
      </a>

      <div className="fd-checkout-head">
        <h1>
          {plan.name}
          {isMonthly ? "으로 구독 시작" : " 구매"}
        </h1>
        <p>
          {effectiveMode === "trial"
            ? `카드를 등록해도 오늘은 결제되지 않아요. 3일 무료 체험 후 ${plan.name}으로 자동 시작돼요.`
            : `결제를 완료하면 바로 ${plan.name} 혜택을 이용할 수 있어요.`}
        </p>
        {canTrial && (
          <div className="fd-checkout-mode-tabs" role="tablist" aria-label="결제 방식 선택">
            <button
              type="button"
              role="tab"
              aria-selected={effectiveMode === "trial"}
              className={effectiveMode === "trial" ? "active" : ""}
              onClick={() => setMode("trial")}
            >
              3일 무료 체험 (오늘 0원)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={effectiveMode === "paid"}
              className={effectiveMode === "paid" ? "active" : ""}
              onClick={() => setMode("paid")}
            >
              바로 결제
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="fd-alert" role="alert" style={{ marginBottom: 16 }}>
          <AlertCircle size={17} />
          <span>{error}</span>
        </div>
      )}
      {message && (
        <div className="fd-info-card" style={{ marginBottom: 16 }}>
          <Check size={17} />
          <span>
            {message} <a href="/mypage?tab=plan">이용권 관리 보기 →</a>
          </span>
        </div>
      )}

      <div className="fd-checkout-grid">
        <section className="fd-checkout-card">
          <div className="fd-checkout-plan-top">
            <span className="fd-checkout-label">플랜</span>
            <h2>
              {plan.name} <small>{isMonthly ? "월간" : "건별"}</small>
            </h2>
            <div className="fd-checkout-plan-price">
              <strong>{won(plan.price)}</strong>
              <span>{plan.unit}</span>
            </div>
            <p className="fd-checkout-plan-sub">
              {isMonthly
                ? `매달 상세페이지 ${plan.count}건${plan.id === "team" ? "부터" : ""} 제공`
                : "필요한 상품 1건 상세페이지 제작"}
            </p>
          </div>

          <div className="fd-checkout-benefits">
            <span className="fd-checkout-label">플랜 혜택</span>
            <ul>
              {features.map(item => (
                <li key={item}>
                  <Check size={15} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="fd-checkout-notes">
            <strong>
              <Info size={15} /> 알아 두세요
            </strong>
            <ul>
              {effectiveMode === "trial" ? (
                <li>
                  카드 등록 시 <strong>오늘은 결제되지 않으며(0원)</strong>, 3일(72시간) 동안 무료 체험(미리보기 1개 · AI 이미지 3회)이 제공됩니다.
                </li>
              ) : null}
              <li>
                {isMonthly
                  ? "체험 종료 또는 결제일 이후 매월 오전 9시에 등록 카드로 자동 결제됩니다."
                  : "건별 결제는 자동 결제되지 않습니다."}
              </li>
              <li>월 제공 제작 건수는 다음 달로 이월되지 않습니다.</li>
              <li>
                언제든지 마이페이지에서 해지할 수 있으며, 해지하더라도 남은 이용 기간 끝까지 그대로 이용할 수 있습니다.
              </li>
            </ul>
          </div>
        </section>

        <section className="fd-checkout-card">
          <div className="fd-checkout-section">
            <span className="fd-checkout-label">구매자 정보</span>
            <label className="fd-checkout-field">
              <span>이름</span>
              <input value={member.name === "열매담" ? "산지훅" : member.name} readOnly />
            </label>
            <label className="fd-checkout-field">
              <span>이메일</span>
              <input value={member.email} readOnly />
            </label>
          </div>

          <div className="fd-checkout-section">
            <span className="fd-checkout-label">쿠폰 코드</span>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                type="text"
                placeholder="쿠폰 코드 입력 (추후 오픈 예정)"
                disabled
                style={{
                  flex: 1,
                  height: 40,
                  padding: "0 12px",
                  borderRadius: 10,
                  border: "1px solid #dce3d7",
                  background: "#f3f5f1",
                  color: "#7b8880",
                  fontSize: 13.5,
                }}
              />
              <button type="button" className="fd-button small outline" disabled style={{ height: 40, padding: "0 14px", opacity: 0.6 }}>
                적용
              </button>
            </div>
            <p className="fd-caption" style={{ margin: 0 }}>
              할인 쿠폰 기능은 추후 제공 예정입니다.
            </p>
          </div>

          <div className="fd-checkout-summary">
            <span className="fd-checkout-label">요약</span>
            <div className="fd-checkout-today">
              <small>오늘 결제</small>
              <strong>{effectiveMode === "trial" ? "0원" : won(plan.price)}</strong>
            </div>
            {isMonthly && nextChargeDate && (
              <div className="fd-checkout-row">
                <span>다음 결제</span>
                <div>
                  <strong>
                    {formatKoDate(nextChargeDate)} · {won(plan.price)}
                  </strong>
                  <small>이후 매달 같은 날</small>
                </div>
              </div>
            )}
            <div className="fd-checkout-row">
              <span>{effectiveMode === "trial" ? "체험 중 제공" : "결제 즉시 지급"}</span>
              <strong>
                {effectiveMode === "trial"
                  ? "미리보기 1개 · AI 이미지 3회"
                  : `상세페이지 ${plan.count}건`}
              </strong>
            </div>
          </div>

          {effectiveMode === "trial" ? (
            <div className="fd-checkout-callout">
              <AlertCircle size={16} />
              <div>
                <strong>자동결제 안내</strong>
                <p>
                  카드를 등록해도 <strong>오늘은 결제되지 않고</strong>, 3일 무료 체험이 끝나기 전 해지하지 않으면 {plan.name}({won(plan.price)}/월)으로 자동 결제돼요.
                </p>
              </div>
            </div>
          ) : isMonthly ? (
            <div className="fd-checkout-callout">
              <AlertCircle size={16} />
              <div>
                <strong>결제 안내</strong>
                <p>
                  결제를 완료하면 즉시 {plan.name} 혜택이 시작되며, 해지하더라도 남은 이용 기간 끝까지 이용할 수 있어요.
                </p>
              </div>
            </div>
          ) : null}

          <div className="fd-checkout-actions">
            {effectiveMode === "trial" ? (
              <button
                type="button"
                className="fd-button fd-checkout-primary"
                disabled={busy}
                onClick={() => void handleTrialStart()}
              >
                <CreditCard size={17} />
                {busy ? "카드 등록창 여는 중..." : "카드 등록하고 3일 무료 체험 시작"}
              </button>
            ) : (
              <>
                {enoughDeposit && (
                  <button
                    type="button"
                    className="fd-button fd-checkout-primary"
                    disabled={busy}
                    onClick={() => void handleDepositPaid()}
                  >
                    {busy ? "결제 처리 중..." : `예치금으로 결제하기 (${won(plan.price)})`}
                  </button>
                )}
                <button
                  type="button"
                  className={`fd-button fd-checkout-primary ${enoughDeposit ? "outline" : ""}`}
                  disabled={busy || !paymentReady}
                  onClick={() => void handleTossPaid("카드")}
                >
                  <CreditCard size={17} />
                  {busy ? "결제창 여는 중..." : `신용카드로 ${won(plan.price)} 결제하기`}
                </button>
                {paymentReady && (
                  <button
                    type="button"
                    className="fd-button outline"
                    style={{ width: "100%", justifyContent: "center" }}
                    disabled={busy}
                    onClick={() => void handleTossPaid("가상계좌")}
                  >
                    가상계좌 발급
                  </button>
                )}
                {!enoughDeposit && (
                  <a className="fd-text-link" href="/mypage?tab=wallet" style={{ justifyContent: "center", fontSize: 12.5 }}>
                    예치금 충전하러 가기 (현재 {won(depositBalance)}) →
                  </a>
                )}
              </>
            )}
            <p className="fd-checkout-trust">
              <Lock size={13} /> 안전한 결제를 위해 토스페이먼츠 SSL 암호화를 사용합니다.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}

export function PricingCheckoutView() {
  return (
    <div className="fd-app">
      <ServiceHeader active="/pricing" />
      <Suspense
        fallback={
          <main className="fd-container fd-checkout-page">
            <div className="fd-empty">
              <LoaderCircle className="spin" size={28} />
            </div>
          </main>
        }
      >
        <CheckoutContent />
      </Suspense>
      <ServiceFooter />
    </div>
  );
}
