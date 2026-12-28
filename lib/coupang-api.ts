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

async function httpsRequestViaProxy(
  targetUrl: string,
  method: "GET" | "POST" | "PUT",
  headers: Record<string, string>,
  body: string | undefined,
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

      const reqHeaders: Record<string, string> = { ...headers };
      if (body !== undefined) {
        reqHeaders["Content-Length"] = String(Buffer.byteLength(body, "utf8"));
      }

      const req = https.request(
        {
          hostname: targetHost,
          port: targetPort,
          path: `${target.pathname}${target.search}`,
          method,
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

      req.on("error", err => {
        done(() => reject(err));
      });
      if (body !== undefined) req.write(body, "utf8");
      req.end();
    });

    connectReq.end();
  });
}

type CoupangCreds = {
  vendorId: string;
  accessKey: string;
  secretKey: string;
};

async function coupangRequest<T = Record<string, unknown>>(params: {
  creds: CoupangCreds;
  method: "GET" | "POST" | "PUT";
  path: string;
  query?: string;
  body?: unknown;
}): Promise<T> {
  const query = params.query || "";
  const authorization = signHeader({
    method: params.method,
    path: params.path,
    query,
    accessKey: params.creds.accessKey,
    secretKey: params.creds.secretKey,
  });
  const targetUrl = `${BASE_URL}${params.path}${query ? `?${query}` : ""}`;
  const reqHeaders: Record<string, string> = {
    Authorization: authorization,
    "Content-Type": "application/json;charset=UTF-8",
  };
  const bodyStr = params.body !== undefined ? JSON.stringify(params.body) : undefined;
  const proxyUrl = getCoupangProxyUrl();

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);
  try {
    let status = 502;
    let text = "";
    if (proxyUrl) {
      const proxied = await httpsRequestViaProxy(targetUrl, params.method, reqHeaders, bodyStr, proxyUrl, 15_000);
      status = proxied.status;
      text = proxied.text;
    } else {
      const res = await fetch(targetUrl, {
        method: params.method,
        headers: reqHeaders,
        body: bodyStr,
        cache: "no-store",
        signal: controller.signal,
      });
      status = res.status;
      text = await res.text();
    }
    let payload: Record<string, unknown> = {};
    try {
      payload = JSON.parse(text) as Record<string, unknown>;
    } catch {
      payload = { message: text.slice(0, 200) };
    }
    const code = payload.code;
    const isCodeError = code !== undefined && code !== 200 && code !== "SUCCESS";
    if (status < 200 || status >= 300 || isCodeError) {
      throw new CoupangApiError(
        friendlyCoupangError(status, String(payload.message || "")),
        status === 401 || status === 403 ? 400 : 502,
      );
    }
    return payload as T;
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

  const payload = await coupangRequest<{ data?: RawOrderSheet[]; nextToken?: string }>({
    creds: { vendorId: params.vendorId, accessKey: params.accessKey, secretKey: params.secretKey },
    method: "GET",
    path,
    query: search.toString(),
  });
  return {
    data: Array.isArray(payload.data) ? payload.data : [],
    nextToken: typeof payload.nextToken === "string" && payload.nextToken ? payload.nextToken : undefined,
  };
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

// --- Claims (반품·교환) ---

export type CoupangClaimRow = {
  id: string;
  kind: "return" | "exchange";
  kindLabel: string;
  orderId: string;
  receiptId: string;
  status: string;
  statusLabel: string;
  reason: string;
  productName: string;
  optionName: string;
  quantity: number;
  requesterName: string;
  createdAt: string;
};

const RETURN_STATUS_LABELS: Record<string, string> = {
  RU: "출고중지요청",
  UC: "반품접수",
  CC: "반품완료",
  PR: "쿠팡확인요청",
  RELEASE_STOP_UNCHECKED: "출고중지미확인",
  RETURNS_UNCHECKED: "반품접수",
  VENDOR_WAREHOUSE_CONFIRM: "입고완료",
  REQUEST_COUPANG_CHECK: "쿠팡확인요청",
  RETURNS_COMPLETED: "반품완료",
};

const EXCHANGE_STATUS_LABELS: Record<string, string> = {
  RECEIPT: "교환접수",
  PROGRESS: "진행중",
  SUCCESS: "교환완료",
  REJECT: "교환거부",
  CANCEL: "교환취소",
};

type RawReturnRequest = {
  receiptId?: number | string;
  orderId?: number | string;
  receiptStatus?: string;
  cancelReason?: string;
  cancelReasonCategory1?: string;
  requesterName?: string;
  createdAt?: string;
  returnItems?: Array<{
    vendorItemName?: string;
    sellerProductName?: string;
    cancelCount?: number;
  }>;
};

type RawExchangeRequest = {
  exchangeId?: number | string;
  orderId?: number | string;
  exchangeStatus?: string;
  reason?: string;
  requesterName?: string;
  createdAt?: string;
  exchangeItemDtoV1s?: Array<{
    originalVendorItemName?: string;
    originalSellerProductName?: string;
    quantity?: number;
  }>;
};

export async function fetchCoupangClaims(params: {
  vendorId: string;
  accessKey: string;
  secretKey: string;
  start: string;
  end: string;
  kind?: "all" | "return" | "exchange";
}): Promise<{ claims: CoupangClaimRow[]; range: { start: string; end: string }; fetchedAt: string }> {
  const range = clampDateRange(params.start, params.end);
  const creds: CoupangCreds = {
    vendorId: params.vendorId,
    accessKey: params.accessKey,
    secretKey: params.secretKey,
  };
  const kind = params.kind || "all";
  const seen = new Map<string, CoupangClaimRow>();

  if (kind === "all" || kind === "return") {
    const returnStatuses = ["RU", "UC", "CC", "PR"];
    for (const status of returnStatuses) {
      const query = new URLSearchParams({
        createdAtFrom: range.start,
        createdAtTo: range.end,
        cancelType: "RETURN",
        status,
        maxPerPage: "50",
      }).toString();
      const res = await coupangRequest<{ data?: RawReturnRequest[] }>({
        creds,
        method: "GET",
        path: `/v2/providers/openapi/apis/api/v4/vendors/${encodeURIComponent(params.vendorId)}/returnRequests`,
        query,
      });
      for (const r of Array.isArray(res.data) ? res.data : []) {
        const item = r.returnItems?.[0];
        const st = String(r.receiptStatus || status);
        const receiptId = String(r.receiptId ?? "");
        const id = `RET-${receiptId || r.orderId}`;
        seen.set(id, {
          id,
          kind: "return",
          kindLabel: "반품",
          orderId: String(r.orderId ?? ""),
          receiptId,
          status: st,
          statusLabel: RETURN_STATUS_LABELS[st] || st || "접수",
          reason: String(r.cancelReason || r.cancelReasonCategory1 || ""),
          productName: String(item?.sellerProductName || item?.vendorItemName || ""),
          optionName: String(item?.vendorItemName || ""),
          quantity: Number(item?.cancelCount || 1),
          requesterName: String(r.requesterName || ""),
          createdAt: String(r.createdAt || ""),
        });
      }
    }
  }

  if (kind === "all" || kind === "exchange") {
    const exchangeStatuses = ["RECEIPT", "PROGRESS", "SUCCESS"];
    for (const status of exchangeStatuses) {
      const query = new URLSearchParams({
        createdAtFrom: range.start,
        createdAtTo: range.end,
        status,
        maxPerPage: "50",
      }).toString();
      try {
        const res = await coupangRequest<{ data?: RawExchangeRequest[] }>({
          creds,
          method: "GET",
          path: `/v2/providers/openapi/apis/api/v4/vendors/${encodeURIComponent(params.vendorId)}/exchangeRequests`,
          query,
        });
        for (const r of Array.isArray(res.data) ? res.data : []) {
          const item = r.exchangeItemDtoV1s?.[0];
          const st = String(r.exchangeStatus || status);
          const exchangeId = String(r.exchangeId ?? "");
          const id = `EXC-${exchangeId || r.orderId}`;
          seen.set(id, {
            id,
            kind: "exchange",
            kindLabel: "교환",
            orderId: String(r.orderId ?? ""),
            receiptId: exchangeId,
            status: st,
            statusLabel: EXCHANGE_STATUS_LABELS[st] || st || "접수",
            reason: String(r.reason || ""),
            productName: String(item?.originalSellerProductName || item?.originalVendorItemName || ""),
            optionName: String(item?.originalVendorItemName || ""),
            quantity: Number(item?.quantity || 1),
            requesterName: String(r.requesterName || ""),
            createdAt: String(r.createdAt || ""),
          });
        }
      } catch (err) {
        if (kind === "exchange") throw err;
      }
    }
  }

  const claims = [...seen.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { claims, range, fetchedAt: new Date().toISOString() };
}

// --- Invoices (송장 전송) ---

const COUPANG_CARRIER_CODES: Record<string, string> = {
  CJ대한통운: "CJGLS",
  CJ택배: "CJGLS",
  대한통운: "CJGLS",
  한진택배: "HANJIN",
  한진: "HANJIN",
  롯데택배: "HYUNDAI",
  롯데: "HYUNDAI",
  우체국택배: "EPOST",
  우체국: "EPOST",
  로젠택배: "KGB",
  로젠: "KGB",
  경동택배: "KDEXP",
  경동: "KDEXP",
  대신택배: "DAESIN",
  대신: "DAESIN",
  일양로지스: "ILYANG",
  합동택배: "HDEXP",
  CU편의점택배: "CVSNET",
  GS편의점택배: "CVSNET",
};

export function resolveCoupangCarrierCode(carrierName: string): string {
  const clean = carrierName.trim();
  if (!clean) return "CJGLS";
  if (/^[A-Z0-9_]{3,10}$/.test(clean)) return clean;
  for (const [key, code] of Object.entries(COUPANG_CARRIER_CODES)) {
    if (clean.includes(key)) return code;
  }
  return "DIRECT";
}

export type CoupangInvoiceInput = {
  shipmentBoxId: string;
  orderId: string;
  vendorItemId: number;
  carrier: string;
  invoiceNumber: string;
};

export async function uploadCoupangInvoices(params: {
  vendorId: string;
  accessKey: string;
  secretKey: string;
  invoices: CoupangInvoiceInput[];
}): Promise<{
  succeedCount: number;
  failedCount: number;
  failures: Array<{ shipmentBoxId: string; message: string }>;
}> {
  const body = {
    vendorId: params.vendorId,
    orderSheetInvoiceApplyDtos: params.invoices.map(inv => ({
      shipmentBoxId: Number(inv.shipmentBoxId),
      orderId: Number(inv.orderId),
      vendorItemId: Number(inv.vendorItemId),
      deliveryCompanyCode: resolveCoupangCarrierCode(inv.carrier),
      invoiceNumber: inv.invoiceNumber.replace(/[^0-9A-Za-z-]/g, ""),
      splitShipping: false,
      preSplitShipped: false,
      estimatedShippingDate: "",
    })),
  };

  const res = await coupangRequest<{
    data?: {
      succeedCount?: number;
      failedCount?: number;
      responseList?: Array<{
        shipmentBoxId?: number | string;
        succeed?: boolean;
        resultMessage?: string;
      }>;
    };
  }>({
    creds: { vendorId: params.vendorId, accessKey: params.accessKey, secretKey: params.secretKey },
    method: "POST",
    path: `/v2/providers/openapi/apis/api/v4/vendors/${encodeURIComponent(params.vendorId)}/orders/invoices`,
    body,
  });

  const list = Array.isArray(res.data?.responseList) ? res.data.responseList : [];
  const failures = list
    .filter(item => item.succeed === false)
    .map(item => ({
      shipmentBoxId: String(item.shipmentBoxId ?? ""),
      message: String(item.resultMessage || "전송 실패"),
    }));
  return {
    succeedCount: Number(res.data?.succeedCount ?? list.filter(i => i.succeed).length),
    failedCount: Number(res.data?.failedCount ?? failures.length),
    failures,
  };
}

// --- Seller Products & Inventory/Price/Sold-out (상품·재고) ---

export type CoupangProductItem = {
  vendorItemId: number;
  itemName: string;
  salePrice: number;
  quantity: number;
  onSale: boolean;
};

export type CoupangProductRow = {
  sellerProductId: string;
  sellerProductName: string;
  statusName: string;
  brand: string;
  createdAt: string;
  items: CoupangProductItem[];
};

type RawSellerProductSummary = {
  sellerProductId?: number | string;
  sellerProductName?: string;
  statusName?: string;
  brand?: string;
  createdAt?: string;
};

type RawSellerProductDetail = {
  sellerProductId?: number | string;
  sellerProductName?: string;
  statusName?: string;
  brand?: string;
  createdAt?: string;
  items?: Array<{
    vendorItemId?: number;
    itemName?: string;
    salePrice?: number;
    maximumBuyCount?: number;
    onSale?: boolean;
  }>;
};

export async function fetchCoupangProducts(params: {
  vendorId: string;
  accessKey: string;
  secretKey: string;
  maxProducts?: number;
}): Promise<{ products: CoupangProductRow[]; fetchedAt: string }> {
  const creds: CoupangCreds = {
    vendorId: params.vendorId,
    accessKey: params.accessKey,
    secretKey: params.secretKey,
  };
  const limit = Math.min(Math.max(params.maxProducts || 20, 1), 50);
  const query = new URLSearchParams({
    vendorId: params.vendorId,
    maxPerPage: String(limit),
  }).toString();

  const res = await coupangRequest<{ data?: RawSellerProductSummary[] }>({
    creds,
    method: "GET",
    path: "/v2/providers/seller_api/apis/api/v1/marketplace/seller-products",
    query,
  });

  const summaries = (Array.isArray(res.data) ? res.data : []).slice(0, limit);
  const products: CoupangProductRow[] = [];

  // Load details for up to 12 products to keep response snappy & conserve proxy quota.
  for (let i = 0; i < summaries.length; i++) {
    const s = summaries[i];
    const id = String(s.sellerProductId ?? "");
    let items: CoupangProductItem[] = [];
    if (id && i < 12) {
      try {
        const detail = await coupangRequest<{ data?: RawSellerProductDetail }>({
          creds,
          method: "GET",
          path: `/v2/providers/seller_api/apis/api/v1/marketplace/seller-products/${encodeURIComponent(id)}`,
        });
        items = (Array.isArray(detail.data?.items) ? detail.data.items : [])
          .filter(it => Number(it.vendorItemId || 0) > 0)
          .map(it => ({
            vendorItemId: Number(it.vendorItemId || 0),
            itemName: String(it.itemName || ""),
            salePrice: Number(it.salePrice || 0),
            quantity: Number(it.maximumBuyCount ?? 0),
            onSale: it.onSale !== false,
          }));
      } catch {
        items = [];
      }
    }
    products.push({
      sellerProductId: id,
      sellerProductName: String(s.sellerProductName || ""),
      statusName: String(s.statusName || ""),
      brand: String(s.brand || ""),
      createdAt: String(s.createdAt || ""),
      items,
    });
  }

  return { products, fetchedAt: new Date().toISOString() };
}

export async function updateCoupangVendorItem(params: {
  vendorId: string;
  accessKey: string;
  secretKey: string;
  vendorItemId: number;
  action: "price" | "quantity" | "resume" | "stop";
  value?: number;
}): Promise<void> {
  const creds: CoupangCreds = {
    vendorId: params.vendorId,
    accessKey: params.accessKey,
    secretKey: params.secretKey,
  };
  const itemId = encodeURIComponent(String(params.vendorItemId));
  if (params.action === "price") {
    const price = Math.max(100, Math.round(Number(params.value || 0)));
    await coupangRequest({
      creds,
      method: "PUT",
      path: `/v2/providers/seller_api/apis/api/v1/marketplace/vendor-items/${itemId}/prices/${price}`,
    });
    return;
  }
  if (params.action === "quantity") {
    const qty = Math.max(0, Math.round(Number(params.value || 0)));
    await coupangRequest({
      creds,
      method: "PUT",
      path: `/v2/providers/seller_api/apis/api/v1/marketplace/vendor-items/${itemId}/quantities/${qty}`,
    });
    return;
  }
  if (params.action === "resume") {
    await coupangRequest({
      creds,
      method: "PUT",
      path: `/v2/providers/seller_api/apis/api/v1/marketplace/vendor-items/${itemId}/sales/resume`,
    });
    return;
  }
  await coupangRequest({
    creds,
    method: "PUT",
    path: `/v2/providers/seller_api/apis/api/v1/marketplace/vendor-items/${itemId}/sales/stop`,
  });
}
