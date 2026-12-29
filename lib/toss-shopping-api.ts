import http from "node:http";
import https from "node:https";
import tls from "node:tls";
import { getCoupangProxyUrl } from "@/lib/coupang-api";

const TOSS_TOKEN_URL = "https://oauth2.cert.toss.im/token";
const TOSS_FEP_BASE = "https://shopping-fep.toss.im";

export class TossShoppingApiError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.status = status;
  }
}

export const TOSS_STATUS_LABELS: Record<string, string> = {
  PAID: "결제완료",
  PREPARING_PRODUCT: "상품준비중",
  DELIVERING: "배송중",
  DELIVERED: "배송완료",
  CONFIRMED_ORDER: "구매확정",
  CANCELED_PAYMENT: "결제취소",
  RETURN_REQUESTED: "반품요청",
  RETURN_COMPLETED: "반품완료",
  EXCHANGE_REQUESTED: "교환요청",
  EXCHANGE_COMPLETED: "교환완료",
};

export type TossOrderRow = {
  channel: "toss";
  shipmentBoxId: string;
  orderId: string;
  orderedAt: string;
  status: string;
  statusLabel: string;
  buyerName: string;
  receiverName: string;
  receiverPhone: string;
  receiverAddress: string;
  parcelPrintMessage: string;
  items: {
    vendorItemId: number;
    sellerProductName: string;
    vendorItemName: string;
    shippingCount: number;
    orderPrice: number;
    salesPrice: number;
  }[];
  totalAmount: number;
  shippingPrice: number;
  invoiceNumber: string;
  deliveryCompanyName: string;
};

async function requestWithOptionalProxy(params: {
  url: string;
  method: "GET" | "POST";
  headers: Record<string, string>;
  body?: string;
  timeoutMs?: number;
}): Promise<{ status: number; text: string }> {
  const timeoutMs = params.timeoutMs ?? 15_000;
  const proxyUrlStr = getCoupangProxyUrl();

  if (!proxyUrlStr) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(params.url, {
        method: params.method,
        headers: params.headers,
        body: params.body,
        cache: "no-store",
        signal: controller.signal,
      });
      return { status: res.status, text: await res.text() };
    } finally {
      clearTimeout(timer);
    }
  }

  const target = new URL(params.url);
  const proxy = new URL(proxyUrlStr);
  const targetHost = target.hostname;
  const targetPort = Number(target.port || (target.protocol === "https:" ? 443 : 80));
  const proxyPort = Number(proxy.port || (proxy.protocol === "https:" ? 443 : 80));

  const connectHeaders: Record<string, string> = {
    Host: `${targetHost}:${targetPort}`,
  };
  if (proxy.username || proxy.password) {
    const auth = Buffer.from(
      `${decodeURIComponent(proxy.username)}:${decodeURIComponent(proxy.password)}`,
    ).toString("base64");
    connectHeaders["Proxy-Authorization"] = `Basic ${auth}`;
  }

  return new Promise((resolve, reject) => {
    let settled = false;
    const done = (fn: () => void) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      fn();
    };
    const timer = setTimeout(() => {
      done(() => reject(new TossShoppingApiError("토스쇼핑 API 응답 시간이 초과되었습니다.", 504)));
    }, timeoutMs);

    const transport = proxy.protocol === "https:" ? https : http;
    const connectReq = transport.request({
      host: proxy.hostname,
      port: proxyPort,
      method: "CONNECT",
      path: `${targetHost}:${targetPort}`,
      headers: connectHeaders,
    });
    connectReq.on("error", err => done(() => reject(err)));
    connectReq.on("connect", (res, socket) => {
      if (res.statusCode !== 200) {
        socket.destroy();
        done(() => reject(new TossShoppingApiError(`고정 IP 프록시 연결 실패(${res.statusCode}).`, 502)));
        return;
      }
      const tlsSocket = tls.connect({ socket, servername: targetHost });
      const reqHeaders: Record<string, string> = { ...params.headers };
      if (params.body !== undefined) {
        reqHeaders["Content-Length"] = String(Buffer.byteLength(params.body, "utf8"));
      }
      const req = https.request(
        {
          hostname: targetHost,
          port: targetPort,
          path: `${target.pathname}${target.search}`,
          method: params.method,
          headers: reqHeaders,
          createConnection: () => tlsSocket,
        },
        apiRes => {
          const chunks: Buffer[] = [];
          apiRes.on("data", chunk => chunks.push(Buffer.from(chunk)));
          apiRes.on("end", () => {
            done(() =>
              resolve({
                status: apiRes.statusCode || 502,
                text: Buffer.concat(chunks).toString("utf8"),
              }),
            );
          });
        },
      );
      req.on("error", err => done(() => reject(err)));
      if (params.body !== undefined) req.write(params.body, "utf8");
      req.end();
    });
    connectReq.end();
  });
}

function isValidDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function clampDateRange(start: string, end: string): { start: string; end: string } {
  const kst = new Date(Date.now() + 9 * 60 * 60 * 1000);
  const today = kst.toISOString().slice(0, 10);
  const safeEnd = isValidDate(end) ? end : today;
  const endMs = new Date(`${safeEnd}T00:00:00Z`).getTime();
  const defaultStart = new Date(endMs - 6 * 86_400_000).toISOString().slice(0, 10);
  let safeStart = isValidDate(start) ? start : defaultStart;
  const startMs = new Date(`${safeStart}T00:00:00Z`).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || startMs > endMs) {
    return { start: defaultStart, end: safeEnd };
  }
  const maxSpanMs = 30 * 86_400_000;
  if (endMs - startMs > maxSpanMs) {
    safeStart = new Date(endMs - maxSpanMs).toISOString().slice(0, 10);
  }
  return { start: safeStart, end: safeEnd };
}

async function getTossAccessToken(accessKey: string, secretKey: string): Promise<string> {
  const form = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: accessKey,
    client_secret: secretKey,
    scope: "toss-shopping-fep:write",
  }).toString();

  const res = await requestWithOptionalProxy({
    url: TOSS_TOKEN_URL,
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json; charset=UTF-8",
    },
    body: form,
  });

  let payload: { access_token?: string; error?: string; error_description?: string } = {};
  try {
    payload = JSON.parse(res.text);
  } catch {
    payload = {};
  }

  if (res.status < 200 || res.status >= 300 || !payload.access_token) {
    const detail = payload.error_description || payload.error || "";
    throw new TossShoppingApiError(
      `토스쇼핑 인증에 실패했습니다(${res.status}). Access Key · Secret Key를 확인해주세요.${detail ? ` (${detail.slice(0, 120)})` : ""}`,
      400,
    );
  }
  return payload.access_token;
}

type RawTossOrder = {
  orderId?: string | number;
  orderProductId?: string | number;
  orderedAt?: string;
  orderDateTime?: string;
  status?: string;
  orderProductStatus?: string;
  productName?: string;
  optionName?: string;
  quantity?: number;
  price?: number;
  paymentAmount?: number;
  totalAmount?: number;
  shippingFee?: number;
  ordererName?: string;
  buyerName?: string;
  recipientName?: string;
  receiverName?: string;
  recipientPhone?: string;
  receiverPhone?: string;
  address?: string;
  roadAddress?: string;
  detailAddress?: string;
  deliveryMessage?: string;
  trackingNumber?: string;
  invoiceNumber?: string;
  courierName?: string;
  deliveryCompanyName?: string;
};

export async function fetchTossOrders(params: {
  accessKey: string;
  secretKey: string;
  start: string;
  end: string;
}): Promise<{ orders: TossOrderRow[]; range: { start: string; end: string }; fetchedAt: string }> {
  const range = clampDateRange(params.start, params.end);
  const accessToken = await getTossAccessToken(params.accessKey, params.secretKey);

  const query = new URLSearchParams({
    startDate: range.start,
    endDate: range.end,
    limit: "50",
    partnerName: "sanjihook",
  }).toString();

  const res = await requestWithOptionalProxy({
    url: `${TOSS_FEP_BASE}/api/v3/shopping-fep/orders/v2?${query}`,
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
  });

  let payload: {
    resultType?: string;
    error?: { reason?: string; errorCode?: string };
    success?: RawTossOrder[] | { orders?: RawTossOrder[]; content?: RawTossOrder[]; items?: RawTossOrder[] };
  } = {};
  try {
    payload = JSON.parse(res.text);
  } catch {
    throw new TossShoppingApiError(`토스쇼핑 응답을 해석하지 못했습니다(${res.status}).`, 502);
  }

  if (res.status < 200 || res.status >= 300 || payload.resultType === "FAIL") {
    const reason = payload.error?.reason || payload.error?.errorCode || "";
    throw new TossShoppingApiError(
      `토스쇼핑 주문 조회에 실패했습니다.${reason ? ` (${reason.slice(0, 140)})` : ""}`,
      res.status === 401 || res.status === 403 ? 400 : 502,
    );
  }

  const rawList: RawTossOrder[] = Array.isArray(payload.success)
    ? payload.success
    : Array.isArray(payload.success?.orders)
      ? payload.success.orders
      : Array.isArray(payload.success?.content)
        ? payload.success.content
        : Array.isArray(payload.success?.items)
          ? payload.success.items
          : [];

  const orders: TossOrderRow[] = rawList.map(r => {
    const status = String(r.orderProductStatus || r.status || "PAID");
    const orderId = String(r.orderId ?? "");
    const itemId = String(r.orderProductId ?? orderId);
    const qty = Number(r.quantity || 1);
    const amount = Number(r.totalAmount ?? r.paymentAmount ?? r.price ?? 0);
    return {
      channel: "toss",
      shipmentBoxId: itemId,
      orderId,
      orderedAt: String(r.orderedAt || r.orderDateTime || ""),
      status,
      statusLabel: TOSS_STATUS_LABELS[status] || status,
      buyerName: String(r.ordererName || r.buyerName || ""),
      receiverName: String(r.recipientName || r.receiverName || ""),
      receiverPhone: String(r.recipientPhone || r.receiverPhone || ""),
      receiverAddress: [r.roadAddress || r.address, r.detailAddress].filter(Boolean).join(" "),
      parcelPrintMessage: String(r.deliveryMessage || ""),
      items: [
        {
          vendorItemId: Number(r.orderProductId || 0),
          sellerProductName: String(r.productName || ""),
          vendorItemName: String(r.optionName || ""),
          shippingCount: qty,
          orderPrice: amount,
          salesPrice: Number(r.price ?? amount),
        },
      ],
      totalAmount: amount,
      shippingPrice: Number(r.shippingFee || 0),
      invoiceNumber: String(r.trackingNumber || r.invoiceNumber || ""),
      deliveryCompanyName: String(r.courierName || r.deliveryCompanyName || ""),
    };
  });

  orders.sort((a, b) => b.orderedAt.localeCompare(a.orderedAt));
  return { orders, range, fetchedAt: new Date().toISOString() };
}
