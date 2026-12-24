"use client";
import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Check, Download, Plus, Search, Trash2 } from "lucide-react";
import { ServiceHeader } from "@/components/service-header";
import { ServiceFooter } from "@/components/service-footer";
import { OrderSidebarShell } from "@/components/order-sidebar";
import { orderLabels, won, type Member, type OrderStatus, type SupplyOrder } from "@/lib/commerce";
import { deleteProductMappings, readProductMappings, type ProductMappingEntry } from "@/lib/order-excel";
import "@/app/commerce.css";

type ChannelOrderRow = {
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
  items: { vendorItemId: number; sellerProductName: string; vendorItemName: string; shippingCount: number; orderPrice: number; salesPrice: number }[];
  totalAmount: number;
  shippingPrice: number;
  invoiceNumber: string;
  deliveryCompanyName: string;
};

type OrderTab = "history" | "matching" | "channels";
type DatePreset = "today" | "yesterday" | "7d" | "31d" | "this_month" | "last_month" | "custom";
const CHANNELS = ["전체", "쿠팡", "11번가", "스마트스토어", "토스쇼핑"] as const;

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

export function OrderManagementPage() {
  const [member, setMember] = useState<Member | null | undefined>(undefined);
  const [orders, setOrders] = useState<SupplyOrder[]>([]);
  const [tab, setTab] = useState<OrderTab>("history");
  const [statusFilter, setStatusFilter] = useState<"all" | OrderStatus>("all");
  const [datePreset, setDatePreset] = useState<DatePreset>("31d");
  const [startDate, setStartDate] = useState(() => presetDates("31d").start);
  const [endDate, setEndDate] = useState(() => presetDates("31d").end);
  const [searchQuery, setSearchQuery] = useState("");
  const [pageSize, setPageSize] = useState(100);
  const [selectedOrderIds, setSelectedOrderIds] = useState<Set<string>>(new Set());

  const [mappings, setMappings] = useState<ProductMappingEntry[]>([]);
  const [channelIntegrations, setChannelIntegrations] = useState<{ channel: string; enabled: boolean; configured: boolean }[]>([]);
  const [mappingQuery, setMappingQuery] = useState("");
  const [selectedMappingIds, setSelectedMappingIds] = useState<Set<string>>(new Set());
  const [showMatchingGuide, setShowMatchingGuide] = useState(false);

  const [channelType, setChannelType] = useState<"order" | "claim">("order");
  const [channel, setChannel] = useState<(typeof CHANNELS)[number]>("쿠팡");
  const [channelQuery, setChannelQuery] = useState("");
  const [channelStatus, setChannelStatus] = useState("all");
  const [channelOrderStatus, setChannelOrderStatus] = useState("all");
  const [claimKind, setClaimKind] = useState<"all" | "return" | "exchange">("all");
  const [claimProgress, setClaimProgress] = useState<"all" | "in_progress" | "done">("in_progress");
  const [channelPreset, setChannelPreset] = useState<DatePreset>("31d");
  const [channelStart, setChannelStart] = useState(() => presetDates("31d").start);
  const [channelEnd, setChannelEnd] = useState(() => presetDates("31d").end);
  const [showChannelGuide, setShowChannelGuide] = useState(false);
  const [coupangOrders, setCoupangOrders] = useState<ChannelOrderRow[]>([]);
  const [coupangLoading, setCoupangLoading] = useState(false);
  const [coupangError, setCoupangError] = useState("");
  const [coupangFetchedAt, setCoupangFetchedAt] = useState("");
  const [toast, setToast] = useState("");

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("tab");
    if (q === "matching" || q === "channels" || q === "history") setTab(q);
    setMappings(readProductMappings());
    void fetch("/api/commerce", { cache: "no-store" })
      .then(r => r.json())
      .then(d => {
        setMember(d.member || null);
        setOrders(Array.isArray(d.orders) ? d.orders : []);
        if (Array.isArray(d.productMappings) && d.productMappings.length) {
          setMappings(d.productMappings);
        }
        if (Array.isArray(d.channelIntegrations)) {
          setChannelIntegrations(d.channelIntegrations);
        }
      })
      .catch(() => setMember(null));
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  function applyPreset(preset: Exclude<DatePreset, "custom">) {
    const range = presetDates(preset);
    setDatePreset(preset);
    setStartDate(range.start);
    setEndDate(range.end);
  }

  async function fetchCoupangChannelOrders() {
    setCoupangLoading(true);
    setCoupangError("");
    try {
      const params = new URLSearchParams({ start: channelStart, end: channelEnd });
      const r = await fetch(`/api/channels/coupang/orders?${params.toString()}`, { cache: "no-store" });
      const d = await r.json();
      if (!r.ok) {
        const msg = d.error || "쿠팡 주문을 조회하지 못했습니다.";
        setCoupangError(msg);
        setToast(msg);
        return;
      }
      const list = Array.isArray(d.orders) ? d.orders : [];
      setCoupangOrders(list);
      setCoupangFetchedAt(d.fetchedAt || new Date().toISOString());
      setToast(`쿠팡 주문 ${list.length}건을 불러왔습니다.`);
    } catch {
      const msg = "쿠팡 주문 조회 중 네트워크 오류가 발생했습니다.";
      setCoupangError(msg);
      setToast(msg);
    } finally {
      setCoupangLoading(false);
    }
  }

  const filteredCoupangOrders = useMemo(() => {
    const q = channelQuery.trim().toLowerCase();
    if (!q) return coupangOrders;
    return coupangOrders.filter(o => {
      const itemText = o.items.map(i => `${i.sellerProductName} ${i.vendorItemName}`).join(" ");
      return [o.orderId, o.shipmentBoxId, o.buyerName, o.receiverName, o.invoiceNumber, itemText]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [coupangOrders, channelQuery]);

  function downloadCoupangCsv() {
    if (!filteredCoupangOrders.length) {
      setToast("다운로드할 쿠팡 주문이 없습니다. 먼저 [조회]를 눌러주세요.");
      return;
    }
    const esc = (v: string | number) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const header = ["주문일시", "주문번호", "배송번호", "상태", "상품명", "옵션", "수량", "결제금액", "구매자", "수취인", "연락처", "배송지", "배송메모", "택배사", "송장번호"];
    const rows = filteredCoupangOrders.flatMap(o =>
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
    a.download = `sanjihook-coupang-orders-${channelStart}-${channelEnd}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function resetHistoryFilters() {
    setStatusFilter("all");
    applyPreset("31d");
    setSearchQuery("");
  }

  function applyChannelPreset(preset: Exclude<DatePreset, "custom">) {
    const range = presetDates(preset);
    setChannelPreset(preset);
    setChannelStart(range.start);
    setChannelEnd(range.end);
  }

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter(o => {
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      const orderDay = o.createdAt.slice(0, 10);
      if (startDate && orderDay < startDate) return false;
      if (endDate && orderDay > endDate) return false;
      if (q && !`${o.id} ${o.productName} ${o.optionLabel} ${o.recipient} ${o.phone} ${o.tracking || ""}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [orders, statusFilter, startDate, endDate, searchQuery]);

  const shownOrders = filteredOrders.slice(0, pageSize);

  const filteredMappings = useMemo(() => {
    const q = mappingQuery.trim().toLowerCase();
    return mappings.filter(m => !q || `${m.excelName} ${m.excelOption} ${m.productName} ${m.optionLabel}`.toLowerCase().includes(q));
  }, [mappings, mappingQuery]);

  async function exportOrdersExcel() {
    if (!filteredOrders.length) { setToast("내려받을 주문이 없습니다."); return; }
    const { default: ExcelJS } = await import("exceljs");
    const book = new ExcelJS.Workbook();
    const sheet = book.addWorksheet("주문내역");
    sheet.columns = [
      { header: "주문번호", key: "id", width: 22 },
      { header: "주문일", key: "createdAt", width: 20 },
      { header: "상태", key: "status", width: 14 },
      { header: "대표 품목", key: "productName", width: 26 },
      { header: "옵션", key: "optionLabel", width: 20 },
      { header: "수량", key: "quantity", width: 10 },
      { header: "수령인", key: "recipient", width: 14 },
      { header: "금액", key: "amount", width: 14 },
      { header: "택배사/송장번호", key: "tracking", width: 24 },
    ];
    for (const o of filteredOrders) {
      sheet.addRow({
        id: o.id.slice(0, 8),
        createdAt: o.createdAt.slice(0, 10),
        status: orderLabels[o.status],
        productName: o.productName,
        optionLabel: o.optionLabel,
        quantity: o.quantity,
        recipient: o.recipient,
        amount: o.amount,
        tracking: o.tracking ? `${o.carrier || ""} ${o.tracking}`.trim() : "-",
      });
    }
    const buf = await book.xlsx.writeBuffer();
    const blob = new Blob([new Uint8Array(buf)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `산지훅-주문내역-${dateStr(new Date())}.xlsx`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  async function exportMappingsExcel() {
    if (!filteredMappings.length) { setToast("내려받을 매칭 내역이 없습니다."); return; }
    const { default: ExcelJS } = await import("exceljs");
    const book = new ExcelJS.Workbook();
    const sheet = book.addWorksheet("매칭내역");
    sheet.columns = [
      { header: "엑셀 품목명", key: "excelName", width: 28 },
      { header: "엑셀 옵션", key: "excelOption", width: 20 },
      { header: "매칭 상품", key: "productName", width: 28 },
      { header: "매칭 옵션", key: "optionLabel", width: 22 },
      { header: "수정일", key: "updatedAt", width: 18 },
    ];
    for (const m of filteredMappings) {
      sheet.addRow({
        excelName: m.excelName,
        excelOption: m.excelOption || "-",
        productName: m.productName,
        optionLabel: m.optionLabel,
        updatedAt: m.updatedAt.slice(0, 10),
      });
    }
    const buf = await book.xlsx.writeBuffer();
    const blob = new Blob([new Uint8Array(buf)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `산지훅-매칭내역-${dateStr(new Date())}.xlsx`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  const activeRoute = `/orders?tab=${tab}`;

  return (
    <div className="fd-app">
      <ServiceHeader active={activeRoute} member={member} />
      <OrderSidebarShell activeId={tab} member={member} onSelectTab={setTab}>

        {tab === "history" && (
          <div>
            <div className="fd-between" style={{ marginBottom: 18 }}>
              <h1 className="fd-page-title">주문 내역</h1>
              <div style={{ display: "flex", gap: 10 }}>
                <button type="button" className="fd-button outline small" onClick={() => void exportOrdersExcel()}><Download size={14} /> 엑셀 다운로드</button>
                <a className="fd-button small" href="/orders/input"><Plus size={15} /> 주문 입력</a>
              </div>
            </div>

            <section className="fd-order-filter-card">
              <div className="fd-order-filter-grid">
                <label className="fd-order-field">
                  <span>상태</span>
                  <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as "all" | OrderStatus)}>
                    <option value="all">전체 상태</option>
                    {(Object.keys(orderLabels) as OrderStatus[]).map(s => (
                      <option key={s} value={s}>{orderLabels[s]}</option>
                    ))}
                  </select>
                </label>
                <label className="fd-order-field">
                  <span>주문일 (시작)</span>
                  <input type="date" value={startDate} onChange={e => { setDatePreset("custom"); setStartDate(e.target.value); }} />
                </label>
                <label className="fd-order-field">
                  <span>주문일 (종료)</span>
                  <input type="date" value={endDate} onChange={e => { setDatePreset("custom"); setEndDate(e.target.value); }} />
                </label>
                <label className="fd-order-field">
                  <span>검색</span>
                  <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="주문번호·주문자·수령인·상품명" />
                </label>
              </div>
              <div className="fd-between" style={{ marginTop: 14, flexWrap: "wrap", gap: 10 }}>
                <div className="fd-date-pills">
                  {([["today", "오늘"], ["yesterday", "어제"], ["7d", "최근 7일"], ["31d", "최근 31일"], ["this_month", "이번 달"], ["last_month", "지난달"]] as const).map(([k, label]) => (
                    <button key={k} type="button" className={datePreset === k ? "active" : ""} onClick={() => applyPreset(k)}>{label}</button>
                  ))}
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button type="button" className="fd-button outline small" onClick={resetHistoryFilters}>초기화</button>
                  <button type="button" className="fd-button small" onClick={() => setToast(`총 ${filteredOrders.length}건이 조회되었습니다.`)}>검색</button>
                </div>
              </div>
            </section>

            <div className="fd-between" style={{ margin: "18px 0 10px" }}>
              <span style={{ fontSize: 13, color: "#4a574f" }}>총 <strong>{filteredOrders.length}</strong>건</span>
              <select className="fd-page-size-select" value={pageSize} onChange={e => setPageSize(Number(e.target.value))} aria-label="페이지당 표시 개수">
                <option value={20}>20개씩 보기</option>
                <option value={50}>50개씩 보기</option>
                <option value={100}>100개씩 보기</option>
              </select>
            </div>

            <div className="fd-panel" style={{ padding: 0, overflow: "hidden" }}>
              <div className="fd-table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th style={{ width: 36 }}><input type="checkbox" checked={shownOrders.length > 0 && selectedOrderIds.size === shownOrders.length} onChange={e => setSelectedOrderIds(e.target.checked ? new Set(shownOrders.map(o => o.id)) : new Set())} aria-label="전체 선택" /></th>
                      <th>주문번호</th>
                      <th>주문일</th>
                      <th>상태</th>
                      <th>대표 품목</th>
                      <th>수량</th>
                      <th>수령인</th>
                      <th>금액</th>
                      <th>택배사/송장번호</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shownOrders.length ? shownOrders.map(o => (
                      <tr key={o.id}>
                        <td><input type="checkbox" checked={selectedOrderIds.has(o.id)} onChange={e => { const next = new Set(selectedOrderIds); if (e.target.checked) next.add(o.id); else next.delete(o.id); setSelectedOrderIds(next); }} aria-label={`${o.productName} 선택`} /></td>
                        <td><code>{o.id.slice(0, 8)}</code></td>
                        <td>{o.createdAt.slice(0, 10)}</td>
                        <td><span className={`fd-status ${o.status}`}>{orderLabels[o.status]}</span></td>
                        <td>{o.productName}<small style={{ display: "block", color: "#738077" }}>{o.optionLabel}</small></td>
                        <td>{o.quantity}개</td>
                        <td>{o.recipient}<small style={{ display: "block", color: "#738077" }}>{o.phone}</small></td>
                        <td><strong>{won(o.amount)}</strong></td>
                        <td>{o.tracking ? `${o.carrier || ""} ${o.tracking}`.trim() : "-"}</td>
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan={9} style={{ textAlign: "center", padding: "48px 16px", color: "#738077" }}>
                          조회된 주문이 없습니다.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {tab === "matching" && (
          <div>
            <div className="fd-order-guide-banner">
              <span>상품과 옵션을 정확하게 매칭하는 방법</span>
              <button type="button" className="fd-text-link" onClick={() => setShowMatchingGuide(!showMatchingGuide)}>가이드 보기 <ArrowUpRight size={14} /></button>
            </div>
            {showMatchingGuide && (
              <div className="fd-info-card" style={{ marginBottom: 16 }}>
                <p>주문입력(`/orders/input`)에서 엑셀을 올리고 산지훅 상품·옵션을 연결해 등록하면 해당 매칭이 자동 저장됩니다. 다음부터 같은 품목명의 엑셀을 올리면 자동으로 매칭됩니다.</p>
              </div>
            )}
            <h1 className="fd-page-title">매칭 내역</h1>
            <p className="fd-lead" style={{ marginBottom: 18 }}>엑셀 주문 시 자동으로 매칭되는 품목명 목록입니다. 수정하거나 삭제할 수 있습니다.</p>

            <div className="fd-between" style={{ marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
              <div style={{ display: "flex", gap: 8, flex: 1, maxWidth: 420 }}>
                <label className="fd-search" style={{ flex: 1 }}>
                  <Search size={16} />
                  <input value={mappingQuery} onChange={e => setMappingQuery(e.target.value)} placeholder="엑셀 품목명 검색" />
                </label>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                {selectedMappingIds.size > 0 && (
                  <button type="button" className="fd-button outline small" onClick={() => {
                    const ids = Array.from(selectedMappingIds);
                    setMappings(prev => prev.filter(m => !selectedMappingIds.has(m.id)));
                    deleteProductMappings(ids);
                    void fetch("/api/commerce", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "deleteProductMappings", ids }) });
                    setSelectedMappingIds(new Set());
                    setToast("선택한 매칭을 삭제했습니다.");
                  }}>
                    <Trash2 size={14} /> 선택 삭제
                  </button>
                )}
                <button type="button" className="fd-button outline small" onClick={() => void exportMappingsExcel()}><Download size={14} /> 엑셀 받기</button>
              </div>
            </div>

            <div className="fd-panel" style={{ padding: 0, overflow: "hidden" }}>
              <div className="fd-table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th style={{ width: 36 }}><input type="checkbox" checked={filteredMappings.length > 0 && selectedMappingIds.size === filteredMappings.length} onChange={e => setSelectedMappingIds(e.target.checked ? new Set(filteredMappings.map(m => m.id)) : new Set())} aria-label="전체 선택" /></th>
                      <th style={{ width: 50 }}>#</th>
                      <th>엑셀 품목명</th>
                      <th>매칭 상품</th>
                      <th>수정일</th>
                      <th>액션</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMappings.length ? filteredMappings.map((m, idx) => (
                      <tr key={m.id}>
                        <td><input type="checkbox" checked={selectedMappingIds.has(m.id)} onChange={e => { const next = new Set(selectedMappingIds); if (e.target.checked) next.add(m.id); else next.delete(m.id); setSelectedMappingIds(next); }} aria-label={`${m.excelName} 선택`} /></td>
                        <td>{idx + 1}</td>
                        <td><strong>{m.excelName}</strong>{m.excelOption && <small style={{ display: "block", color: "#738077" }}>{m.excelOption}</small>}</td>
                        <td>{m.productName}<small style={{ display: "block", color: "#738077" }}>{m.optionLabel}</small></td>
                        <td>{m.updatedAt.slice(0, 10)}</td>
                        <td>
                          <button type="button" className="fd-icon" aria-label="매칭 삭제" onClick={() => {
                            setMappings(prev => prev.filter(item => item.id !== m.id));
                            deleteProductMappings([m.id]);
                            void fetch("/api/commerce", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "deleteProductMappings", ids: [m.id] }) });
                            setToast("매칭을 삭제했습니다.");
                          }}>
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan={6} style={{ textAlign: "center", padding: "48px 16px", color: "#738077" }}>
                          저장된 매칭이 없습니다. 주문입력에서 엑셀을 등록하면 자동으로 저장됩니다.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {tab === "channels" && (
          <div>
            <div className="fd-order-guide-banner">
              <span>주문 수집·매칭·발주가 막혔나요?</span>
              <button type="button" className="fd-text-link" onClick={() => setShowChannelGuide(!showChannelGuide)}>가이드 보기 <ArrowUpRight size={14} /></button>
            </div>
            {showChannelGuide && (
              <div className="fd-info-card" style={{ marginBottom: 16 }}>
                <p>오픈마켓(쿠팡·스마트스토어·11번가·토스쇼핑) API 키를 마이페이지 &gt; 연동 관리에 등록하면 주문을 자동 수집해 매칭·발주할 수 있습니다.</p>
              </div>
            )}

            <div className="fd-between" style={{ marginBottom: 14, flexWrap: "wrap", gap: 12 }}>
              <h1 className="fd-page-title">채널 주문</h1>
              {channelType === "order" && (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button type="button" className="fd-button small" disabled>발주등록</button>
                  <button type="button" className="fd-button outline small" disabled>송장 전송</button>
                  <button type="button" className="fd-button outline small" disabled>목록에서 제외</button>
                  <button type="button" className="fd-button outline small" onClick={downloadCoupangCsv}><Download size={14} /> 엑셀 다운로드</button>
                </div>
              )}
            </div>

            <div className="fd-filter-tabs" style={{ marginBottom: 14 }}>
              <button className={channelType === "order" ? "active" : ""} onClick={() => setChannelType("order")}>주문</button>
              <button className={channelType === "claim" ? "active" : ""} onClick={() => setChannelType("claim")}>반품·교환</button>
            </div>

            <div className="fd-filter-tabs" style={{ marginBottom: 14 }}>
              {CHANNELS.map(c => (
                <button key={c} className={channel === c ? "active" : ""} onClick={() => setChannel(c)}>{c}</button>
              ))}
            </div>

            {channelType === "order" ? (
              <>
                <p className="fd-caption" style={{ marginBottom: 14 }}>
                  {channel === "전체" ? "연동된 판매 채널" : channel}에서 수집된 주문 목록입니다. 연동 등록은 <a href="/mypage?tab=integrations">마이페이지 &gt; 연동 관리</a>에서 할 수 있습니다. 발주는 매핑이 완료된 주문만 가능합니다.
                </p>

                <section className="fd-order-filter-card">
                  <div className="fd-order-filter-grid">
                    <label className="fd-order-field">
                      <span>검색</span>
                      <input value={channelQuery} onChange={e => setChannelQuery(e.target.value)} placeholder="주문번호·발주번호·상품·구매자·수취인" />
                    </label>
                    <label className="fd-order-field">
                      <span>처리상태</span>
                      <select value={channelStatus} onChange={e => setChannelStatus(e.target.value)}>
                        <option value="all">전체</option>
                        <option value="unmatched">미매칭</option>
                        <option value="ready">발주 가능</option>
                        <option value="ordered">발주 완료</option>
                      </select>
                    </label>
                    <label className="fd-order-field">
                      <span>산지훅 주문상태</span>
                      <select value={channelOrderStatus} onChange={e => setChannelOrderStatus(e.target.value)}>
                        <option value="all">전체</option>
                        {(Object.keys(orderLabels) as OrderStatus[]).map(s => (
                          <option key={s} value={s}>{orderLabels[s]}</option>
                        ))}
                      </select>
                    </label>
                    <div className="fd-order-field">
                      <span>수집일</span>
                      <div className="fd-date-pills">
                        {([["today", "오늘"], ["yesterday", "어제"], ["7d", "최근 7일"], ["31d", "최근 31일"], ["this_month", "이번 달"], ["last_month", "지난달"]] as const).map(([k, label]) => (
                          <button key={k} type="button" className={channelPreset === k ? "active" : ""} onClick={() => applyChannelPreset(k)}>{label}</button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="fd-between" style={{ marginTop: 12, gap: 10, flexWrap: "wrap" }}>
                    <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                      <label className="fd-order-field" style={{ width: 170 }}>
                        <span>수집일 (시작)</span>
                        <input type="date" value={channelStart} onChange={e => { setChannelPreset("custom"); setChannelStart(e.target.value); }} />
                      </label>
                      <label className="fd-order-field" style={{ width: 170 }}>
                        <span>수집일 (끝)</span>
                        <input type="date" value={channelEnd} onChange={e => { setChannelPreset("custom"); setChannelEnd(e.target.value); }} />
                      </label>
                    </div>
                    <button
                      type="button"
                      className="fd-button small"
                      disabled={coupangLoading}
                      onClick={() => {
                        const coupangConfigured = channelIntegrations.some(c => c.channel === "coupang" && c.configured && c.enabled);
                        if ((channel === "쿠팡" || channel === "전체") && coupangConfigured) {
                          void fetchCoupangChannelOrders();
                        } else if (channel === "쿠팡") {
                          setToast("쿠팡 API 키를 마이페이지 > 연동 관리에서 먼저 등록해주세요.");
                        } else {
                          setToast(`${channel} 주문 수집은 준비 중입니다. 현재 쿠팡 API 연동 조회를 지원합니다.`);
                        }
                      }}
                    >
                      {coupangLoading ? "조회 중..." : "조회"}
                    </button>
                  </div>
                </section>

                <div className="fd-panel" style={{ marginTop: 18, padding: (channel === "쿠팡" || channel === "전체") && (coupangOrders.length > 0 || coupangError) ? "18px 20px" : "56px 20px", textAlign: (channel === "쿠팡" || channel === "전체") && (coupangOrders.length > 0 || coupangError) ? "left" : "center" }}>
                  {(() => {
                    const channelMap: Record<string, string> = { 쿠팡: "coupang", 스마트스토어: "smartstore", "11번가": "11st", 토스쇼핑: "toss" };
                    const isCoupangView = channel === "쿠팡" || channel === "전체";
                    const coupangConfigured = channelIntegrations.some(c => c.channel === "coupang" && c.configured && c.enabled);
                    const activeCount = channel === "전체" ? channelIntegrations.filter(c => c.configured && c.enabled).length : channelIntegrations.filter(c => c.channel === channelMap[channel] && c.configured && c.enabled).length;
                    if (isCoupangView && coupangError) {
                      return (
                        <div style={{ padding: "12px 14px", borderRadius: 8, background: "#fff5f3", border: "1px solid #f0c9c0", color: "#8c3020", fontSize: 14, lineHeight: 1.55 }}>
                          <strong style={{ display: "block", marginBottom: 4 }}>쿠팡 주문 조회 실패</strong>
                          <span>{coupangError}</span>
                          <div style={{ marginTop: 10 }}>
                            <a className="fd-text-link" href="/mypage?tab=integrations">마이페이지 &gt; 연동 관리 확인하기</a>
                          </div>
                        </div>
                      );
                    }
                    if (isCoupangView && coupangOrders.length > 0) {
                      return (
                        <>
                          <div className="fd-between" style={{ marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
                            <strong style={{ fontSize: 14, color: "#203f30" }}>
                              쿠팡 수집 주문 {filteredCoupangOrders.length}건
                              {filteredCoupangOrders.length !== coupangOrders.length ? ` (전체 ${coupangOrders.length}건)` : ""}
                            </strong>
                            {coupangFetchedAt && (
                              <span className="fd-caption">최근 조회: {new Date(coupangFetchedAt).toLocaleString("ko-KR")}</span>
                            )}
                          </div>
                          <div style={{ overflowX: "auto" }}>
                            <table className="fd-order-table" style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                              <thead>
                                <tr style={{ borderBottom: "1px solid #dfe5dd", textAlign: "left", color: "#4a574f" }}>
                                  <th style={{ padding: "10px 8px", whiteSpace: "nowrap" }}>주문일시</th>
                                  <th style={{ padding: "10px 8px", whiteSpace: "nowrap" }}>주문번호</th>
                                  <th style={{ padding: "10px 8px", whiteSpace: "nowrap" }}>상태</th>
                                  <th style={{ padding: "10px 8px" }}>상품 / 옵션</th>
                                  <th style={{ padding: "10px 8px", whiteSpace: "nowrap" }}>수량</th>
                                  <th style={{ padding: "10px 8px", whiteSpace: "nowrap" }}>결제금액</th>
                                  <th style={{ padding: "10px 8px", whiteSpace: "nowrap" }}>수취인</th>
                                  <th style={{ padding: "10px 8px" }}>배송지 / 송장</th>
                                </tr>
                              </thead>
                              <tbody>
                                {filteredCoupangOrders.map(o => (
                                  <tr key={o.shipmentBoxId || o.orderId} style={{ borderBottom: "1px solid #edf1eb", verticalAlign: "top" }}>
                                    <td style={{ padding: "10px 8px", whiteSpace: "nowrap", color: "#556159" }}>{o.orderedAt.replace("T", " ").slice(0, 16)}</td>
                                    <td style={{ padding: "10px 8px", whiteSpace: "nowrap" }}>
                                      <div style={{ fontWeight: 600 }}>{o.orderId}</div>
                                      {o.shipmentBoxId && <div className="fd-caption">배송 {o.shipmentBoxId}</div>}
                                    </td>
                                    <td style={{ padding: "10px 8px", whiteSpace: "nowrap" }}>
                                      <span className="fd-status approved">{o.statusLabel}</span>
                                    </td>
                                    <td style={{ padding: "10px 8px", minWidth: 200 }}>
                                      {o.items.map((item, idx) => (
                                        <div key={`${item.vendorItemId}-${idx}`} style={{ marginBottom: idx < o.items.length - 1 ? 4 : 0 }}>
                                          <div style={{ fontWeight: 600, color: "#1f2e25" }}>{item.sellerProductName || "상품명 없음"}</div>
                                          {item.vendorItemName && <div className="fd-caption">{item.vendorItemName}</div>}
                                        </div>
                                      ))}
                                    </td>
                                    <td style={{ padding: "10px 8px", whiteSpace: "nowrap" }}>
                                      {o.items.reduce((sum, i) => sum + i.shippingCount, 0)}
                                    </td>
                                    <td style={{ padding: "10px 8px", whiteSpace: "nowrap", fontWeight: 600 }}>{won(o.totalAmount)}</td>
                                    <td style={{ padding: "10px 8px", whiteSpace: "nowrap" }}>
                                      <div>{o.receiverName}</div>
                                      {o.receiverPhone && <div className="fd-caption">{o.receiverPhone}</div>}
                                    </td>
                                    <td style={{ padding: "10px 8px", minWidth: 180 }}>
                                      <div>{o.receiverAddress}</div>
                                      {o.invoiceNumber && (
                                        <div className="fd-caption">{o.deliveryCompanyName} {o.invoiceNumber}</div>
                                      )}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </>
                      );
                    }
                    if (activeCount > 0) {
                      return (
                        <>
                          <p style={{ margin: "0 0 8px", color: "#203f30", fontSize: 15, fontWeight: 700 }}>
                            {channel === "전체" ? `연동된 판매 채널 ${activeCount}곳` : `${channel} API 연동이 등록되어 있습니다.`}
                          </p>
                          <p className="fd-caption" style={{ margin: "0 0 12px" }}>
                            {isCoupangView && coupangConfigured
                              ? (coupangFetchedAt ? "해당 기간에 수집된 쿠팡 주문이 없습니다." : "상단 [조회] 버튼을 눌러 쿠팡 Wing 주문을 실시간으로 불러오세요.")
                              : "수집된 신규 주문이 아직 없습니다. 연동 설정은 마이페이지 > 연동 관리에서 수정할 수 있습니다."}
                          </p>
                          <a className="fd-text-link" href="/mypage?tab=integrations" style={{ justifyContent: "center" }}>마이페이지 &gt; 연동 관리 확인하기</a>
                        </>
                      );
                    }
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
                  })()}
                </div>
              </>
            ) : (
              <>
                <div className="fd-caption" style={{ marginBottom: 14, lineHeight: 1.65 }}>
                  <div>판매채널에 들어온 반품·교환을 모아 보여 드립니다. 승인과 거부는 판매채널 화면에서 해 주세요. 산지훅에서 처리할 일이 있으면 문제 접수에서 요청할 수 있습니다.</div>
                  <div>지금 반품·교환을 읽어 오는 판매채널 연동이 없습니다. 연동이 끊겼다면 <a href="/mypage?tab=integrations">마이페이지 &gt; 연동 관리</a>에서 확인해 주세요.</div>
                </div>

                <section className="fd-order-filter-card">
                  <div className="fd-order-filter-grid">
                    <label className="fd-order-field">
                      <span>검색</span>
                      <input value={channelQuery} onChange={e => setChannelQuery(e.target.value)} placeholder="채널 주문번호·산지훅 주문번호·상품" />
                    </label>
                    <label className="fd-order-field">
                      <span>구분</span>
                      <select value={claimKind} onChange={e => setClaimKind(e.target.value as "all" | "return" | "exchange")}>
                        <option value="all">전체</option>
                        <option value="return">반품</option>
                        <option value="exchange">교환</option>
                      </select>
                    </label>
                    <label className="fd-order-field">
                      <span>진행</span>
                      <select value={claimProgress} onChange={e => setClaimProgress(e.target.value as "all" | "in_progress" | "done")}>
                        <option value="in_progress">진행 중</option>
                        <option value="done">완료</option>
                        <option value="all">전체</option>
                      </select>
                    </label>
                    <div className="fd-order-field">
                      <span>요청일</span>
                      <div className="fd-date-pills">
                        {([["today", "오늘"], ["7d", "최근 7일"], ["31d", "최근 31일"]] as const).map(([k, label]) => (
                          <button key={k} type="button" className={channelPreset === k ? "active" : ""} onClick={() => applyChannelPreset(k)}>{label}</button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="fd-between" style={{ marginTop: 12, gap: 10, flexWrap: "wrap" }}>
                    <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                      <label className="fd-order-field" style={{ width: 170 }}>
                        <span>요청일 (시작)</span>
                        <input type="date" value={channelStart} onChange={e => { setChannelPreset("custom"); setChannelStart(e.target.value); }} />
                      </label>
                      <label className="fd-order-field" style={{ width: 170 }}>
                        <span>요청일 (끝)</span>
                        <input type="date" value={channelEnd} onChange={e => { setChannelPreset("custom"); setChannelEnd(e.target.value); }} />
                      </label>
                    </div>
                    <button type="button" className="fd-button small outline" onClick={() => setToast("진행 중인 반품·교환을 조회했습니다.")}>조회</button>
                  </div>
                </section>

                <div className="fd-panel" style={{ marginTop: 18, padding: "56px 20px", textAlign: "center" }}>
                  <p style={{ margin: 0, color: "#4a574f", fontSize: 14 }}>
                    진행 중인 반품·교환이 없습니다.
                  </p>
                </div>
              </>
            )}
          </div>
        )}
      </OrderSidebarShell>
      {toast && <div className="fd-toast" role="status"><Check size={17} />{toast}</div>}
      <ServiceFooter />
    </div>
  );
}
