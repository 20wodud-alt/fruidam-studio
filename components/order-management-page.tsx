"use client";
import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Check, Download, Plus, Search, Trash2 } from "lucide-react";
import { ServiceHeader } from "@/components/service-header";
import { ServiceFooter } from "@/components/service-footer";
import { OrderSidebarShell } from "@/components/order-sidebar";
import { orderLabels, won, type Member, type OrderStatus, type SupplyOrder, type SupplyProduct } from "@/lib/commerce";
import { ChannelOrdersPanel } from "@/components/channel-orders-panel";
import { deleteProductMappings, readProductMappings, type ProductMappingEntry } from "@/lib/order-excel";
import "@/app/commerce.css";

type OrderTab = "history" | "matching" | "channels";
type DatePreset = "today" | "yesterday" | "7d" | "31d" | "this_month" | "last_month" | "custom";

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
  const [products, setProducts] = useState<SupplyProduct[]>([]);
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
        setProducts(Array.isArray(d.products) ? d.products : []);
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

  function resetHistoryFilters() {
    setStatusFilter("all");
    applyPreset("31d");
    setSearchQuery("");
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
          <ChannelOrdersPanel
            isLoggedIn={Boolean(member)}
            depositBalance={member?.depositBalance || 0}
            channelIntegrations={channelIntegrations}
            products={products}
            mappings={mappings}
            orders={orders}
            onMappingsUpdated={setMappings}
            onOrdersUpdated={setOrders}
            onToast={setToast}
          />
        )}
      </OrderSidebarShell>
      {toast && <div className="fd-toast" role="status"><Check size={17} />{toast}</div>}
      <ServiceFooter />
    </div>
  );
}
