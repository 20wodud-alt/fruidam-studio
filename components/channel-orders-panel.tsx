"use client";

import { useCallback, useMemo, useState } from "react";
import { Download } from "lucide-react";
import { optionName, won, type ProductMapping, type SupplyOrder, type SupplyProduct } from "@/lib/commerce";
import { ProductMatchingWorkspace } from "@/components/product-matching-workspace";
import type { ProductMappingEntry } from "@/lib/order-excel";

type ChannelWorkTab = "orders" | "matching" | "invoices" | "claims" | "products";
type DatePreset = "today" | "yesterday" | "7d" | "31d" | "this_month" | "last_month" | "custom";
const CHANNELS = ["전체", "쿠팡", "스마트스토어", "토스쇼핑", "11번가"] as const;
const CARRIERS = ["CJ대한통운", "한진택배", "롯데택배", "우체국택배", "로젠택배", "경동택배", "대신택배"];

const CHANNEL_BADGE_STYLES: Record<string, { label: string; bg: string; fg: string; border: string }> = {
  coupang: { label: "쿠팡", bg: "#fff1f0", fg: "#b42318", border: "#f5c2be" },
  smartstore: { label: "스마트스토어", bg: "#edf7f0", fg: "#1b6e3c", border: "#b9dfc4" },
  "11st": { label: "11번가", bg: "#fff4ec", fg: "#c2410c", border: "#f7cfa8" },
  toss: { label: "토스쇼핑", bg: "#eef4ff", fg: "#1d4ed8", border: "#c3d5fc" },
};

function ChannelBadge({ id }: { id: keyof typeof CHANNEL_BADGE_STYLES }) {
  const s = CHANNEL_BADGE_STYLES[id] || CHANNEL_BADGE_STYLES.coupang;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        padding: "1px 6px",
        borderRadius: 4,
        fontSize: 11,
        fontWeight: 700,
        lineHeight: 1.4,
        background: s.bg,
        color: s.fg,
        border: `1px solid ${s.border}`,
        whiteSpace: "nowrap",
        marginRight: 6,
      }}
    >
      {s.label}
    </span>
  );
}

export type CoupangOrderRow = {
  channel?: "coupang" | "toss" | "11st" | "smartstore";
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

type CoupangClaimRow = {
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

type CoupangProductItem = {
  vendorItemId: number;
  itemName: string;
  salePrice: number;
  quantity: number;
  onSale: boolean;
};

type CoupangProductRow = {
  sellerProductId: string;
  sellerProductName: string;
  statusName: string;
  brand: string;
  createdAt: string;
  items: CoupangProductItem[];
};

type Props = {
  isLoggedIn?: boolean;
  depositBalance?: number;
  channelIntegrations: { channel: string; enabled: boolean; configured: boolean }[];
  products: SupplyProduct[];
  mappings: (ProductMappingEntry & Partial<ProductMapping>)[];
  orders: SupplyOrder[];
  onMappingsUpdated: (next: (ProductMappingEntry & Partial<ProductMapping>)[]) => void;
  onOrdersUpdated: (next: SupplyOrder[]) => void;
  onToast: (message: string) => void;
};

function dateStr(d: Date) {
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

function presetDates(preset: Exclude<DatePreset, "custom">) {
  const now = new Date();
  const end = dateStr(now);
  if (preset === "today") return { start: end, end };
  if (preset === "yesterday") {
    const y = new Date(now.getTime() - 86_400_000);
    const s = dateStr(y);
    return { start: s, end: s };
  }
  if (preset === "7d") return { start: dateStr(new Date(now.getTime() - 7 * 86_400_000)), end };
  if (preset === "31d") return { start: dateStr(new Date(now.getTime() - 31 * 86_400_000)), end };
  if (preset === "this_month") return { start: dateStr(new Date(now.getFullYear(), now.getMonth(), 1)), end };
  return {
    start: dateStr(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
    end: dateStr(new Date(now.getFullYear(), now.getMonth(), 0)),
  };
}

export function ChannelOrdersPanel({
  isLoggedIn = true,
  depositBalance = 0,
  channelIntegrations,
  products,
  mappings,
  orders: supplyOrders,
  onMappingsUpdated,
  onOrdersUpdated,
  onToast,
}: Props) {
  const [workTab, setWorkTab] = useState<ChannelWorkTab>("orders");
  const [channel, setChannel] = useState<(typeof CHANNELS)[number]>("쿠팡");
  const [showGuide, setShowGuide] = useState(false);

  const [preset, setPreset] = useState<DatePreset>("31d");
  const [startDate, setStartDate] = useState(() => presetDates("31d").start);
  const [endDate, setEndDate] = useState(() => presetDates("31d").end);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Orders & selection
  const [coupangOrders, setCoupangOrders] = useState<CoupangOrderRow[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState("");
  const [ordersFetchedAt, setOrdersFetchedAt] = useState("");
  const [selectedOrderKeys, setSelectedOrderKeys] = useState<Set<string>>(new Set());
  const [registeredOrderKeys, setRegisteredOrderKeys] = useState<Set<string>>(new Set());
  const [placingOrders, setPlacingOrders] = useState(false);
  const [autoOrderOn, setAutoOrderOn] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem("sanjihook-auto-order") === "1";
  });

  // Mapping modal for unmatched order
  const [mappingTarget, setMappingTarget] = useState<{ excelName: string; excelOption: string } | null>(null);
  const [pickProductId, setPickProductId] = useState("");
  const [pickOptionId, setPickOptionId] = useState("");
  const [savingMapping, setSavingMapping] = useState(false);

  // Invoice sending state
  const [invoiceDrafts, setInvoiceDrafts] = useState<Record<string, { carrier: string; invoiceNumber: string }>>({});
  const [selectedInvoiceKeys, setSelectedInvoiceKeys] = useState<Set<string>>(new Set());
  const [sentInvoiceKeys, setSentInvoiceKeys] = useState<Set<string>>(new Set());
  const [sendingInvoices, setSendingInvoices] = useState(false);

  // Claims state
  const [claims, setClaims] = useState<CoupangClaimRow[]>([]);
  const [claimKind, setClaimKind] = useState<"all" | "return" | "exchange">("all");
  const [claimsLoading, setClaimsLoading] = useState(false);
  const [claimsError, setClaimsError] = useState("");
  const [claimsFetchedAt, setClaimsFetchedAt] = useState("");

  // Products state
  const [coupangProducts, setCoupangProducts] = useState<CoupangProductRow[]>([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productsError, setProductsError] = useState("");
  const [productsFetchedAt, setProductsFetchedAt] = useState("");
  const [productQuery, setProductQuery] = useState("");
  const [priceDrafts, setPriceDrafts] = useState<Record<number, string>>({});
  const [qtyDrafts, setQtyDrafts] = useState<Record<number, string>>({});
  const [updatingItemId, setUpdatingItemId] = useState<number | null>(null);

  const coupangConfigured = channelIntegrations.some(c => c.channel === "coupang" && c.configured && c.enabled);
  const tossConfigured = channelIntegrations.some(c => c.channel === "toss" && c.configured && c.enabled);
  const elevenConfigured = channelIntegrations.some(c => c.channel === "11st" && c.configured && c.enabled);
  const smartConfigured = channelIntegrations.some(c => c.channel === "smartstore" && c.configured && c.enabled);
  const isCoupangView = channel === "쿠팡" || channel === "전체";
  const isLiveOrdersView = true;
  const hasLiveOrdersConfig =
    channel === "쿠팡"
      ? coupangConfigured
      : channel === "토스쇼핑"
        ? tossConfigured
        : channel === "11번가"
          ? elevenConfigured
          : channel === "스마트스토어"
            ? smartConfigured
            : coupangConfigured || tossConfigured || elevenConfigured || smartConfigured;
  const channelIdMap: Record<string, string> = {
    쿠팡: "coupang",
    스마트스토어: "smartstore",
    "11번가": "11st",
    토스쇼핑: "toss",
  };
  const selectedChannelConfigured =
    channel === "전체"
      ? channelIntegrations.some(c => c.configured && c.enabled)
      : channelIntegrations.some(c => c.channel === channelIdMap[channel] && c.configured && c.enabled);

  function renderChannelEmptyNotice() {
    if (!isLoggedIn) {
      return (
        <>
          <p style={{ margin: "0 0 8px", color: "#4a574f", fontSize: 15, fontWeight: 650 }}>
            로그인 후 판매 채널 API 연동을 등록해 이용할 수 있습니다.
          </p>
          <a className="fd-text-link" href="/login" style={{ justifyContent: "center" }}>
            로그인하러 가기
          </a>
        </>
      );
    }
    if (!isCoupangView) {
      return (
        <>
          <p style={{ margin: "0 0 8px", color: "#4a574f", fontSize: 15, fontWeight: 650 }}>
            {selectedChannelConfigured
              ? `${channel} API 연동 기능은 준비 중입니다.`
              : `${channel} 연동이 아직 등록되지 않았습니다.`}
          </p>
          {selectedChannelConfigured ? (
            <p className="fd-caption" style={{ margin: 0 }}>
              오픈 시 등록된 API 키로 바로 조회할 수 있습니다.
            </p>
          ) : (
            <a className="fd-text-link" href="/mypage?tab=integrations" style={{ justifyContent: "center" }}>
              마이페이지 &gt; 연동 관리에서 API 키 등록하기
            </a>
          )}
        </>
      );
    }
    if (!coupangConfigured) {
      return (
        <>
          <p style={{ margin: "0 0 8px", color: "#4a574f", fontSize: 15, fontWeight: 650 }}>
            {channel === "전체" ? "판매 채널" : channel} 연동이 아직 등록되지 않았습니다.
          </p>
          <a className="fd-text-link" href="/mypage?tab=integrations" style={{ justifyContent: "center" }}>
            마이페이지 &gt; 연동 관리에서 API 키 등록하기
          </a>
        </>
      );
    }
    return null;
  }

  function applyPreset(next: Exclude<DatePreset, "custom">) {
    const r = presetDates(next);
    setPreset(next);
    setStartDate(r.start);
    setEndDate(r.end);
  }

  const findMapping = useCallback(
    (excelName: string, excelOption: string) => {
      const n = excelName.trim().toLowerCase();
      const o = excelOption.trim().toLowerCase();
      return (
        mappings.find(m => m.excelName.toLowerCase() === n && m.excelOption.toLowerCase() === o) ||
        mappings.find(m => m.excelName.toLowerCase() === n && !m.excelOption)
      );
    },
    [mappings],
  );

  async function fetchOrders() {
    if (!isLiveOrdersView) {
      onToast(`${channel} 주문 수집 기능은 준비 중입니다.`);
      return;
    }
    if (!hasLiveOrdersConfig) {
      onToast(`${channel === "전체" ? "판매 채널" : channel} API 키를 마이페이지 > 연동 관리에서 먼저 등록해주세요.`);
      return;
    }
    setOrdersLoading(true);
    setOrdersError("");
    try {
      const params = new URLSearchParams({ start: startDate, end: endDate }).toString();
      const tasks: Promise<CoupangOrderRow[]>[] = [];
      const errors: string[] = [];

      if ((channel === "쿠팡" || channel === "전체") && coupangConfigured) {
        tasks.push(
          fetch(`/api/channels/coupang/orders?${params}`, { cache: "no-store" }).then(async r => {
            const d = await r.json();
            if (!r.ok) {
              errors.push(`쿠팡: ${d.error || "조회 실패"}`);
              return [];
            }
            return (Array.isArray(d.orders) ? d.orders : []).map((row: CoupangOrderRow) => ({
              ...row,
              channel: "coupang" as const,
            }));
          }),
        );
      }
      if ((channel === "토스쇼핑" || channel === "전체") && tossConfigured) {
        tasks.push(
          fetch(`/api/channels/toss/orders?${params}`, { cache: "no-store" }).then(async r => {
            const d = await r.json();
            if (!r.ok) {
              errors.push(`토스쇼핑: ${d.error || "조회 실패"}`);
              return [];
            }
            return (Array.isArray(d.orders) ? d.orders : []).map((row: CoupangOrderRow) => ({
              ...row,
              channel: "toss" as const,
            }));
          }),
        );
      }
      if ((channel === "11번가" || channel === "전체") && elevenConfigured) {
        tasks.push(
          fetch(`/api/channels/11st/orders?${params}`, { cache: "no-store" }).then(async r => {
            const d = await r.json();
            if (!r.ok) {
              errors.push(`11번가: ${d.error || "조회 실패"}`);
              return [];
            }
            return (Array.isArray(d.orders) ? d.orders : []).map((row: CoupangOrderRow) => ({
              ...row,
              channel: "11st" as const,
            }));
          }),
        );
      }
      if ((channel === "스마트스토어" || channel === "전체") && smartConfigured) {
        tasks.push(
          fetch(`/api/channels/smartstore/orders?${params}`, { cache: "no-store" }).then(async r => {
            const d = await r.json();
            if (!r.ok) {
              errors.push(`스마트스토어: ${d.error || "조회 실패"}`);
              return [];
            }
            return (Array.isArray(d.orders) ? d.orders : []).map((row: CoupangOrderRow) => ({
              ...row,
              channel: "smartstore" as const,
            }));
          }),
        );
      }

      const results = await Promise.all(tasks);
      const merged = results
        .flat()
        .sort((a, b) => (b.orderedAt || "").localeCompare(a.orderedAt || ""));

      setCoupangOrders(merged);
      setOrdersFetchedAt(new Date().toISOString());
      setSelectedOrderKeys(new Set());
      if (errors.length && merged.length === 0) {
        const msg = errors.join(" / ");
        setOrdersError(msg);
        onToast(msg);
        return;
      }
      if (errors.length) {
        onToast(`주문 ${merged.length}건 불러옴 · 일부 실패(${errors.join(", ")})`);
        return;
      }
      onToast(
        channel === "전체"
          ? `주문 ${merged.length}건을 불러왔습니다.`
          : `${channel} 주문 ${merged.length}건을 불러왔습니다.`,
      );
    } catch {
      const msg = "주문 조회 중 네트워크 오류가 발생했습니다.";
      setOrdersError(msg);
      onToast(msg);
    } finally {
      setOrdersLoading(false);
    }
  }

  async function fetchClaims() {
    if (!isCoupangView) {
      onToast(`${channel} 반품·교환 수집은 준비 중입니다.`);
      return;
    }
    if (!coupangConfigured) {
      onToast("쿠팡 API 키를 마이페이지 > 연동 관리에서 먼저 등록해주세요.");
      return;
    }
    setClaimsLoading(true);
    setClaimsError("");
    try {
      const params = new URLSearchParams({ start: startDate, end: endDate, kind: claimKind });
      const r = await fetch(`/api/channels/coupang/claims?${params.toString()}`, { cache: "no-store" });
      const d = await r.json();
      if (!r.ok) {
        const msg = d.error || "쿠팡 반품·교환 내역을 조회하지 못했습니다.";
        setClaimsError(msg);
        onToast(msg);
        return;
      }
      const list: CoupangClaimRow[] = Array.isArray(d.claims) ? d.claims : [];
      setClaims(list);
      setClaimsFetchedAt(d.fetchedAt || new Date().toISOString());
      onToast(`반품·교환 ${list.length}건을 불러왔습니다.`);
    } catch {
      const msg = "반품·교환 조회 중 네트워크 오류가 발생했습니다.";
      setClaimsError(msg);
      onToast(msg);
    } finally {
      setClaimsLoading(false);
    }
  }

  async function fetchProducts() {
    if (!isCoupangView) {
      onToast(`${channel} 상품·재고 관리 API는 준비 중입니다.`);
      return;
    }
    if (!coupangConfigured) {
      onToast("쿠팡 API 키를 마이페이지 > 연동 관리에서 먼저 등록해주세요.");
      return;
    }
    setProductsLoading(true);
    setProductsError("");
    try {
      const r = await fetch("/api/channels/coupang/products", { cache: "no-store" });
      const d = await r.json();
      if (!r.ok) {
        const msg = d.error || "쿠팡 상품 목록을 조회하지 못했습니다.";
        setProductsError(msg);
        onToast(msg);
        return;
      }
      const list: CoupangProductRow[] = Array.isArray(d.products) ? d.products : [];
      setCoupangProducts(list);
      setProductsFetchedAt(d.fetchedAt || new Date().toISOString());
      onToast(
        channel === "전체"
          ? `상품 ${list.length}개를 불러왔습니다.`
          : `쿠팡 상품 ${list.length}개를 불러왔습니다.`,
      );
    } catch {
      const msg = "쿠팡 상품 조회 중 네트워크 오류가 발생했습니다.";
      setProductsError(msg);
      onToast(msg);
    } finally {
      setProductsLoading(false);
    }
  }

  const filteredOrders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return coupangOrders.filter(o => {
      const rowCh = o.channel || "coupang";
      if (channel === "쿠팡" && rowCh !== "coupang") return false;
      if (channel === "토스쇼핑" && rowCh !== "toss") return false;
      if (channel === "11번가" && rowCh !== "11st") return false;
      if (channel === "스마트스토어" && rowCh !== "smartstore") return false;
      if (!isLiveOrdersView) return false;
      const key = o.shipmentBoxId || o.orderId;
      const item = o.items[0];
      const mapped = item ? findMapping(item.sellerProductName, item.vendorItemName) : undefined;
      const registered = registeredOrderKeys.has(key);
      if (statusFilter === "unmatched" && mapped) return false;
      if (statusFilter === "ready" && (!mapped || registered)) return false;
      if (statusFilter === "ordered" && !registered) return false;
      if (!q) return true;
      const itemText = o.items.map(i => `${i.sellerProductName} ${i.vendorItemName}`).join(" ");
      return [o.orderId, o.shipmentBoxId, o.buyerName, o.receiverName, o.invoiceNumber, itemText]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [coupangOrders, channel, isLiveOrdersView, query, statusFilter, findMapping, registeredOrderKeys]);

  // Orders eligible for invoice sending (either not yet shipped in Coupang or matched with a local tracking number)
  const invoiceCandidates = useMemo(() => {
    return coupangOrders.filter(o => {
      const key = o.shipmentBoxId || o.orderId;
      if (sentInvoiceKeys.has(key)) return false;
      return !o.invoiceNumber && ["ACCEPT", "INSTRUCT", "DEPARTURE"].includes(o.status);
    });
  }, [coupangOrders, sentInvoiceKeys]);

  const soldOutCount = useMemo(() => {
    return coupangProducts.reduce(
      (sum, p) => sum + p.items.filter(it => !it.onSale || it.quantity <= 0).length,
      0,
    );
  }, [coupangProducts]);

  const pendingOrderCount = useMemo(() => {
    return coupangOrders.filter(o => {
      const key = o.shipmentBoxId || o.orderId;
      return !registeredOrderKeys.has(key) && ["ACCEPT", "INSTRUCT"].includes(o.status);
    }).length;
  }, [coupangOrders, registeredOrderKeys]);

  const estimatedPayment = useMemo(() => {
    let total = 0;
    let count = 0;
    for (const o of coupangOrders) {
      const key = o.shipmentBoxId || o.orderId;
      if (registeredOrderKeys.has(key) || !["ACCEPT", "INSTRUCT"].includes(o.status)) continue;
      const first = o.items[0];
      const mapped = first ? findMapping(first.sellerProductName, first.vendorItemName) : undefined;
      if (mapped && !mapped.directFulfill && mapped.productId) {
        const prod = products.find(p => p.id === mapped.productId);
        const opt = prod?.options.find(op => op.id === mapped.optionId);
        const qty = Math.max(1, o.items.reduce((s, it) => s + (it.shippingCount || 1), 0));
        const mult = mapped.quantityMultiplier && mapped.quantityMultiplier >= 1 ? mapped.quantityMultiplier : 1;
        total += (opt?.price || 0) * qty * mult;
        count += 1;
      } else {
        total += o.totalAmount || 0;
        count += 1;
      }
    }
    return { total, count, shortage: Math.max(0, total - depositBalance) };
  }, [coupangOrders, registeredOrderKeys, findMapping, products, depositBalance]);

  const filteredClaims = useMemo(() => {
    const q = query.trim().toLowerCase();
    return claims.filter(c => {
      if (claimKind !== "all" && c.kind !== claimKind) return false;
      if (!q) return true;
      return [c.orderId, c.receiptId, c.productName, c.optionName, c.requesterName, c.reason]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [claims, claimKind, query]);

  const filteredProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    if (!q) return coupangProducts;
    return coupangProducts.filter(p => {
      const itemNames = p.items.map(i => i.itemName).join(" ");
      return [p.sellerProductId, p.sellerProductName, p.brand, itemNames].join(" ").toLowerCase().includes(q);
    });
  }, [coupangProducts, productQuery]);

  function findSuggestedTracking(o: CoupangOrderRow) {
    const match = supplyOrders.find(
      so =>
        so.tracking &&
        so.carrier &&
        so.recipient.trim() === o.receiverName.trim() &&
        so.address.trim().slice(0, 10) === o.receiverAddress.trim().slice(0, 10),
    );
    return match ? { carrier: match.carrier || "CJ대한통운", invoiceNumber: match.tracking || "" } : null;
  }

  async function handlePlaceOrders() {
    const targets = coupangOrders.filter(o => selectedOrderKeys.has(o.shipmentBoxId || o.orderId));
    if (!targets.length) {
      onToast("발주할 주문을 먼저 체크해주세요.");
      return;
    }
    const unmatched = targets.find(o => {
      const item = o.items[0];
      return !item || !findMapping(item.sellerProductName, item.vendorItemName);
    });
    if (unmatched) {
      const item = unmatched.items[0];
      if (item) {
        setMappingTarget({ excelName: item.sellerProductName, excelOption: item.vendorItemName });
        const firstProduct = products[0];
        setPickProductId(firstProduct?.id || "");
        setPickOptionId(firstProduct?.options[0]?.id || "");
      }
      onToast("미매칭 상품이 있습니다. 먼저 산지훅 공급상품과 연결해주세요.");
      return;
    }
    if (!window.confirm(`선택한 쿠팡 주문 ${targets.length}건을 산지훅 공급처 발주로 등록할까요?`)) return;

    const rows = targets.map(o => {
      const item = o.items[0]!;
      const mapped = findMapping(item.sellerProductName, item.vendorItemName)!;
      const qty = Math.max(1, o.items.reduce((s, it) => s + (it.shippingCount || 1), 0));
      return {
        productId: mapped.productId,
        optionId: mapped.optionId,
        quantity: qty,
        recipient: o.receiverName,
        phone: o.receiverPhone,
        address: o.receiverAddress,
        note: [o.parcelPrintMessage, `쿠팡 주문 ${o.orderId}`].filter(Boolean).join(" / "),
      };
    });

    setPlacingOrders(true);
    try {
      const r = await fetch("/api/commerce", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "importOrders", rows }),
      });
      const d = await r.json();
      if (!r.ok) {
        onToast(d.error || "발주 등록에 실패했습니다.");
        return;
      }
      if (Array.isArray(d.orders)) onOrdersUpdated(d.orders);
      const nextReg = new Set(registeredOrderKeys);
      targets.forEach(o => nextReg.add(o.shipmentBoxId || o.orderId));
      setRegisteredOrderKeys(nextReg);
      setSelectedOrderKeys(new Set());
      onToast(`${targets.length}건을 산지훅 발주로 등록했습니다.`);
    } catch {
      onToast("발주 등록 중 네트워크 오류가 발생했습니다.");
    } finally {
      setPlacingOrders(false);
    }
  }

  async function saveMapping() {
    if (!mappingTarget || !pickProductId || !pickOptionId) return;
    const prod = products.find(p => p.id === pickProductId);
    const opt = prod?.options.find(o => o.id === pickOptionId);
    if (!prod || !opt) return;
    setSavingMapping(true);
    try {
      const r = await fetch("/api/commerce", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "saveProductMappings",
          items: [
            {
              excelName: mappingTarget.excelName,
              excelOption: mappingTarget.excelOption,
              productId: prod.id,
              productName: prod.name,
              optionId: opt.id,
              optionLabel: optionName(opt),
            },
          ],
        }),
      });
      const d = await r.json();
      if (!r.ok) {
        onToast(d.error || "상품 매칭 저장에 실패했습니다.");
        return;
      }
      if (Array.isArray(d.productMappings)) onMappingsUpdated(d.productMappings);
      setMappingTarget(null);
      onToast("상품 매칭을 저장했습니다. 이제 [선택 발주등록]을 눌러주세요.");
    } catch {
      onToast("매칭 저장 중 오류가 발생했습니다.");
    } finally {
      setSavingMapping(false);
    }
  }

  async function handleSendInvoices() {
    const targets = invoiceCandidates.filter(o => selectedInvoiceKeys.has(o.shipmentBoxId || o.orderId));
    if (!targets.length) {
      onToast("전송할 주문을 먼저 선택해주세요.");
      return;
    }
    const payload = targets.map(o => {
      const key = o.shipmentBoxId || o.orderId;
      const suggested = findSuggestedTracking(o);
      const draft = invoiceDrafts[key] || suggested || { carrier: "CJ대한통운", invoiceNumber: "" };
      return {
        key,
        shipmentBoxId: o.shipmentBoxId,
        orderId: o.orderId,
        vendorItemId: o.items[0]?.vendorItemId || 0,
        carrier: draft.carrier,
        invoiceNumber: draft.invoiceNumber.trim(),
      };
    });
    const missing = payload.find(p => !p.invoiceNumber || !p.vendorItemId);
    if (missing) {
      onToast(`주문 ${missing.orderId}의 송장번호를 입력해주세요.`);
      return;
    }
    if (!window.confirm(`선택한 ${payload.length}건의 송장을 쿠팡 Wing으로 전송할까요?`)) return;

    setSendingInvoices(true);
    try {
      const r = await fetch("/api/channels/coupang/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoices: payload }),
      });
      const d = await r.json();
      if (!r.ok) {
        onToast(d.error || "송장 전송에 실패했습니다.");
        return;
      }
      const nextSent = new Set(sentInvoiceKeys);
      const failedIds = new Set((d.failures || []).map((f: { shipmentBoxId: string }) => f.shipmentBoxId));
      payload.forEach(p => {
        if (!failedIds.has(p.shipmentBoxId)) nextSent.add(p.key);
      });
      setSentInvoiceKeys(nextSent);
      setSelectedInvoiceKeys(new Set());
      onToast(`송장 전송 완료 · 성공 ${d.succeedCount || 0}건 / 실패 ${d.failedCount || 0}건`);
    } catch {
      onToast("송장 전송 중 네트워크 오류가 발생했습니다.");
    } finally {
      setSendingInvoices(false);
    }
  }

  async function handleUpdateVendorItem(
    vendorItemId: number,
    action: "price" | "quantity" | "resume" | "stop",
    value?: number,
    label?: string,
  ) {
    const confirmMsg =
      action === "stop"
        ? "이 옵션을 쿠팡에서 품절(판매중지) 처리할까요?"
        : action === "resume"
          ? "이 옵션을 쿠팡에서 판매재개 처리할까요?"
          : `이 옵션의 ${label || "정보"}을(를) ${value}로 변경할까요?`;
    if (!window.confirm(confirmMsg)) return;

    setUpdatingItemId(vendorItemId);
    try {
      const r = await fetch("/api/channels/coupang/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vendorItemId, action, value }),
      });
      const d = await r.json();
      if (!r.ok) {
        onToast(d.error || "변경에 실패했습니다.");
        return;
      }
      setCoupangProducts(prev =>
        prev.map(p => ({
          ...p,
          items: p.items.map(it => {
            if (it.vendorItemId !== vendorItemId) return it;
            if (action === "price" && value !== undefined) return { ...it, salePrice: value };
            if (action === "quantity" && value !== undefined) return { ...it, quantity: value };
            if (action === "stop") return { ...it, onSale: false };
            if (action === "resume") return { ...it, onSale: true };
            return it;
          }),
        })),
      );
      onToast("쿠팡 상품 정보를 업데이트했습니다.");
    } catch {
      onToast("변경 중 네트워크 오류가 발생했습니다.");
    } finally {
      setUpdatingItemId(null);
    }
  }

  function downloadCsv() {
    if (!filteredOrders.length) {
      onToast("다운로드할 쿠팡 주문이 없습니다. 먼저 [조회]를 눌러주세요.");
      return;
    }
    const esc = (v: string | number) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const header = ["주문일시", "주문번호", "배송번호", "상태", "상품명", "옵션", "수량", "결제금액", "구매자", "수취인", "연락처", "배송지", "배송메모", "택배사", "송장번호"];
    const rows = filteredOrders.flatMap(o =>
      (o.items.length ? o.items : [{ sellerProductName: "", vendorItemName: "", shippingCount: 0, orderPrice: o.totalAmount }]).map(item =>
        [
          o.orderedAt.replace("T", " ").slice(0, 19),
          o.orderId,
          o.shipmentBoxId,
          o.statusLabel,
          item.sellerProductName,
          item.vendorItemName,
          item.shippingCount,
          item.orderPrice,
          o.buyerName,
          o.receiverName,
          o.receiverPhone,
          o.receiverAddress,
          o.parcelPrintMessage,
          o.deliveryCompanyName,
          o.invoiceNumber,
        ]
          .map(esc)
          .join(","),
      ),
    );
    const csv = "\uFEFF" + [header.map(esc).join(","), ...rows].join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sanjihook-coupang-orders-${startDate}-${endDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const pickProduct = products.find(p => p.id === pickProductId);

  return (
    <div className="fd-order-main">
      <div className="fd-order-guide-banner">
        <span>주문 수집·발주·송장 전송·재고 관리가 막혔나요?</span>
        <button type="button" className="fd-text-link" onClick={() => setShowGuide(v => !v)}>
          가이드 {showGuide ? "닫기" : "보기"} ↗
        </button>
      </div>
      {showGuide && (
        <div className="fd-info-card" style={{ marginBottom: 16 }}>
          <p style={{ margin: 0 }}>① <b>주문·발주</b>에서 [조회] → 주문 체크 → [선택 발주등록] → ② 공급처 송장 입력 후 <b>송장 전송</b>에서 판매채널 전송 → ③ <b>반품·교환</b> 확인 → ④ <b>상품·재고</b>에서 가격·품절 관리</p>
        </div>
      )}

      <div className="fd-between" style={{ marginBottom: 14, flexWrap: "wrap", gap: 12 }}>
        <h1 className="fd-page-title">채널 주문</h1>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {workTab === "orders" && (
            <>
              <button
                type="button"
                className="fd-button small"
                disabled={!isCoupangView || placingOrders || selectedOrderKeys.size === 0}
                onClick={handlePlaceOrders}
              >
                {placingOrders ? "발주 중..." : `선택 발주등록${isCoupangView && selectedOrderKeys.size ? ` (${selectedOrderKeys.size})` : ""}`}
              </button>
              <button
                type="button"
                className="fd-button outline small"
                disabled={!isCoupangView}
                onClick={downloadCsv}
              >
                <Download size={14} /> 엑셀 다운로드
              </button>
            </>
          )}
          {workTab === "invoices" && (
            <button
              type="button"
              className="fd-button small"
              disabled={!isCoupangView || sendingInvoices || selectedInvoiceKeys.size === 0}
              onClick={handleSendInvoices}
            >
              {sendingInvoices ? "전송 중..." : `송장 전송${isCoupangView && selectedInvoiceKeys.size ? ` (${selectedInvoiceKeys.size})` : ""}`}
            </button>
          )}
        </div>
      </div>

      {/* 1-line summary cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 10, marginBottom: 14 }}>
        {([
          { id: "orders" as const, label: "발주 대기", count: isCoupangView ? pendingOrderCount : 0 },
          { id: "invoices" as const, label: "송장 전송 대기", count: isCoupangView ? invoiceCandidates.length : 0 },
          { id: "claims" as const, label: "반품·교환", count: isCoupangView ? claims.length : 0 },
          { id: "products" as const, label: "품절 주의", count: isCoupangView ? soldOutCount : 0 },
        ]).map(card => (
          <button
            key={card.id}
            type="button"
            onClick={() => setWorkTab(card.id)}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-start",
              gap: 2,
              textAlign: "left",
              padding: "12px 14px",
              borderRadius: 10,
              border: workTab === card.id ? "1.5px solid #203f30" : "1px solid #dfe5dd",
              background: workTab === card.id ? "#f4f8f3" : "#fff",
              cursor: "pointer",
            }}
          >
            <div className="fd-caption">{card.label}</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: "#1f2e25", lineHeight: 1.2 }}>{card.count}건</div>
          </button>
        ))}
      </div>

      {/* 예상 결제액 / 예치금 잔액 비교 바 */}
      {isLoggedIn && (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 10,
            padding: "11px 16px",
            borderRadius: 10,
            marginBottom: 14,
            background: estimatedPayment.shortage > 0 ? "#fff5f3" : "#f4f8f3",
            border: estimatedPayment.shortage > 0 ? "1.5px solid #e7b5ab" : "1.5px solid #cddbcc",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", fontSize: 13, color: "#2c3d32" }}>
            <span>
              예상 결제액 <strong style={{ fontSize: 15, color: "#1f2e25" }}>{won(estimatedPayment.total)}</strong>
            </span>
            <span>
              잔액 <strong style={{ fontSize: 15, color: "#1f2e25" }}>{won(depositBalance)}</strong>
            </span>
            {estimatedPayment.shortage > 0 ? (
              <a
                href="/mypage?tab=wallet"
                style={{ fontWeight: 700, color: "#b42318", textDecoration: "underline", fontSize: 13 }}
              >
                {won(estimatedPayment.shortage)} 부족 · 충전하기
              </a>
            ) : (
              <span style={{ fontWeight: 700, color: "#1b6e3c" }}>부족 없음</span>
            )}
          </div>
          <span className="fd-caption">
            {estimatedPayment.count}건 · 매칭 상품 단가 기준 예상
          </span>
        </div>
      )}

      {/* Row 1: 5 workflow tabs + 자동 발주 토글 */}
      <div className="fd-between" style={{ marginBottom: 10, gap: 10, flexWrap: "wrap", alignItems: "center" }}>
        <div className="fd-filter-tabs" style={{ margin: 0 }}>
          <button className={workTab === "orders" ? "active" : ""} onClick={() => setWorkTab("orders")}>주문·발주</button>
          <button className={workTab === "matching" ? "active" : ""} onClick={() => setWorkTab("matching")}>상품 연결</button>
          <button className={workTab === "invoices" ? "active" : ""} onClick={() => setWorkTab("invoices")}>
            송장 전송{isCoupangView && invoiceCandidates.length > 0 ? ` (${invoiceCandidates.length})` : ""}
          </button>
          <button className={workTab === "claims" ? "active" : ""} onClick={() => setWorkTab("claims")}>반품·교환</button>
          <button className={workTab === "products" ? "active" : ""} onClick={() => setWorkTab("products")}>상품·재고</button>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={autoOrderOn}
          onClick={() => {
            const next = !autoOrderOn;
            setAutoOrderOn(next);
            try {
              window.localStorage.setItem("sanjihook-auto-order", next ? "1" : "0");
            } catch {
              // ignore storage quota errors
            }
            onToast(
              next
                ? "자동 발주 설정을 켰습니다. (예약 자동 실행 스케줄러는 추후 연결 예정)"
                : "자동 발주 설정을 껐습니다.",
            );
          }}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            border: "1px solid #d5ddd3",
            background: "#fff",
            borderRadius: 999,
            padding: "5px 10px 5px 12px",
            cursor: "pointer",
            fontSize: 12,
            fontWeight: 700,
            color: "#1f2e25",
          }}
        >
          <span>자동 발주</span>
          <span
            style={{
              width: 34,
              height: 19,
              borderRadius: 999,
              background: autoOrderOn ? "#203f30" : "#cdd5cb",
              position: "relative",
              display: "inline-block",
              transition: "background 0.15s ease",
            }}
          >
            <span
              style={{
                position: "absolute",
                top: 2,
                left: autoOrderOn ? 17 : 2,
                width: 15,
                height: 15,
                borderRadius: "50%",
                background: "#fff",
                transition: "left 0.15s ease",
              }}
            />
          </span>
          <span style={{ color: autoOrderOn ? "#203f30" : "#738077", minWidth: 26 }}>
            {autoOrderOn ? "켜짐" : "꺼짐"}
          </span>
        </button>
      </div>

      {/* Row 2: Sales channel tabs */}
      <div className="fd-filter-tabs" style={{ marginBottom: 14 }}>
        {CHANNELS.map(c => (
          <button
            key={c}
            className={channel === c ? "active" : ""}
            onClick={() => {
              setChannel(c);
              if (c !== "쿠팡" && c !== "토스쇼핑" && c !== "전체") {
                setSelectedOrderKeys(new Set());
                setSelectedInvoiceKeys(new Set());
              }
            }}
          >
            {c}
          </button>
        ))}
      </div>

      {/* TAB 1: 주문·발주 */}
      {workTab === "orders" && (
        <>
          <p className="fd-caption" style={{ marginBottom: 14 }}>
            {channel === "전체" ? "연동된 판매 채널" : channel}에서 수집한 주문을 확인하고 체크박스로 바로 <b>산지훅 발주</b>로 등록할 수 있습니다. 연동 설정은 <a href="/mypage?tab=integrations">마이페이지 &gt; 연동 관리</a>에서 합니다.
          </p>
          <section className="fd-order-filter-card">
            <div className="fd-order-filter-grid">
              <label className="fd-order-field">
                <span>검색</span>
                <input value={query} onChange={e => setQuery(e.target.value)} placeholder="주문번호·상품·구매자·수취인" />
              </label>
              <label className="fd-order-field">
                <span>처리상태</span>
                <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                  <option value="all">전체</option>
                  <option value="unmatched">미매칭</option>
                  <option value="ready">발주 가능</option>
                  <option value="ordered">발주 완료</option>
                </select>
              </label>
              <div className="fd-order-field" style={{ gridColumn: "span 2" }}>
                <span>수집일</span>
                <div className="fd-date-pills">
                  {([["today", "오늘"], ["yesterday", "어제"], ["7d", "최근 7일"], ["31d", "최근 31일"], ["this_month", "이번 달"], ["last_month", "지난달"]] as const).map(([k, label]) => (
                    <button key={k} type="button" className={preset === k ? "active" : ""} onClick={() => applyPreset(k)}>{label}</button>
                  ))}
                </div>
              </div>
            </div>
            <div className="fd-between" style={{ marginTop: 12, gap: 10, flexWrap: "wrap" }}>
              <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                <label className="fd-order-field" style={{ width: 170 }}>
                  <span>수집일 (시작)</span>
                  <input type="date" value={startDate} onChange={e => { setPreset("custom"); setStartDate(e.target.value); }} />
                </label>
                <label className="fd-order-field" style={{ width: 170 }}>
                  <span>수집일 (끝)</span>
                  <input type="date" value={endDate} onChange={e => { setPreset("custom"); setEndDate(e.target.value); }} />
                </label>
              </div>
              <button type="button" className="fd-button small" disabled={ordersLoading} onClick={fetchOrders}>
                {ordersLoading ? "조회 중..." : "조회"}
              </button>
            </div>
          </section>

          <div className="fd-panel" style={{ marginTop: 18, padding: isLiveOrdersView && (filteredOrders.length > 0 || ordersError) ? "18px 20px" : "48px 20px", textAlign: isLiveOrdersView && (filteredOrders.length > 0 || ordersError) ? "left" : "center" }}>
            {isLiveOrdersView && ordersError ? (
              <div style={{ padding: "12px 14px", borderRadius: 8, background: "#fff5f3", border: "1px solid #f0c9c0", color: "#8c3020", fontSize: 14, lineHeight: 1.55 }}>
                <strong style={{ display: "block", marginBottom: 4 }}>주문 조회 실패</strong>
                <span>{ordersError}</span>
                <div style={{ marginTop: 10 }}><a className="fd-text-link" href="/mypage?tab=integrations">마이페이지 &gt; 연동 관리 확인하기</a></div>
              </div>
            ) : isLiveOrdersView && filteredOrders.length > 0 ? (
              <>
                <div className="fd-between" style={{ marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
                  <strong style={{ fontSize: 14, color: "#203f30" }}>
                    수집 주문 {filteredOrders.length}건
                  </strong>
                  {ordersFetchedAt && <span className="fd-caption">최근 조회: {new Date(ordersFetchedAt).toLocaleString("ko-KR")}</span>}
                </div>
                <div style={{ overflowX: "auto" }}>
                  <table className="fd-order-table" style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                    <thead>
                      <tr style={{ borderBottom: "1px solid #dfe5dd", textAlign: "left", color: "#4a574f" }}>
                        <th style={{ padding: "10px 6px", width: 30 }}>
                          <input
                            type="checkbox"
                            checked={filteredOrders.length > 0 && filteredOrders.every(o => selectedOrderKeys.has(o.shipmentBoxId || o.orderId))}
                            onChange={e => {
                              const next = new Set(selectedOrderKeys);
                              filteredOrders.forEach(o => {
                                const k = o.shipmentBoxId || o.orderId;
                                if (e.target.checked) next.add(k);
                                else next.delete(k);
                              });
                              setSelectedOrderKeys(next);
                            }}
                          />
                        </th>
                        <th style={{ padding: "10px 8px", whiteSpace: "nowrap" }}>주문일시</th>
                        <th style={{ padding: "10px 8px", whiteSpace: "nowrap" }}>주문번호</th>
                        <th style={{ padding: "10px 8px", whiteSpace: "nowrap" }}>상태 / 매칭</th>
                        <th style={{ padding: "10px 8px" }}>상품 / 옵션</th>
                        <th style={{ padding: "10px 8px", whiteSpace: "nowrap" }}>수량</th>
                        <th style={{ padding: "10px 8px", whiteSpace: "nowrap" }}>금액</th>
                        <th style={{ padding: "10px 8px", whiteSpace: "nowrap" }}>수취인</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredOrders.map(o => {
                        const key = o.shipmentBoxId || o.orderId;
                        const first = o.items[0];
                        const mapped = first ? findMapping(first.sellerProductName, first.vendorItemName) : undefined;
                        const registered = registeredOrderKeys.has(key);
                        return (
                          <tr key={key} style={{ borderBottom: "1px solid #edf1eb", verticalAlign: "top" }}>
                            <td style={{ padding: "10px 6px" }}>
                              <input
                                type="checkbox"
                                checked={selectedOrderKeys.has(key)}
                                onChange={e => {
                                  const next = new Set(selectedOrderKeys);
                                  if (e.target.checked) next.add(key);
                                  else next.delete(key);
                                  setSelectedOrderKeys(next);
                                }}
                              />
                            </td>
                            <td style={{ padding: "10px 8px", whiteSpace: "nowrap", color: "#556159" }}>{o.orderedAt.replace("T", " ").slice(0, 16)}</td>
                            <td style={{ padding: "10px 8px", whiteSpace: "nowrap" }}>
                              <div style={{ display: "flex", alignItems: "center", fontWeight: 600 }}>
                                <ChannelBadge id={o.channel || "coupang"} />
                                <span>{o.orderId}</span>
                              </div>
                              {o.shipmentBoxId && <div className="fd-caption">배송 {o.shipmentBoxId}</div>}
                            </td>
                            <td style={{ padding: "10px 8px", whiteSpace: "nowrap" }}>
                              <span className="fd-status approved">{o.statusLabel}</span>
                              <div style={{ marginTop: 4 }}>
                                {registered ? (
                                  <span className="fd-caption" style={{ color: "#203f30", fontWeight: 700 }}>발주 완료</span>
                                ) : mapped ? (
                                  <span className="fd-caption" style={{ color: "#2b6cb0" }}>매칭됨</span>
                                ) : first ? (
                                  <button
                                    type="button"
                                    className="fd-text-link"
                                    style={{ fontSize: 12 }}
                                    onClick={() => {
                                      setMappingTarget({ excelName: first.sellerProductName, excelOption: first.vendorItemName });
                                      const fp = products[0];
                                      setPickProductId(fp?.id || "");
                                      setPickOptionId(fp?.options[0]?.id || "");
                                    }}
                                  >
                                    상품 연결하기
                                  </button>
                                ) : null}
                              </div>
                            </td>
                            <td style={{ padding: "10px 8px", minWidth: 200 }}>
                              {o.items.map((item, idx) => (
                                <div key={`${item.vendorItemId}-${idx}`} style={{ marginBottom: idx < o.items.length - 1 ? 4 : 0 }}>
                                  <div style={{ fontWeight: 600, color: "#1f2e25" }}>{item.sellerProductName || "상품명 없음"}</div>
                                  {item.vendorItemName && <div className="fd-caption">{item.vendorItemName}</div>}
                                </div>
                              ))}
                            </td>
                            <td style={{ padding: "10px 8px", whiteSpace: "nowrap" }}>{o.items.reduce((s, i) => s + i.shippingCount, 0)}</td>
                            <td style={{ padding: "10px 8px", whiteSpace: "nowrap", fontWeight: 600 }}>{won(o.totalAmount)}</td>
                            <td style={{ padding: "10px 8px", whiteSpace: "nowrap" }}>
                              <div>{o.receiverName}</div>
                              {o.receiverPhone && <div className="fd-caption">{o.receiverPhone}</div>}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            ) : hasLiveOrdersConfig && isLiveOrdersView ? (
              (() => {
                const labelMap: Record<string, string> = {
                  coupang: "쿠팡",
                  "11st": "11번가",
                  smartstore: "스마트스토어",
                  toss: "토스쇼핑",
                };
                const connectedNames = channelIntegrations
                  .filter(c => c.configured && c.enabled)
                  .map(c => labelMap[c.channel] || c.channel);
                if (channel === "전체") {
                  return (
                    <>
                      <p style={{ margin: "0 0 10px", color: "#203f30", fontSize: 15, fontWeight: 700 }}>
                        연동 등록된 판매 채널 ({connectedNames.length}곳)
                      </p>
                      <div style={{ display: "flex", gap: 6, justifyContent: "center", flexWrap: "wrap", marginBottom: 10 }}>
                        {connectedNames.map(name => (
                          <span key={name} className="fd-status approved">
                            {name} · 실시간
                          </span>
                        ))}
                      </div>
                      <p className="fd-caption" style={{ margin: 0 }}>
                        {ordersFetchedAt
                          ? "해당 기간에 수집된 주문이 없습니다."
                          : "상단 [조회] 버튼을 눌러 주문을 불러오세요."}
                      </p>
                    </>
                  );
                }
                return (
                  <>
                    <p style={{ margin: "0 0 8px", color: "#203f30", fontSize: 15, fontWeight: 700 }}>{channel} API 연동이 등록되어 있습니다.</p>
                    <p className="fd-caption" style={{ margin: "0 0 12px" }}>
                      {ordersFetchedAt ? `해당 기간에 수집된 ${channel} 주문이 없습니다.` : `상단 [조회] 버튼을 눌러 ${channel} 주문을 실시간으로 불러오세요.`}
                    </p>
                  </>
                );
              })()
            ) : (
              renderChannelEmptyNotice()
            )}
          </div>
        </>
      )}

      {/* TAB 1.5: 상품 연결 */}
      {workTab === "matching" && (
        <ProductMatchingWorkspace
          activeChannel={channel}
          channelIntegrations={channelIntegrations}
          products={products}
          mappings={mappings}
          onMappingsUpdated={onMappingsUpdated}
          onToast={onToast}
        />
      )}

      {/* TAB 2: 송장 전송 */}
      {workTab === "invoices" && (
        <>
          <p className="fd-caption" style={{ marginBottom: 14 }}>
            아직 송장이 등록되지 않은 {channel === "전체" ? "연동 채널" : channel} 주문을 모아 택배사·송장번호를 한 번에 전송합니다. 먼저 <b>주문·발주</b> 탭에서 [조회]를 눌러 주문을 불러오세요.
          </p>
          <div className="fd-panel" style={{ padding: isCoupangView && coupangConfigured && invoiceCandidates.length ? "18px 20px" : "48px 20px", textAlign: isCoupangView && coupangConfigured && invoiceCandidates.length ? "left" : "center" }}>
            {!isLoggedIn || !isCoupangView || !coupangConfigured ? (
              renderChannelEmptyNotice()
            ) : invoiceCandidates.length === 0 ? (
              <>
                <p style={{ margin: "0 0 8px", color: "#4a574f", fontSize: 15, fontWeight: 650 }}>전송 대기 중인 송장이 없습니다.</p>
                <button type="button" className="fd-button small outline" onClick={() => { setWorkTab("orders"); void fetchOrders(); }}>
                  {channel === "전체" ? "주문 불러오기" : `${channel} 주문 불러오기`}
                </button>
              </>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table className="fd-order-table" style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid #dfe5dd", textAlign: "left", color: "#4a574f" }}>
                      <th style={{ padding: "10px 6px", width: 30 }}>
                        <input
                          type="checkbox"
                          checked={invoiceCandidates.every(o => selectedInvoiceKeys.has(o.shipmentBoxId || o.orderId))}
                          onChange={e => {
                            const next = new Set<string>();
                            if (e.target.checked) invoiceCandidates.forEach(o => next.add(o.shipmentBoxId || o.orderId));
                            setSelectedInvoiceKeys(next);
                          }}
                        />
                      </th>
                      <th style={{ padding: "10px 8px" }}>주문번호 / 수취인</th>
                      <th style={{ padding: "10px 8px" }}>상품 / 옵션</th>
                      <th style={{ padding: "10px 8px", width: 150 }}>택배사</th>
                      <th style={{ padding: "10px 8px", width: 200 }}>송장번호</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoiceCandidates.map(o => {
                      const key = o.shipmentBoxId || o.orderId;
                      const suggested = findSuggestedTracking(o);
                      const draft = invoiceDrafts[key] || suggested || { carrier: "CJ대한통운", invoiceNumber: "" };
                      return (
                        <tr key={key} style={{ borderBottom: "1px solid #edf1eb" }}>
                          <td style={{ padding: "10px 6px" }}>
                            <input
                              type="checkbox"
                              checked={selectedInvoiceKeys.has(key)}
                              onChange={e => {
                                const next = new Set(selectedInvoiceKeys);
                                if (e.target.checked) next.add(key);
                                else next.delete(key);
                                setSelectedInvoiceKeys(next);
                              }}
                            />
                          </td>
                          <td style={{ padding: "10px 8px", whiteSpace: "nowrap" }}>
                            <div style={{ display: "flex", alignItems: "center", fontWeight: 600 }}>
                                <ChannelBadge id={o.channel || "coupang"} />
                                <span>{o.orderId}</span>
                              </div>
                            <div className="fd-caption">{o.receiverName}</div>
                          </td>
                          <td style={{ padding: "10px 8px" }}>
                            <div style={{ fontWeight: 600 }}>{o.items[0]?.sellerProductName || "상품"}</div>
                            <div className="fd-caption">{o.items[0]?.vendorItemName}</div>
                          </td>
                          <td style={{ padding: "10px 8px" }}>
                            <select
                              value={draft.carrier}
                              onChange={e => setInvoiceDrafts(prev => ({ ...prev, [key]: { ...draft, carrier: e.target.value } }))}
                              style={{ height: 34, width: "100%", borderRadius: 6, border: "1px solid #d5ddd3", padding: "0 8px" }}
                            >
                              {CARRIERS.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                          </td>
                          <td style={{ padding: "10px 8px" }}>
                            <input
                              value={draft.invoiceNumber}
                              placeholder={suggested ? `자동추천: ${suggested.invoiceNumber}` : "송장번호 입력"}
                              onChange={e => setInvoiceDrafts(prev => ({ ...prev, [key]: { ...draft, invoiceNumber: e.target.value } }))}
                              style={{ height: 34, width: "100%", borderRadius: 6, border: "1px solid #d5ddd3", padding: "0 10px" }}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* TAB 3: 반품·교환 */}
      {workTab === "claims" && (
        <>
          <p className="fd-caption" style={{ marginBottom: 14 }}>
            {channel === "전체" ? "연동된 판매 채널" : channel}에 접수된 반품·교환 요청을 실시간으로 조회합니다. 승인·거부는 해당 판매채널 관리자에서 처리해 주세요.
          </p>
          <section className="fd-order-filter-card">
            <div className="fd-order-filter-grid">
              <label className="fd-order-field">
                <span>검색</span>
                <input value={query} onChange={e => setQuery(e.target.value)} placeholder="주문번호·상품·요청자·사유" />
              </label>
              <label className="fd-order-field">
                <span>구분</span>
                <select value={claimKind} onChange={e => setClaimKind(e.target.value as "all" | "return" | "exchange")}>
                  <option value="all">전체</option>
                  <option value="return">반품</option>
                  <option value="exchange">교환</option>
                </select>
              </label>
              <div className="fd-order-field" style={{ gridColumn: "span 2" }}>
                <span>요청일</span>
                <div className="fd-date-pills">
                  {([["today", "오늘"], ["7d", "최근 7일"], ["31d", "최근 31일"]] as const).map(([k, label]) => (
                    <button key={k} type="button" className={preset === k ? "active" : ""} onClick={() => applyPreset(k)}>{label}</button>
                  ))}
                </div>
              </div>
            </div>
            <div className="fd-between" style={{ marginTop: 12, gap: 10, flexWrap: "wrap" }}>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <label className="fd-order-field" style={{ width: 170 }}>
                  <span>요청일 (시작)</span>
                  <input type="date" value={startDate} onChange={e => { setPreset("custom"); setStartDate(e.target.value); }} />
                </label>
                <label className="fd-order-field" style={{ width: 170 }}>
                  <span>요청일 (끝)</span>
                  <input type="date" value={endDate} onChange={e => { setPreset("custom"); setEndDate(e.target.value); }} />
                </label>
              </div>
              <button type="button" className="fd-button small" disabled={claimsLoading} onClick={fetchClaims}>
                {claimsLoading ? "조회 중..." : "조회"}
              </button>
            </div>
          </section>

          <div className="fd-panel" style={{ marginTop: 18, padding: isCoupangView && coupangConfigured && (filteredClaims.length || claimsError) ? "18px 20px" : "48px 20px", textAlign: isCoupangView && coupangConfigured && (filteredClaims.length || claimsError) ? "left" : "center" }}>
            {!isLoggedIn || !isCoupangView || !coupangConfigured ? (
              renderChannelEmptyNotice()
            ) : claimsError ? (
              <div style={{ padding: "12px 14px", borderRadius: 8, background: "#fff5f3", border: "1px solid #f0c9c0", color: "#8c3020", fontSize: 14 }}>
                {claimsError}
              </div>
            ) : filteredClaims.length > 0 ? (
              <div style={{ overflowX: "auto" }}>
                <table className="fd-order-table" style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid #dfe5dd", textAlign: "left", color: "#4a574f" }}>
                      <th style={{ padding: "10px 8px" }}>구분</th>
                      <th style={{ padding: "10px 8px" }}>요청일</th>
                      <th style={{ padding: "10px 8px" }}>주문번호</th>
                      <th style={{ padding: "10px 8px" }}>상태</th>
                      <th style={{ padding: "10px 8px" }}>상품 / 옵션</th>
                      <th style={{ padding: "10px 8px" }}>사유</th>
                      <th style={{ padding: "10px 8px" }}>요청자</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredClaims.map(c => (
                      <tr key={c.id} style={{ borderBottom: "1px solid #edf1eb" }}>
                        <td style={{ padding: "10px 8px", fontWeight: 700 }}>{c.kindLabel}</td>
                        <td style={{ padding: "10px 8px", whiteSpace: "nowrap" }}>{c.createdAt.replace("T", " ").slice(0, 16)}</td>
                        <td style={{ padding: "10px 8px", whiteSpace: "nowrap" }}>
                          <ChannelBadge id="coupang" />
                          {c.orderId}
                        </td>
                        <td style={{ padding: "10px 8px" }}><span className="fd-status">{c.statusLabel}</span></td>
                        <td style={{ padding: "10px 8px" }}>
                          <div style={{ fontWeight: 600 }}>{c.productName}</div>
                          <div className="fd-caption">{c.optionName} ({c.quantity}개)</div>
                        </td>
                        <td style={{ padding: "10px 8px" }}>{c.reason || "-"}</td>
                        <td style={{ padding: "10px 8px", whiteSpace: "nowrap" }}>{c.requesterName}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p style={{ margin: 0, color: "#4a574f", fontSize: 14 }}>
                {claimsFetchedAt ? "해당 기간에 접수된 반품·교환이 없습니다." : "상단 [조회] 버튼을 눌러 반품·교환 요청을 불러오세요."}
              </p>
            )}
          </div>
        </>
      )}

      {/* TAB 4: 상품·재고 */}
      {workTab === "products" && (
        <>
          <p className="fd-caption" style={{ marginBottom: 14 }}>
            {channel === "전체" ? "연동된 판매 채널" : channel}에 등록된 상품의 <b>가격 · 재고 · 품절(판매중지/재개)</b>을 바로 관리합니다. 변경 시 해당 판매채널에 즉시 반영됩니다.
          </p>
          <section className="fd-order-filter-card">
            <div style={{ display: "flex", alignItems: "flex-end", gap: 12, flexWrap: "wrap" }}>
              <label className="fd-order-field" style={{ flex: "1 1 280px", margin: 0 }}>
                <span>상품 검색</span>
                <input value={productQuery} onChange={e => setProductQuery(e.target.value)} placeholder="상품명·옵션·브랜드·상품번호" style={{ width: "100%", boxSizing: "border-box", height: 40 }} />
              </label>
              <button type="button" className="fd-button small" style={{ height: 40, padding: "0 20px", flexShrink: 0 }} disabled={productsLoading} onClick={fetchProducts}>
                {productsLoading ? "조회 중..." : "조회"}
              </button>
            </div>
          </section>

          <div className="fd-panel" style={{ marginTop: 18, padding: isCoupangView && coupangConfigured && (filteredProducts.length || productsError) ? "18px 20px" : "48px 20px", textAlign: isCoupangView && coupangConfigured && (filteredProducts.length || productsError) ? "left" : "center" }}>
            {!isLoggedIn || !isCoupangView || !coupangConfigured ? (
              renderChannelEmptyNotice()
            ) : productsError ? (
              <div style={{ padding: "12px 14px", borderRadius: 8, background: "#fff5f3", border: "1px solid #f0c9c0", color: "#8c3020", fontSize: 14 }}>
                {productsError}
              </div>
            ) : filteredProducts.length > 0 ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {filteredProducts.map(p => (
                  <div key={p.sellerProductId} style={{ border: "1px solid #e3e8e1", borderRadius: 10, padding: "12px 14px" }}>
                    <div className="fd-between" style={{ gap: 8, flexWrap: "wrap", marginBottom: p.items.length ? 8 : 0 }}>
                      <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 2 }}>
                        <ChannelBadge id="coupang" />
                        <strong style={{ fontSize: 14, color: "#1f2e25" }}>{p.sellerProductName}</strong>
                        <span className="fd-caption" style={{ marginLeft: 6 }}>#{p.sellerProductId} · {p.statusName}</span>
                      </div>
                    </div>
                    {p.items.length > 0 ? (
                      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        {p.items.map(it => {
                          const pVal = priceDrafts[it.vendorItemId] ?? String(it.salePrice);
                          const qVal = qtyDrafts[it.vendorItemId] ?? String(it.quantity);
                          const busy = updatingItemId === it.vendorItemId;
                          return (
                            <div key={it.vendorItemId} style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", padding: "8px 10px", borderRadius: 8, background: "#f8faf7" }}>
                              <div style={{ flex: "1 1 200px", fontSize: 13 }}>
                                <span style={{ fontWeight: 600 }}>{it.itemName || `옵션 ${it.vendorItemId}`}</span>
                                <span className={`fd-status ${it.onSale ? "approved" : ""}`} style={{ marginLeft: 8 }}>
                                  {it.onSale ? "판매중" : "품절/중지"}
                                </span>
                              </div>
                              <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                                <input
                                  type="number"
                                  value={pVal}
                                  onChange={e => setPriceDrafts(prev => ({ ...prev, [it.vendorItemId]: e.target.value }))}
                                  style={{ width: 90, height: 30, padding: "0 6px", borderRadius: 6, border: "1px solid #d5ddd3" }}
                                />
                                <button
                                  type="button"
                                  className="fd-button outline small"
                                  disabled={busy}
                                  onClick={() => void handleUpdateVendorItem(it.vendorItemId, "price", Number(pVal), "가격")}
                                >
                                  가격
                                </button>
                              </div>
                              <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                                <input
                                  type="number"
                                  value={qVal}
                                  onChange={e => setQtyDrafts(prev => ({ ...prev, [it.vendorItemId]: e.target.value }))}
                                  style={{ width: 70, height: 30, padding: "0 6px", borderRadius: 6, border: "1px solid #d5ddd3" }}
                                />
                                <button
                                  type="button"
                                  className="fd-button outline small"
                                  disabled={busy}
                                  onClick={() => void handleUpdateVendorItem(it.vendorItemId, "quantity", Number(qVal), "재고")}
                                >
                                  재고
                                </button>
                              </div>
                              <button
                                type="button"
                                className="fd-button outline small"
                                disabled={busy}
                                onClick={() => void handleUpdateVendorItem(it.vendorItemId, it.onSale ? "stop" : "resume")}
                              >
                                {it.onSale ? "품절 처리" : "판매 재개"}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="fd-caption">상세 옵션 정보는 상위 12개 상품까지 기본 로드됩니다.</div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ margin: 0, color: "#4a574f", fontSize: 14 }}>
                {productsFetchedAt ? "조회된 등록 상품이 없습니다." : "상단 [조회] 버튼을 눌러 상품·재고를 불러오세요."}
              </p>
            )}
          </div>
        </>
      )}

      {/* Product mapping quick modal */}
      {mappingTarget && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(18, 28, 22, 0.45)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
            padding: 16,
          }}
        >
          <div style={{ background: "#fff", borderRadius: 12, padding: 20, width: "100%", maxWidth: 460 }}>
            <h3 style={{ margin: "0 0 8px", fontSize: 16 }}>산지훅 공급상품 연결</h3>
            <p className="fd-caption" style={{ margin: "0 0 14px" }}>
              쿠팡 상품: <b>{mappingTarget.excelName}</b>
              {mappingTarget.excelOption ? ` / ${mappingTarget.excelOption}` : ""}
            </p>
            <label className="fd-order-field" style={{ marginBottom: 10 }}>
              <span>공급상품 선택</span>
              <select
                value={pickProductId}
                onChange={e => {
                  const id = e.target.value;
                  setPickProductId(id);
                  const p = products.find(pr => pr.id === id);
                  setPickOptionId(p?.options[0]?.id || "");
                }}
              >
                {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </label>
            <label className="fd-order-field" style={{ marginBottom: 16 }}>
              <span>옵션 선택</span>
              <select value={pickOptionId} onChange={e => setPickOptionId(e.target.value)}>
                {(pickProduct?.options || []).map(o => <option key={o.id} value={o.id}>{optionName(o)} ({won(o.price)})</option>)}
              </select>
            </label>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button type="button" className="fd-button outline small" onClick={() => setMappingTarget(null)}>취소</button>
              <button type="button" className="fd-button small" disabled={savingMapping || !pickOptionId} onClick={saveMapping}>
                {savingMapping ? "저장 중..." : "연결 저장"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
