import http from "node:http";
import https from "node:https";
import tls from "node:tls";
import { getCoupangProxyUrl } from "@/lib/coupang-api";

export class ElevenStApiError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.status = status;
  }
}

export type ElevenStOrderRow = {
  channel: "11st";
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

const ORDER_STATUS_LABELS: Record<string, string> = {
  "101": "입금대기",
  "102": "결제완료",
  "103": "결제완료",
  "104": "배송준비중",
  "105": "배송중",
  "106": "배송완료",
  "107": "구매확정",
  "202": "결제완료",
  "301": "발송준비",
  "401": "배송중",
  "501": "배송완료",
};

function decodeXmlBuffer(buf: Buffer, contentType: string): string {
  const ct = contentType.toLowerCase();
  const asciiHead = buf.subarray(0, 120).toString("latin1").toLowerCase();
  if (ct.includes("euc-kr") || asciiHead.includes("euc-kr")) {
    try {
      return new TextDecoder("euc-kr").decode(buf);
    } catch {
      return buf.toString("utf8");
    }
  }
  return buf.toString("utf8");
}

async function getHttpViaProxy(
  targetUrl: string,
  headers: Record<string, string>,
  proxyUrlStr: string,
  timeoutMs = 15_000,
): Promise<{ status: number; contentType: string; buffer: Buffer }> {
  const target = new URL(targetUrl);
  const proxy = new URL(proxyUrlStr);
  const proxyPort = Number(proxy.port || (proxy.protocol === "https:" ? 443 : 80));
  const reqHeaders: Record<string, string> = {
    ...headers,
    Host: target.host,
  };
  if (proxy.username || proxy.password) {
    const auth = Buffer.from(
      `${decodeURIComponent(proxy.username)}:${decodeURIComponent(proxy.password)}`,
    ).toString("base64");
    reqHeaders["Proxy-Authorization"] = `Basic ${auth}`;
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
      done(() => reject(new ElevenStApiError("11번가 API 응답 시간이 초과되었습니다.", 504)));
    }, timeoutMs);
    const transport = proxy.protocol === "https:" ? https : http;
    const req = transport.request(
      {
        host: proxy.hostname,
        port: proxyPort,
        method: "GET",
        path: targetUrl,
        headers: reqHeaders,
      },
      apiRes => {
        const chunks: Buffer[] = [];
        apiRes.on("data", chunk => chunks.push(Buffer.from(chunk)));
        apiRes.on("end", () => {
          done(() =>
            resolve({
              status: apiRes.statusCode || 502,
              contentType: String(apiRes.headers["content-type"] || ""),
              buffer: Buffer.concat(chunks),
            }),
          );
        });
      },
    );
    req.on("error", err => done(() => reject(err)));
    req.end();
  });
}

async function getWithOptionalProxy(
  targetUrl: string,
  headers: Record<string, string>,
  timeoutMs = 15_000,
): Promise<{ status: number; contentType: string; buffer: Buffer }> {
  const proxyUrlStr = getCoupangProxyUrl();
  if (!proxyUrlStr) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(targetUrl, {
        method: "GET",
        headers,
        cache: "no-store",
        signal: controller.signal,
      });
      const arr = await res.arrayBuffer();
      return {
        status: res.status,
        contentType: res.headers.get("content-type") || "",
        buffer: Buffer.from(arr),
      };
    } finally {
      clearTimeout(timer);
    }
  }

  const target = new URL(targetUrl);
  const proxy = new URL(proxyUrlStr);
  const targetHost = target.hostname;
  const targetPort = Number(target.port || (target.protocol === "https:" ? 443 : 80));
  const proxyPort = Number(proxy.port || (proxy.protocol === "https:" ? 443 : 80));

  if (target.protocol === "http:") {
    return getHttpViaProxy(targetUrl, headers, proxyUrlStr, timeoutMs);
  }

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
      done(() => reject(new ElevenStApiError("11번가 API 응답 시간이 초과되었습니다.", 504)));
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
        done(() => reject(new ElevenStApiError(`고정 IP 프록시 연결 실패(${res.statusCode}).`, 502)));
        return;
      }
      const tlsSocket = tls.connect({
        socket,
        servername: targetHost,
        minVersion: "TLSv1.2",
        ALPNProtocols: ["http/1.1"],
      });
      tlsSocket.on("error", err => done(() => reject(err)));
      const req = https.request(
        {
          hostname: targetHost,
          port: targetPort,
          path: `${target.pathname}${target.search}`,
          method: "GET",
          headers: { ...headers, Host: targetHost },
          createConnection: () => tlsSocket,
        },
        apiRes => {
          const chunks: Buffer[] = [];
          apiRes.on("data", chunk => chunks.push(Buffer.from(chunk)));
          apiRes.on("end", () => {
            done(() =>
              resolve({
                status: apiRes.statusCode || 502,
                contentType: String(apiRes.headers["content-type"] || ""),
                buffer: Buffer.concat(chunks),
              }),
            );
          });
        },
      );
      req.on("error", err => done(() => reject(err)));
      req.end();
    });
    connectReq.end();
  });
}

function unescapeXml(v: string): string {
  return v
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .trim();
}

function extractTag(xml: string, tag: string): string {
  const re = new RegExp(`<(?:[a-zA-Z0-9]+:)?${tag}>([\\s\\S]*?)</(?:[a-zA-Z0-9]+:)?${tag}>`, "i");
  const m = xml.match(re);
  return m ? unescapeXml(m[1]) : "";
}

function splitOrderBlocks(xml: string): string[] {
  const matches = xml.match(/<(?:[a-zA-Z0-9]+:)?order\b[^>]*>[\s\S]*?<\/(?:[a-zA-Z0-9]+:)?order>/gi);
  return matches || [];
}

function toCompactDateTime(dateStr: string, endOfDay: boolean): string {
  const clean = dateStr.replace(/-/g, "").slice(0, 8);
  return `${clean}${endOfDay ? "2359" : "0000"}`;
}

function clamp7Days(start: string, end: string): { start: string; end: string } {
  const kst = new Date(Date.now() + 9 * 60 * 60 * 1000);
  const today = kst.toISOString().slice(0, 10);
  const safeEnd = /^\d{4}-\d{2}-\d{2}$/.test(end) ? end : today;
  const endMs = new Date(`${safeEnd}T00:00:00Z`).getTime();
  const defaultStart = new Date(endMs - 6 * 86_400_000).toISOString().slice(0, 10);
  let safeStart = /^\d{4}-\d{2}-\d{2}$/.test(start) ? start : defaultStart;
  const startMs = new Date(`${safeStart}T00:00:00Z`).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || startMs > endMs) {
    return { start: defaultStart, end: safeEnd };
  }
  // 11st complete orders API allows max 7 days range per call.
  const maxSpan = 6 * 86_400_000;
  if (endMs - startMs > maxSpan) {
    safeStart = new Date(endMs - maxSpan).toISOString().slice(0, 10);
  }
  return { start: safeStart, end: safeEnd };
}

export async function fetchElevenStOrders(params: {
  apiKey: string;
  start: string;
  end: string;
}): Promise<{ orders: ElevenStOrderRow[]; range: { start: string; end: string }; fetchedAt: string }> {
  const range = clamp7Days(params.start, params.end);
  const startParam = toCompactDateTime(range.start, false);
  const endParam = toCompactDateTime(range.end, true);
  const url = `https://api.11st.co.kr/rest/ordservices/complete/${startParam}/${endParam}`;

  const reqHeaders = {
    openapikey: params.apiKey,
    Accept: "application/xml",
    "User-Agent": "Sanjihook/1.0",
  };
  let res: { status: number; contentType: string; buffer: Buffer };
  try {
    res = await getWithOptionalProxy(url, reqHeaders);
  } catch (httpsErr) {
    // Fallback to HTTP through the same Fixie static IP if 11st drops TLS from proxy region.
    const httpUrl = url.replace(/^https:\/\//, "http://");
    try {
      res = await getWithOptionalProxy(httpUrl, reqHeaders);
    } catch {
      const msg = httpsErr instanceof Error ? httpsErr.message.slice(0, 120) : "연결 오류";
      throw new ElevenStApiError(`11번가 서버 연결에 실패했습니다. (${msg})`, 502);
    }
  }
  const xml = decodeXmlBuffer(res.buffer, res.contentType);
  const resultCode = extractTag(xml, "result_code") || extractTag(xml, "resultCode");
  const resultMsg =
    extractTag(xml, "result_text") ||
    extractTag(xml, "resultMessage") ||
    extractTag(xml, "message");

  if (resultCode && resultCode !== "0" && resultCode !== "200") {
    if (resultCode === "-1" && resultMsg.includes("조회") && resultMsg.includes("없")) {
      return { orders: [], range, fetchedAt: new Date().toISOString() };
    }
    throw new ElevenStApiError(
      `11번가 API 오류(${resultCode}): ${(resultMsg || "인증 또는 IP 확인 필요").slice(0, 140)}`,
      400,
    );
  }

  if (res.status < 200 || res.status >= 300) {
    const snippet = (resultMsg || xml.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()).slice(0, 140);
    throw new ElevenStApiError(
      `11번가 API 오류(${res.status}): ${snippet || "Open API Key와 허용 IP 등록 여부를 확인해주세요."}`,
      res.status === 401 || res.status === 403 ? 400 : 502,
    );
  }

  const blocks = splitOrderBlocks(xml);
  const orders: ElevenStOrderRow[] = blocks.map(b => {
    const ordNo = extractTag(b, "ordNo");
    const seq = extractTag(b, "ordPrdSeq") || "1";
    const status = extractTag(b, "ordPrdStat") || extractTag(b, "ordStDtlCd") || "102";
    const qty = Number(extractTag(b, "ordQty") || 1);
    const amount = Number(extractTag(b, "ordAmt") || extractTag(b, "selPrc") || 0);
    const rawDate = extractTag(b, "ordDt");
    const orderedAt = rawDate
      ? rawDate.replace(" ", "T")
      : "";
    return {
      channel: "11st",
      shipmentBoxId: `${ordNo}-${seq}`,
      orderId: ordNo,
      orderedAt,
      status,
      statusLabel: extractTag(b, "ordStDtlNm") || ORDER_STATUS_LABELS[status] || "결제완료",
      buyerName: extractTag(b, "ordNm"),
      receiverName: extractTag(b, "rcvrNm"),
      receiverPhone: extractTag(b, "rcvrPrtblNo") || extractTag(b, "rcvrTlphn") || extractTag(b, "rcvrTel1"),
      receiverAddress: [extractTag(b, "rcvrBaseAddr"), extractTag(b, "rcvrDtlsAddr") || extractTag(b, "rcvrDtlAddr")].filter(Boolean).join(" "),
      parcelPrintMessage: extractTag(b, "ordDlvReqCont"),
      items: [
        {
          vendorItemId: Number(extractTag(b, "prdNo") || 0),
          sellerProductName: extractTag(b, "prdNm"),
          vendorItemName: extractTag(b, "slctPrdOptNm"),
          shippingCount: qty,
          orderPrice: amount,
          salesPrice: Number(extractTag(b, "selPrc") || amount),
        },
      ],
      totalAmount: amount,
      shippingPrice: Number(extractTag(b, "dlvCst") || 0),
      invoiceNumber: extractTag(b, "invcNo"),
      deliveryCompanyName: extractTag(b, "dlvEtprsCd"),
    };
  });

  orders.sort((a, b) => b.orderedAt.localeCompare(a.orderedAt));
  return { orders, range, fetchedAt: new Date().toISOString() };
}
