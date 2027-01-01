const TOSS_API_BASE = "https://api.tosspayments.com/v1/payments";
const TOSS_BILLING_BASE = "https://api.tosspayments.com/v1/billing";

export type TossBillingKeyResponse = {
  mId?: string;
  customerKey: string;
  authenticatedAt?: string;
  method?: string;
  billingKey: string;
  cardCompany?: string;
  cardNumber?: string;
  card?: {
    issuerCode?: string;
    acquirerCode?: string;
    number?: string;
    cardType?: string;
    ownerType?: string;
  };
};

export type TossVirtualAccount = {
  accountNumber: string;
  bankCode: string;
  bankName?: string;
  customerName: string;
  dueDate: string;
};

export type TossPaymentResponse = {
  paymentKey: string;
  orderId: string;
  orderName: string;
  status: string;
  method?: string;
  totalAmount: number;
  approvedAt?: string;
  virtualAccount?: TossVirtualAccount;
  cancels?: Array<{ cancelAmount: number; cancelReason: string; canceledAt: string }>;
};

export function isTossConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY?.trim() &&
      process.env.TOSS_SECRET_KEY?.trim()
  );
}

export function getTossClientKey() {
  return (process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY || "").trim();
}

function getTossAuthHeader() {
  const secretKey = (process.env.TOSS_SECRET_KEY || "").trim();
  if (!secretKey) {
    throw new Error("TOSS_SECRET_KEY 환경변수가 설정되어 있지 않습니다.");
  }
  const encoded = Buffer.from(`${secretKey}:`, "utf8").toString("base64");
  return `Basic ${encoded}`;
}

async function parseTossResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof data?.message === "string"
        ? data.message
        : "토스페이먼츠 요청 처리 중 오류가 발생했습니다.";
    throw new Error(message);
  }
  return data as T;
}

export async function tossConfirmPayment(input: {
  paymentKey: string;
  orderId: string;
  amount: number;
}) {
  const response = await fetch(`${TOSS_API_BASE}/confirm`, {
    method: "POST",
    headers: {
      Authorization: getTossAuthHeader(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });
  return parseTossResponse<TossPaymentResponse>(response);
}

export async function tossCancelPayment(input: {
  paymentKey: string;
  cancelReason: string;
  cancelAmount?: number;
}) {
  const body: Record<string, unknown> = { cancelReason: input.cancelReason };
  if (typeof input.cancelAmount === "number" && input.cancelAmount > 0) {
    body.cancelAmount = input.cancelAmount;
  }
  const response = await fetch(
    `${TOSS_API_BASE}/${encodeURIComponent(input.paymentKey)}/cancel`,
    {
      method: "POST",
      headers: {
        Authorization: getTossAuthHeader(),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    }
  );
  return parseTossResponse<TossPaymentResponse>(response);
}

export async function tossGetPayment(paymentKey: string) {
  const response = await fetch(
    `${TOSS_API_BASE}/${encodeURIComponent(paymentKey)}`,
    {
      method: "GET",
      headers: {
        Authorization: getTossAuthHeader(),
      },
    }
  );
  return parseTossResponse<TossPaymentResponse>(response);
}

export async function tossIssueBillingKey(input: {
  authKey: string;
  customerKey: string;
}) {
  const response = await fetch(`${TOSS_BILLING_BASE}/authorizations/issue`, {
    method: "POST",
    headers: {
      Authorization: getTossAuthHeader(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });
  return parseTossResponse<TossBillingKeyResponse>(response);
}

export async function tossChargeBillingKey(input: {
  billingKey: string;
  customerKey: string;
  amount: number;
  orderId: string;
  orderName: string;
  customerEmail?: string;
  customerName?: string;
}) {
  const { billingKey, ...body } = input;
  const response = await fetch(
    `${TOSS_BILLING_BASE}/${encodeURIComponent(billingKey)}`,
    {
      method: "POST",
      headers: {
        Authorization: getTossAuthHeader(),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    }
  );
  return parseTossResponse<TossPaymentResponse>(response);
}

const BANK_CODE_NAMES: Record<string, string> = {
  "02": "산업은행",
  "03": "기업은행",
  "04": "국민은행",
  "07": "수협은행",
  "11": "농협은행",
  "20": "우리은행",
  "23": "SC제일은행",
  "27": "씨티은행",
  "31": "대구은행",
  "32": "부산은행",
  "34": "광주은행",
  "35": "제주은행",
  "37": "전북은행",
  "39": "경남은행",
  "45": "새마을금고",
  "48": "신협",
  "71": "우체국",
  "81": "하나은행",
  "88": "신한은행",
  "89": "케이뱅크",
  "90": "카카오뱅크",
  "92": "토스뱅크",
};

export function tossBankName(code?: string) {
  if (!code) return "";
  return BANK_CODE_NAMES[code] || code;
}
