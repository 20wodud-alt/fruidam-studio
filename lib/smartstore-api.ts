import http from "node:http";
import https from "node:https";
import tls from "node:tls";
import bcrypt from "bcryptjs";
import { getCoupangProxyUrl } from "@/lib/coupang-api";

const NAVER_COMMERCE_BASE = "https://api.commerce.naver.com/external";

export class SmartStoreApiError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.status = status;
  }
}

export type SmartStoreOrderRow = {
  channel: "smartstore";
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

const NAVER_STATUS_LABELS: Record<string, string> = {
  PAYMENT_WAITING: "입금대기",
  PAYED: "결제완료",
  DISPATCHED: "배송중",
  DELIVERED: "배송완료",
  PURCHASE_DECIDED: "구매확정",
  EXCHANGED: "교환완료",
  CANCELED: "취소완료",
  RETURNED: "반품완료",
  CANCELED_BY_NOPAYMENT: "미입금취소",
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
  const targetPort = Number(target.port || 443);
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
      done(() => reject(new SmartStoreApiError("네이버 커머스 API 응답 시간이 초과되었습니다.", 504)));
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
        done(() => reject(new SmartStoreApiError(`고정 IP 프록시 연결 실패(${res.statusCode}).`, 502)));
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

async function getNaverAccessToken(clientId: string, clientSecret: string): Promise<string> {
  const timestamp = Date.now();
  const password = `${clientId}_${timestamp}`;
  let hashed: string;
  try {
    hashed = bcrypt.hashSync(password, clientSecret);
  } catch {
    throw new SmartStoreApiError(
      "네이버 애플리케이션 시크릿 형식이 올바르지 않습니다. 커머스 API센터에서 발급받은 값을 확인해주세요.",
      400,
    );
  }
  const clientSecretSign = Buffer.from(hashed, "utf8").toString("base64");

  const body = new URLSearchParams({
    client_id: clientId,
    timestamp: String(timestamp),
    client_secret_sign: clientSecretSign,
    grant_type: "client_credentials",
    type: "SELF",
  }).toString();

  const res = await requestWithOptionalProxy({
    url: `${NAVER_COMMERCE_BASE}/v1/oauth2/token`,
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body,
  });

  let payload: { access_token?: string; message?: string; code?: string } = {};
  try {
    payload = JSON.parse(res.text);
  } catch {
    payload = {};
  }

  if (res.status < 200 || res.status >= 300 || !payload.access_token) {
    throw new SmartStoreApiError(
      `스마트스토어 인증에 실패했습니다(${res.status}). 애플리케이션 ID · 시크릿과 허용 IP(52.87.82.133, 52.5.155.132) 등록 여부를 확인해주세요.${payload.message ? ` (${payload.message.slice(0, 120)})` : ""}`,
      400,
    );
  }
  return payload.access_token;
}

type RawNaverOrderDetail = {
  order?: {
    orderId?: string;
    orderDate?: string;
    ordererName?: string;
    ordererTel?: string;
  };
  productOrder?: {
    productOrderId?: string;
    productOrderStatus?: string;
    productName?: string;
    productOption?: string;
    quantity?: number;
    totalPaymentAmount?: number;
    unitPrice?: number;
    deliveryFeeAmount?: number;
    shippingMemo?: string;
    shippingAddress?: {
      name?: string;
      tel1?: string;
      baseAddress?: string;
      detailedAddress?: string;
    };
  };
  delivery?: {
    trackingNumber?: string;
    deliveryCompany?: string;
  };
};

export async function fetchSmartStoreOrders(params: {
  clientId: string;
  clientSecret: string;
  start: string;
  end: string;
}): Promise<{ orders: SmartStoreOrderRow[]; range: { start: string; end: string }; fetchedAt: string }> {
  const kstNow = new Date(Date.now() + 9 * 60 * 60 * 1000);
  const today = kstNow.toISOString().slice(0, 10);
  const safeEnd = /^\d{4}-\d{2}-\d{2}$/.test(params.end) ? params.end : today;
  const endMs = new Date(`${safeEnd}T00:00:00+09:00`).getTime();
  const safeStart =
    /^\d{4}-\d{2}-\d{2}$/.test(params.start) && params.start <= safeEnd
      ? params.start
      : new Date(endMs - 2 * 86_400_000).toISOString().slice(0, 10);

  // Naver last-changed-statuses allows max 24h window per call — check last 3 days max to conserve Fixie quota.
  const startMs = Math.max(
    new Date(`${safeStart}T00:00:00+09:00`).getTime(),
    endMs - 2 * 86_400_000,
  );
  const accessToken = await getNaverAccessToken(params.clientId, params.clientSecret);
  const headers = {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json",
  };

  const productOrderIds = new Set<string>();
  const dayMs = 86_400_000;
  for (let t = startMs; t <= endMs; t += dayMs) {
    const fromIso = new Date(t).toISOString();
    const toIso = new Date(Math.min(t + dayMs - 1000, endMs + dayMs - 1000)).toISOString();
    const query = new URLSearchParams({
      lastChangedFrom: fromIso,
      lastChangedTo: toIso,
    }).toString();
    const listRes = await requestWithOptionalProxy({
      url: `${NAVER_COMMERCE_BASE}/v1/pay-order/seller/product-orders/last-changed-statuses?${query}`,
      method: "GET",
      headers,
    });
    if (listRes.status >= 200 && listRes.status < 300) {
      try {
        const d = JSON.parse(listRes.text) as {
          data?: { lastChangeStatuses?: Array<{ productOrderId?: string }> };
        };
        for (const item of d.data?.lastChangeStatuses || []) {
          if (item.productOrderId) productOrderIds.add(item.productOrderId);
        }
      } catch {
        // ignore empty/unparseable day chunk
      }
    }
  }

  const ids = [...productOrderIds].slice(0, 50);
  const orders: SmartStoreOrderRow[] = [];

  if (ids.length > 0) {
    const detailRes = await requestWithOptionalProxy({
      url: `${NAVER_COMMERCE_BASE}/v1/pay-order/seller/product-orders/query`,
      method: "POST",
      headers,
      body: JSON.stringify({ productOrderIds: ids, quantityClaimCompatibility: true }),
    });
    if (detailRes.status < 200 || detailRes.status >= 300) {
      throw new SmartStoreApiError(`스마트스토어 주문 상세 조회 실패(${detailRes.status}).`, 502);
    }
    const payload = JSON.parse(detailRes.text) as { data?: RawNaverOrderDetail[] };
    for (const r of payload.data || []) {
      const po = r.productOrder;
      const o = r.order;
      const st = String(po?.productOrderStatus || "PAYED");
      const qty = Number(po?.quantity || 1);
      const amount = Number(po?.totalPaymentAmount || 0);
      orders.push({
        channel: "smartstore",
        shipmentBoxId: String(po?.productOrderId || o?.orderId || ""),
        orderId: String(o?.orderId || po?.productOrderId || ""),
        orderedAt: String(o?.orderDate || ""),
        status: st,
        statusLabel: NAVER_STATUS_LABELS[st] || st,
        buyerName: String(o?.ordererName || ""),
        receiverName: String(po?.shippingAddress?.name || ""),
        receiverPhone: String(po?.shippingAddress?.tel1 || o?.ordererTel || ""),
        receiverAddress: [po?.shippingAddress?.baseAddress, po?.shippingAddress?.detailedAddress].filter(Boolean).join(" "),
        parcelPrintMessage: String(po?.shippingMemo || ""),
        items: [
          {
            vendorItemId: Number(po?.productOrderId || 0),
            sellerProductName: String(po?.productName || ""),
            vendorItemName: String(po?.productOption || ""),
            shippingCount: qty,
            orderPrice: amount,
            salesPrice: Number(po?.unitPrice || amount),
          },
        ],
        totalAmount: amount,
        shippingPrice: Number(po?.deliveryFeeAmount || 0),
        invoiceNumber: String(r.delivery?.trackingNumber || ""),
        deliveryCompanyName: String(r.delivery?.deliveryCompany || ""),
      });
    }
  }

  orders.sort((a, b) => b.orderedAt.localeCompare(a.orderedAt));
  return {
    orders,
    range: { start: new Date(startMs).toISOString().slice(0, 10), end: safeEnd },
    fetchedAt: new Date().toISOString(),
  };
}
