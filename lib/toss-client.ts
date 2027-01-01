"use client";

export type TossMethod = "카드" | "가상계좌";

type TossSdkInstance = {
  requestPayment: (
    method: TossMethod,
    params: {
      amount: number;
      orderId: string;
      orderName: string;
      customerName?: string;
      customerEmail?: string;
      successUrl: string;
      failUrl: string;
      validHours?: number;
    }
  ) => Promise<void>;
  requestBillingAuth: (
    method: "카드",
    params: {
      customerKey: string;
      successUrl: string;
      failUrl: string;
    }
  ) => Promise<void>;
};

declare global {
  interface Window {
    TossPayments?: (clientKey: string) => TossSdkInstance;
  }
}

let sdkPromise: Promise<void> | null = null;

function loadTossSdk(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("브라우저 환경에서만 결제를 진행할 수 있습니다."));
  }
  if (window.TossPayments) return Promise.resolve();
  if (!sdkPromise) {
    sdkPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://js.tosspayments.com/v1/payment";
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        sdkPromise = null;
        reject(new Error("토스페이먼츠 결제창 스크립트를 불러오지 못했습니다."));
      };
      document.head.appendChild(script);
    });
  }
  return sdkPromise;
}

export async function startTossPayment(input: {
  kind: "plan" | "wallet" | "order";
  method: TossMethod;
  plan?: string;
  amount?: number;
  orderId?: string;
}) {
  const res = await fetch("/api/payments/toss/prepare", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      kind: input.kind,
      plan: input.plan,
      amount: input.amount,
      orderId: input.orderId,
    }),
  });
  const prep = await res.json();
  if (!res.ok) {
    throw new Error(prep.error || "결제 준비에 실패했습니다.");
  }

  await loadTossSdk();
  if (!window.TossPayments) {
    throw new Error("토스페이먼츠 SDK를 초기화하지 못했습니다.");
  }

  const toss = window.TossPayments(prep.clientKey);
  await toss.requestPayment(input.method, {
    amount: prep.amount,
    orderId: prep.orderId,
    orderName: prep.orderName,
    customerName: prep.customerName,
    customerEmail: prep.customerEmail,
    successUrl: `${window.location.origin}/payments/toss/success`,
    failUrl: `${window.location.origin}/payments/toss/fail`,
    ...(input.method === "가상계좌" ? { validHours: 24 } : {}),
  });
}

export async function startTossTrialBillingAuth(plan: "basic" | "season" | "team" = "basic") {
  const res = await fetch("/api/payments/toss/billing/prepare", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ plan }),
  });
  const prep = await res.json();
  if (!res.ok) {
    throw new Error(prep.error || "카드 등록 준비에 실패했습니다.");
  }

  await loadTossSdk();
  if (!window.TossPayments) {
    throw new Error("토스페이먼츠 SDK를 초기화하지 못했습니다.");
  }

  const toss = window.TossPayments(prep.clientKey);
  await toss.requestBillingAuth("카드", {
    customerKey: prep.customerKey,
    successUrl: `${window.location.origin}/payments/toss/billing/success?plan=${encodeURIComponent(prep.plan || plan)}`,
    failUrl: `${window.location.origin}/payments/toss/fail?mode=billing`,
  });
}
