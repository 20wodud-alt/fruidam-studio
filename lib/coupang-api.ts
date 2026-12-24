import { createHmac } from "node:crypto";
import http from "node:http";
import https from "node:https";
import tls from "node:tls";

export type CoupangOrderStatus =
  | "ACCEPT"
  | "INSTRUCT"
  | "DEPARTURE"
  | "DELIVERING"
  | "FINAL_DELIVERY"
  | "NONE_TRACKING";

export const COUPANG_STATUS_LABELS: Record<string, string> = {
  ACCEPT: "결제완료",
  INSTRUCT: "상품준비중",
  DEPARTURE: "배송지시",
  DELIVERING: "배송중",
  FINAL_DELIVERY: "배송완료",
  NONE_TRACKING: "업체직송",
};

export type CoupangOrderItem = {
  vendorItemId: number;
  sellerProductName: string;
  vendorItemName: string;
  shippingCount: number;
  orderPrice: number;
  salesPrice: number;
};

export type CoupangOrderRow = {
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
  items: CoupangOrderItem[];
  totalAmount: number;
  shippingPrice: number;
  invoiceNumber: string;
  deliveryCompanyName: string;
};

export class CoupangApiError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.status = status;
  }
}

const BASE_URL = "https://api-gateway.coupang.com";

export function getCoupangProxyUrl(): string {
  return (
    process.env.COUPANG_PROXY_URL ||
    process.env.FIXIE_URL ||
    process.env.QUOTAGUARDSTATIC_URL ||
    ""
  ).trim();
}

export function getCoupangStaticIps(): string[] {
  return (process.env.COUPANG_STATIC_IPS || "")
    .split(/[\s,;]+/)
    .map(ip => ip.trim())
    .filter(Boolean);
}

async function httpsGetViaProxy(
  targetUrl: string,
  headers: Record<string, string>,
  proxyUrlStr: string,
  timeoutMs = 15_000,
): Promise<{ status: number; text: string }> {
  const target = new URL(targetUrl);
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
      done(() => reject(new CoupangApiError("쿠팡 API 프록시 응답 시간이 초과되었습니다.", 504)));
    }, timeoutMs);

    const transport = proxy.protocol === "https:" ? https : http;
    const connectReq = transport.request({
      host: proxy.hostname,
      port: proxyPort,
      method: "CONNECT",
      path: `${targetHost}:${targetPort}`,
      headers: connectHeaders,
    });

    connectReq.on("error", err => {
      done(() => reject(err));
    });

    connectReq.on("connect", (res, socket) => {
      if (res.statusCode !== 200) {
        socket.destroy();
        done(() =>
          reject(
            new CoupangApiError(
              `고정 IP 프록시 연결에 실패했습니다(${res.statusCode}). COUPANG_PROXY_URL 설정을 확인해주세요.`,
              502,
            ),
          ),
        );
        return;
      }

      const tlsSocket = tls.connect({
        socket,
        servername: targetHost,
      });

      const req = https.request(
        {
          hostname: targetHost,
          port: targetPort,
          path: `${target.pathname}${target.search}`,
          method: "GET",
          headers,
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

      req.on("error", err => {
        done(() => reject(err));
      });
      req.end();
    });

    connectReq.end();
  });
}

function coupangDatetime(date = new Date()): string {
  const iso = date.toISOString(); // YYYY-MM-DDTHH:mm:ss.sssZ
  return (
    iso.slice(2, 4) +
    iso.slice(5, 7) +
    iso.slice(8, 10) +
    "T" +
    iso.slice(11, 13) +
    iso.slice(14, 16) +
    iso.slice(17, 19) +
    "Z"
  );
}

function signHeader(params: {
  method: string;
  path: string;
  query: string;
  accessKey: string;
  secretKey: string;
}): string {
  const datetime = coupangDatetime();
  const message = `${datetime}${params.method}${params.path}${params.query}`;
  const signature = createHmac("sha256", params.secretKey)
    .update(message)
    .digest("hex");
  return `CEA algorithm=HmacSHA256, access-key=${params.accessKey}, signed-date=${datetime}, signature=${signature}`;
}

function isValidDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function clampDateRange(start: string, end: string): { start: string; end: string } {
  const now = new Date();
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const today = kst.toISOString().slice(0, 10);
  const safeEnd = isValidDate(end) ? end : today;
  const endMs = new Date(`${safeEnd}T00:00:00Z`).getTime();
  const defaultStart = new Date(endMs - 6 * 86_400_000).toISOString().slice(0, 10);
  let safeStart = isValidDate(start) ? start : defaultStart;
  const startMs = new Date(`${safeStart}T00:00:00Z`).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || startMs > endMs) {
    return { start: defaultStart, end: safeEnd };
  }
  // Coupang Open API allows max 31 days per ordersheets query.
  const maxSpanMs = 30 * 86_400_000;
  if (endMs - startMs > maxSpanMs) {
    safeStart = new Date(endMs - maxSpanMs).toISOString().slice(0, 10);
  }
  return { start: safeStart, end: safeEnd };
}

function friendlyCoupangError(httpStatus: number, rawMessage: string): string {
  const msg = rawMessage.toLowerCase();
  const detail = rawMessage ? ` (사유: ${rawMessage.slice(0, 140)})` : "";
  if (msg.includes("ip") || msg.includes("forbidden") || httpStatus === 403) {
    return `쿠팡 API 접근이 거부되었습니다(403). 쿠팡 Wing > 판매자정보 > 추가판매정보에서 허용 IP 등록 여부와 업체코드(Vendor ID)를 확인해주세요.${detail}`;
  }
  if (msg.includes("expired") || msg.includes("key") || httpStatus === 401) {
    return `쿠팡 API 인증에 실패했습니다(401). Access Key · Secret Key가 정확한지, 또는 키가 만료되지 않았는지 쿠팡 Wing에서 확인해주세요.${detail}`;
  }
  if (httpStatus === 429) {
    return "쿠팡 API 호출 한도를 잠시 초과했습니다. 잠시 후 다시 조회해주세요.";
  }
  if (rawMessage) {
    return `쿠팡 API 오류(${httpStatus}): ${rawMessage.slice(0, 160)}`;
  }
  return `쿠팡 API 호출에 실패했습니다(${httpStatus}).`;
}

type RawOrderSheet = {
  shipmentBoxId?: number | string;
  orderId?: number | string;
  orderedAt?: string;
  status?: string;
  orderer?: { name?: string };
  receiver?: {
    name?: string;
    safeNumber?: string;
    receiverNumber?: string;
    addr1?: string;
    addr2?: string;
  };
  parcelPrintMessage?: string;
  orderItems?: Array<{
    vendorItemId?: number;
    sellerProductName?: string;
    vendorItemName?: string;
    shippingCount?: number;
    orderPrice?: number;
    salesPrice?: number;
  }>;
  shippingPrice?: number;
  invoiceNumber?: string;
  deliveryCompanyName?: string;
};

async function fetchStatusPage(params: {
  vendorId: string;
  accessKey: string;
  secretKey: string;
  start: string;
  end: string;
  status: CoupangOrderStatus;
  nextToken?: string;
}): Promise<{ data: RawOrderSheet[]; nextToken?: string }> {
  const path = `/v2/providers/openapi/apis/api/v4/vendors/${encodeURIComponent(params.vendorId)}/ordersheets`;
  const search = new URLSearchParams({
    createdAtFrom: params.start,
    createdAtTo: params.end,
    maxPerPage: "50",
    status: params.status,
  });
  if (params.nextToken) search.set("nextToken", params.nextToken);
  const query = search.toString();

  const authorization = signHeader({
    method: "GET",
    path,
    query,
    accessKey: params.accessKey,
    secretKey: params.secretKey,
  });

  const targetUrl = `${BASE_URL}${path}?${query}`;
  const reqHeaders = {
    Authorization: authorization,
    "Content-Type": "application/json;charset=UTF-8",
  };
  const proxyUrl = getCoupangProxyUrl();

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);
  try {
    let status = 502;
    let text = "";
    if (proxyUrl) {
      const proxied = await httpsGetViaProxy(targetUrl, reqHeaders, proxyUrl, 15_000);
      status = proxied.status;
      text = proxied.text;
    } else {
      const res = await fetch(targetUrl, {
        method: "GET",
        headers: reqHeaders,
        cache: "no-store",
        signal: controller.signal,
      });
      status = res.status;
      text = await res.text();
    }
    let payload: { code?: number; message?: string; data?: RawOrderSheet[]; nextToken?: string } = {};
    try {
      payload = JSON.parse(text);
    } catch {
      payload = { message: text.slice(0, 200) };
    }
    if (status < 200 || status >= 300 || (payload.code && payload.code !== 200)) {
      throw new CoupangApiError(
        friendlyCoupangError(status, payload.message || ""),
        status === 401 || status === 403 ? 400 : 502,
      );
    }
    return {
      data: Array.isArray(payload.data) ? payload.data : [],
      nextToken: typeof payload.nextToken === "string" && payload.nextToken ? payload.nextToken : undefined,
    };
  } catch (error) {
    if (error instanceof CoupangApiError) throw error;
    if (error instanceof Error && error.name === "AbortError") {
      throw new CoupangApiError("쿠팡 API 응답 시간이 초과되었습니다. 잠시 후 다시 시도해주세요.", 504);
    }
    throw new CoupangApiError("쿠팡 API 서버에 연결하지 못했습니다.", 502);
  } finally {
    clearTimeout(timeout);
  }
}

export async function fetchCoupangOrders(params: {
  vendorId: string;
  accessKey: string;
  secretKey: string;
  start: string;
  end: string;
  statuses?: CoupangOrderStatus[];
}): Promise<{ orders: CoupangOrderRow[]; range: { start: string; end: string }; fetchedAt: string }> {
  const range = clampDateRange(params.start, params.end);
  const statuses: CoupangOrderStatus[] =
    params.statuses && params.statuses.length
      ? params.statuses
      : ["ACCEPT", "INSTRUCT", "DEPARTURE", "DELIVERING", "FINAL_DELIVERY"];

  const seen = new Map<string, CoupangOrderRow>();
  for (const status of statuses) {
    let nextToken: string | undefined;
    for (let page = 0; page < 3; page++) {
      const result = await fetchStatusPage({
        vendorId: params.vendorId,
        accessKey: params.accessKey,
        secretKey: params.secretKey,
        start: range.start,
        end: range.end,
        status,
        nextToken,
      });
      for (const row of result.data) {
        const boxId = String(row.shipmentBoxId ?? "");
        const orderId = String(row.orderId ?? "");
        const key = boxId || orderId;
        if (!key) continue;
        const items: CoupangOrderItem[] = (row.orderItems || []).map(item => ({
          vendorItemId: Number(item.vendorItemId || 0),
          sellerProductName: String(item.sellerProductName || ""),
          vendorItemName: String(item.vendorItemName || ""),
          shippingCount: Number(item.shippingCount || 0),
          orderPrice: Number(item.orderPrice || 0),
          salesPrice: Number(item.salesPrice || 0),
        }));
        const totalAmount = items.reduce((sum, item) => sum + item.orderPrice, 0);
        const st = String(row.status || status);
        seen.set(key, {
          shipmentBoxId: boxId,
          orderId,
          orderedAt: String(row.orderedAt || ""),
          status: st,
          statusLabel: COUPANG_STATUS_LABELS[st] || st,
          buyerName: String(row.orderer?.name || ""),
          receiverName: String(row.receiver?.name || ""),
          receiverPhone: String(row.receiver?.safeNumber || row.receiver?.receiverNumber || ""),
          receiverAddress: [row.receiver?.addr1, row.receiver?.addr2].filter(Boolean).join(" "),
          parcelPrintMessage: String(row.parcelPrintMessage || ""),
          items,
          totalAmount,
          shippingPrice: Number(row.shippingPrice || 0),
          invoiceNumber: String(row.invoiceNumber || ""),
          deliveryCompanyName: String(row.deliveryCompanyName || ""),
        });
      }
      if (!result.nextToken) break;
      nextToken = result.nextToken;
    }
  }

  const orders = [...seen.values()].sort((a, b) => b.orderedAt.localeCompare(a.orderedAt));
  return { orders, range, fetchedAt: new Date().toISOString() };
}
