"use client";
import { Fragment, useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Download, FileText, Info, Printer } from "lucide-react";
import { orderLabels, won, type Member, type OrderStatus, type SupplyOrder } from "@/lib/commerce";

type StatementMode = "daily" | "order";

const COMPLETED_STATUSES: ReadonlySet<OrderStatus> = new Set([
  "paid",
  "preparing",
  "shipping",
  "delivered",
  "cancel_requested",
]);

// 공급자 사업자 정보 (추후 수정 가능)
const SUPPLIER_BUSINESS_INFO = {
  name: "스마트미샵",
  businessNumber: "320-26-01752",
  representative: "김재영",
  address: "경기도 김포시 유현로 200, 120동 1101호(풍무동, 풍무 푸르지오)",
  businessType: "도매 및 소매업 / 전자상거래 소매업",
};

function formatDateInput(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function defaultRange() {
  const end = new Date();
  const start = new Date(end);
  start.setDate(end.getDate() - 6);
  return { from: formatDateInput(start), to: formatDateInput(end) };
}

type DailyGroup = {
  date: string;
  orders: SupplyOrder[];
  totalAmount: number;
  totalQuantity: number;
  summaryTitle: string;
};

export function MypageStatements({
  member,
  orders,
  onToast,
}: {
  member: Member;
  orders: SupplyOrder[];
  onToast: (msg: string) => void;
}) {
  const initial = useMemo(() => defaultRange(), []);
  const [mode, setMode] = useState<StatementMode>("daily");
  const [draftFrom, setDraftFrom] = useState(initial.from);
  const [draftTo, setDraftTo] = useState(initial.to);
  const [appliedFrom, setAppliedFrom] = useState(initial.from);
  const [appliedTo, setAppliedTo] = useState(initial.to);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [expandedDates, setExpandedDates] = useState<Record<string, boolean>>({});
  const [showInfo, setShowInfo] = useState(false);
  const [previewOrders, setPreviewOrders] = useState<SupplyOrder[] | null>(null);
  const [exportingExcel, setExportingExcel] = useState(false);

  const filteredOrders = useMemo(() => {
    return orders
      .filter(o => {
        if (!COMPLETED_STATUSES.has(o.status)) return false;
        const day = o.createdAt.slice(0, 10);
        if (appliedFrom && day < appliedFrom) return false;
        if (appliedTo && day > appliedTo) return false;
        return true;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [orders, appliedFrom, appliedTo]);

  const dailyGroups = useMemo<DailyGroup[]>(() => {
    const map = new Map<string, SupplyOrder[]>();
    for (const o of filteredOrders) {
      const day = o.createdAt.slice(0, 10);
      const list = map.get(day);
      if (list) list.push(o);
      else map.set(day, [o]);
    }
    return Array.from(map.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([date, list]) => ({
        date,
        orders: list,
        totalAmount: list.reduce((sum, item) => sum + item.amount, 0),
        totalQuantity: list.reduce((sum, item) => sum + item.quantity, 0),
        summaryTitle:
          list.length > 1
            ? `${list[0].productName} 외 ${list.length - 1}건`
            : list[0].productName,
      }));
  }, [filteredOrders]);

  const visibleRowKeys = useMemo(() => {
    return mode === "daily"
      ? dailyGroups.map(g => g.date)
      : filteredOrders.map(o => o.id);
  }, [mode, dailyGroups, filteredOrders]);

  const allSelected =
    visibleRowKeys.length > 0 && visibleRowKeys.every(key => selectedIds.includes(key));

  function handleSearch() {
    if (draftFrom && draftTo && draftFrom > draftTo) {
      onToast("시작일이 종료일보다 늦을 수 없습니다.");
      return;
    }
    setAppliedFrom(draftFrom);
    setAppliedTo(draftTo);
    setSelectedIds([]);
  }

  function handleModeChange(next: StatementMode) {
    setMode(next);
    setSelectedIds([]);
  }

  function toggleSelectAll(checked: boolean) {
    setSelectedIds(checked ? visibleRowKeys : []);
  }

  function toggleRow(key: string) {
    setSelectedIds(prev =>
      prev.includes(key) ? prev.filter(item => item !== key) : [...prev, key]
    );
  }

  function toggleExpandDate(date: string) {
    setExpandedDates(prev => ({ ...prev, [date]: !prev[date] }));
  }

  function resolveSelectedOrders(): SupplyOrder[] {
    if (mode === "daily") {
      const dateSet = new Set(selectedIds);
      return filteredOrders.filter(o => dateSet.has(o.createdAt.slice(0, 10)));
    }
    const idSet = new Set(selectedIds);
    return filteredOrders.filter(o => idSet.has(o.id));
  }

  async function downloadPeriodExcel() {
    if (!filteredOrders.length || exportingExcel) return;
    setExportingExcel(true);
    try {
      const { default: ExcelJS } = await import("exceljs");
      const book = new ExcelJS.Workbook();
      const sheet = book.addWorksheet("거래명세서_기간합산");

      sheet.columns = [
        { header: "거래일자", key: "date", width: 14 },
        { header: "주문번호", key: "orderNo", width: 14 },
        { header: "상품명", key: "productName", width: 28 },
        { header: "옵션", key: "optionLabel", width: 20 },
        { header: "수량", key: "quantity", width: 10 },
        { header: "단가(원)", key: "unitPrice", width: 14 },
        { header: "과세구분", key: "taxType", width: 10 },
        { header: "합계금액(원)", key: "amount", width: 16 },
        { header: "수령인", key: "recipient", width: 14 },
        { header: "주문상태", key: "status", width: 12 },
      ];

      sheet.getRow(1).font = { bold: true };
      for (const o of filteredOrders) {
        sheet.addRow({
          date: o.createdAt.slice(0, 10),
          orderNo: o.id.slice(0, 8),
          productName: o.productName,
          optionLabel: o.optionLabel || "-",
          quantity: o.quantity,
          unitPrice: o.unitPrice,
          taxType: "비과세",
          amount: o.amount,
          recipient: o.recipient,
          status: orderLabels[o.status],
        });
      }

      const totalAmount = filteredOrders.reduce((s, o) => s + o.amount, 0);
      const totalQty = filteredOrders.reduce((s, o) => s + o.quantity, 0);
      const summaryRow = sheet.addRow({
        date: "기간 합계",
        orderNo: `${filteredOrders.length}건`,
        productName: "",
        optionLabel: "",
        quantity: totalQty,
        unitPrice: "",
        taxType: "비과세",
        amount: totalAmount,
        recipient: "",
        status: "",
      });
      summaryRow.font = { bold: true };

      const buffer = await book.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `산지훅_거래명세서_${appliedFrom || "전체"}_${appliedTo || "전체"}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
      onToast("기간 합산 엑셀 파일을 다운로드했습니다.");
    } catch {
      onToast("엑셀 파일을 생성하지 못했습니다.");
    } finally {
      setExportingExcel(false);
    }
  }

  function openSelectedPdfPreview() {
    const target = resolveSelectedOrders();
    if (!target.length) {
      onToast("PDF로 받을 거래 내역을 먼저 선택해주세요.");
      return;
    }
    setPreviewOrders(target);
  }

  const biz = member.supplierApplication;
  const buyerName = biz?.brandName || (member.name === "열매담" ? "산지훅 회원" : member.name);
  const previewTotal = previewOrders ? previewOrders.reduce((s, o) => s + o.amount, 0) : 0;

  return (
    <div className="fd-mypage-stack">
      <section className="fd-mypage-card fd-profile-card">
        <div className="fd-stmt-head">
          <div className="fd-stmt-title-wrap">
            <h3>거래명세서</h3>
            <button
              type="button"
              className="fd-stmt-info-btn"
              aria-label="거래명세서 기준 안내"
              onClick={() => setShowInfo(prev => !prev)}
            >
              <Info size={15} />
            </button>
          </div>
          {filteredOrders.length > 0 && (
            <span className="fd-stmt-count">
              조회 결과 <strong>{filteredOrders.length}건</strong> · 합계{" "}
              <strong>{won(filteredOrders.reduce((s, o) => s + o.amount, 0))}</strong>
            </span>
          )}
        </div>

        {showInfo && (
          <div className="fd-stmt-notice">
            결제 완료 이후 단계(결제 완료 · 출고 준비 · 배송 중 · 배송 완료 · 취소 요청)의 상품 발주
            거래가 비과세 품목 기준으로 집계됩니다. 결제 대기 및 취소 완료 건은 제외됩니다.
          </div>
        )}

        <div className="fd-stmt-controls">
          <div className="fd-stmt-filter-row">
            <div className="fd-stmt-segment" role="tablist" aria-label="조회 단위">
              <button
                type="button"
                role="tab"
                aria-selected={mode === "daily"}
                className={mode === "daily" ? "active" : ""}
                onClick={() => handleModeChange("daily")}
              >
                일자별
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "order"}
                className={mode === "order" ? "active" : ""}
                onClick={() => handleModeChange("order")}
              >
                발주별
              </button>
            </div>

            <div className="fd-stmt-date-group">
              <span>기간</span>
              <input
                type="date"
                value={draftFrom}
                onChange={e => setDraftFrom(e.target.value)}
                aria-label="조회 시작일"
              />
              <span className="tilde">~</span>
              <input
                type="date"
                value={draftTo}
                onChange={e => setDraftTo(e.target.value)}
                aria-label="조회 종료일"
              />
              <button type="button" className="fd-button small outline" onClick={handleSearch}>
                조회
              </button>
            </div>
          </div>

          <div className="fd-stmt-actions">
            <button
              type="button"
              className="fd-button small outline"
              disabled={!filteredOrders.length || exportingExcel}
              onClick={() => void downloadPeriodExcel()}
            >
              <Download size={14} /> {exportingExcel ? "생성 중..." : "기간 합산 엑셀"}
            </button>
            <button
              type="button"
              className="fd-button small"
              disabled={!selectedIds.length}
              onClick={openSelectedPdfPreview}
            >
              <FileText size={14} /> 선택 PDF 받기
              {selectedIds.length > 0 ? ` (${selectedIds.length})` : ""}
            </button>
          </div>
        </div>

        {filteredOrders.length === 0 ? (
          <div className="fd-stmt-empty">
            <p>이 기간에 결제 완료된 거래가 없습니다.</p>
          </div>
        ) : mode === "daily" ? (
          <div className="fd-stmt-table-wrap">
            <table className="fd-stmt-table">
              <thead>
                <tr>
                  <th style={{ width: 42 }}>
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={e => toggleSelectAll(e.target.checked)}
                      aria-label="전체 선택"
                    />
                  </th>
                  <th>거래일자</th>
                  <th>품목 요약</th>
                  <th style={{ textAlign: "right" }}>건수 / 수량</th>
                  <th style={{ textAlign: "right" }}>합계금액</th>
                  <th style={{ width: 64 }}>상세</th>
                </tr>
              </thead>
              <tbody>
                {dailyGroups.map(group => {
                  const checked = selectedIds.includes(group.date);
                  const expanded = !!expandedDates[group.date];
                  return (
                    <Fragment key={group.date}>
                      <tr className={checked ? "selected" : ""}>
                        <td>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleRow(group.date)}
                            aria-label={`${group.date} 선택`}
                          />
                        </td>
                        <td className="mono">{group.date}</td>
                        <td>{group.summaryTitle}</td>
                        <td style={{ textAlign: "right" }}>
                          {group.orders.length}건 · {group.totalQuantity}개
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <strong>{won(group.totalAmount)}</strong>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="fd-stmt-expand-btn"
                            onClick={() => toggleExpandDate(group.date)}
                            aria-expanded={expanded}
                            aria-label={`${group.date} 상세 펼치기`}
                          >
                            {expanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                          </button>
                        </td>
                      </tr>
                      {expanded &&
                        group.orders.map(o => (
                          <tr key={`${group.date}-${o.id}`} className="fd-stmt-subrow">
                            <td />
                            <td className="mono muted">{o.id.slice(0, 8)}</td>
                            <td>
                              {o.productName}
                              {o.optionLabel ? ` (${o.optionLabel})` : ""}
                            </td>
                            <td style={{ textAlign: "right" }}>{o.quantity}개</td>
                            <td style={{ textAlign: "right" }}>{won(o.amount)}</td>
                            <td>
                              <span className={`fd-status ${o.status}`}>{orderLabels[o.status]}</span>
                            </td>
                          </tr>
                        ))}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="fd-stmt-table-wrap">
            <table className="fd-stmt-table">
              <thead>
                <tr>
                  <th style={{ width: 42 }}>
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={e => toggleSelectAll(e.target.checked)}
                      aria-label="전체 선택"
                    />
                  </th>
                  <th>주문일자</th>
                  <th>주문번호</th>
                  <th>상품 / 옵션</th>
                  <th style={{ textAlign: "right" }}>수량</th>
                  <th style={{ textAlign: "right" }}>금액</th>
                  <th>상태</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map(o => {
                  const checked = selectedIds.includes(o.id);
                  return (
                    <tr key={o.id} className={checked ? "selected" : ""}>
                      <td>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleRow(o.id)}
                          aria-label={`${o.id.slice(0, 8)} 선택`}
                        />
                      </td>
                      <td className="mono">{o.createdAt.slice(0, 10)}</td>
                      <td className="mono muted">{o.id.slice(0, 8)}</td>
                      <td>
                        <div>{o.productName}</div>
                        <small className="fd-stmt-subtext">
                          {o.optionLabel || "-"} · 수령인 {o.recipient}
                        </small>
                      </td>
                      <td style={{ textAlign: "right" }}>{o.quantity}개</td>
                      <td style={{ textAlign: "right" }}>
                        <strong>{won(o.amount)}</strong>
                      </td>
                      <td>
                        <span className={`fd-status ${o.status}`}>{orderLabels[o.status]}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {previewOrders && (
        <div
          className="fd-dialog-backdrop fd-stmt-print-backdrop"
          onClick={e => {
            if (e.target === e.currentTarget) setPreviewOrders(null);
          }}
        >
          <section className="fd-dialog fd-stmt-preview-dialog" role="dialog" aria-modal="true">
            <div className="fd-dialog-head fd-stmt-no-print">
              <h2>거래명세서 미리보기</h2>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <button
                  type="button"
                  className="fd-button small"
                  onClick={() => window.print()}
                >
                  <Printer size={14} /> PDF 저장 / 인쇄
                </button>
                <button type="button" className="fd-icon" onClick={() => setPreviewOrders(null)}>
                  ×
                </button>
              </div>
            </div>

            <div className="fd-stmt-print-sheet">
              <div className="fd-stmt-doc-header">
                <div>
                  <span className="fd-eyebrow">SANJIHOOK STATEMENT</span>
                  <h1>거 래 명 세 서</h1>
                </div>
                <div className="fd-stmt-doc-meta">
                  <div>발행일: {formatDateInput(new Date())}</div>
                  <div>
                    조회기간: {appliedFrom || "전체"} ~ {appliedTo || "전체"}
                  </div>
                </div>
              </div>

              <div className="fd-stmt-parties">
                <div className="fd-stmt-party-box">
                  <h4>공급자</h4>
                  <dl>
                    <div><dt>상호</dt><dd>{SUPPLIER_BUSINESS_INFO.name}</dd></div>
                    <div><dt>사업자번호</dt><dd>{SUPPLIER_BUSINESS_INFO.businessNumber}</dd></div>
                    <div><dt>대표자</dt><dd>{SUPPLIER_BUSINESS_INFO.representative}</dd></div>
                    <div><dt>업태/종목</dt><dd>{SUPPLIER_BUSINESS_INFO.businessType}</dd></div>
                    <div><dt>주소</dt><dd>{SUPPLIER_BUSINESS_INFO.address}</dd></div>
                  </dl>
                </div>
                <div className="fd-stmt-party-box">
                  <h4>공급받는자</h4>
                  <dl>
                    <div><dt>상호/성명</dt><dd>{buyerName}</dd></div>
                    <div><dt>사업자번호</dt><dd>{biz?.businessNumber || "-"}</dd></div>
                    <div><dt>대표자</dt><dd>{biz?.representative || "-"}</dd></div>
                    <div><dt>주소</dt><dd>{biz?.address || "-"}</dd></div>
                  </dl>
                </div>
              </div>

              <div className="fd-stmt-doc-total">
                <span>총 합계금액 (비과세 · 부가세 0원)</span>
                <strong>{won(previewTotal)}</strong>
              </div>

              <table className="fd-stmt-doc-table">
                <thead>
                  <tr>
                    <th>일자</th>
                    <th>주문번호</th>
                    <th>품목 / 규격</th>
                    <th style={{ textAlign: "right" }}>수량</th>
                    <th style={{ textAlign: "right" }}>단가</th>
                    <th style={{ textAlign: "right" }}>금액</th>
                  </tr>
                </thead>
                <tbody>
                  {previewOrders.map(o => (
                    <tr key={o.id}>
                      <td>{o.createdAt.slice(0, 10)}</td>
                      <td>{o.id.slice(0, 8)}</td>
                      <td>
                        {o.productName}
                        {o.optionLabel ? ` (${o.optionLabel})` : ""}
                      </td>
                      <td style={{ textAlign: "right" }}>{o.quantity}</td>
                      <td style={{ textAlign: "right" }}>{won(o.unitPrice)}</td>
                      <td style={{ textAlign: "right" }}>{won(o.amount)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={3}>합계 ({previewOrders.length}건)</td>
                    <td style={{ textAlign: "right" }}>
                      {previewOrders.reduce((s, o) => s + o.quantity, 0)}
                    </td>
                    <td />
                    <td style={{ textAlign: "right" }}>{won(previewTotal)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
