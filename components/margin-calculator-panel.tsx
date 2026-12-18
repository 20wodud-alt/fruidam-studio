"use client";

import { useEffect, useState } from "react";
import { Plus, RotateCcw, Settings2, Trash2 } from "lucide-react";

type MarginRow = { id: string; name: string; cost: number; price: number; qty: number };
type MarginSheet = {
  id: string;
  name: string;
  feeRate: number;
  rows: MarginRow[];
  reviewUnitCost: number;
  reviewCount: number;
  reviewProductPrice: number;
};

const STORAGE_KEY = "sanjirok-margin-sheets-v1";

function newRow(name = "", cost = 0, price = 0, qty = 0): MarginRow {
  return { id: Math.random().toString(36).slice(2, 9), name, cost, price, qty };
}

function defaultSheet(): MarginSheet {
  return {
    id: "sheet-1",
    name: "사과",
    feeRate: 11.66,
    rows: [
      newRow("사과 10kg(대과)", 0, 0, 0),
      newRow("사과 10kg(중과)", 0, 0, 0),
      newRow("사과 3kg", 0, 0, 0),
      newRow("사과 5kg", 0, 0, 0),
    ],
    reviewUnitCost: 0,
    reviewCount: 0,
    reviewProductPrice: 0,
  };
}

const fmt = (n: number) => Math.round(n).toLocaleString("ko-KR");
const parseAmount = (raw: string) => {
  const digits = raw.replace(/[^\d]/g, "");
  return digits ? Number(digits) : 0;
};

export function MarginCalculatorPanel() {
  const [sheets, setSheets] = useState<MarginSheet[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length) return parsed;
        }
      } catch {}
    }
    return [defaultSheet()];
  });
  const [activeId, setActiveId] = useState(() => sheets[0]?.id || "sheet-1");
  const [fruitInput, setFruitInput] = useState("");
  const [editingFee, setEditingFee] = useState(false);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(sheets)); } catch {}
  }, [sheets]);

  const sheet = sheets.find(s => s.id === activeId) || sheets[0];
  function updateSheet(patch: Partial<MarginSheet>) {
    setSheets(prev => prev.map(s => (s.id === sheet.id ? { ...s, ...patch } : s)));
  }

  function createFruitSheet() {
    const name = fruitInput.trim();
    if (!name) return;
    const created: MarginSheet = {
      id: `sheet-${Date.now()}`,
      name,
      feeRate: sheet.feeRate || 11.66,
      rows: [
        newRow(`${name} 10kg(대과)`),
        newRow(`${name} 10kg(중과)`),
        newRow(`${name} 3kg`),
        newRow(`${name} 5kg`),
      ],
      reviewUnitCost: 0,
      reviewCount: 0,
      reviewProductPrice: 0,
    };
    setSheets(prev => [...prev, created]);
    setActiveId(created.id);
    setFruitInput("");
  }

  const rate = (sheet.feeRate || 0) / 100;
  const rowStats = sheet.rows.map(r => {
    const fee = r.price * rate;
    const unitProfit = r.price > 0 ? r.price - r.cost - fee : 0;
    const marginPct = r.price > 0 ? (unitProfit / r.price) * 100 : 0;
    const totalRowProfit = unitProfit * (r.qty || 0);
    return { fee, unitProfit, marginPct, totalRowProfit, totalRowSales: r.price * (r.qty || 0), totalRowFee: fee * (r.qty || 0) };
  });

  const totalQty = sheet.rows.reduce((s, r) => s + (r.qty || 0), 0);
  const grossMargin = rowStats.reduce((s, r) => s + r.totalRowProfit, 0);
  const totalFees = rowStats.reduce((s, r) => s + r.totalRowFee, 0);
  const reviewBaseCost = (sheet.reviewUnitCost || 0) * (sheet.reviewCount || 0);
  const reviewFeeCost = (sheet.reviewProductPrice || 0) * rate * (sheet.reviewCount || 0);
  const totalReviewCost = reviewBaseCost + reviewFeeCost;
  const netProfit = grossMargin - totalReviewCost;

  return (
    <section style={{ display: "grid", gap: 18 }}>
      <div>
        <span className="eyebrow">NET PROFIT CALCULATOR</span>
        <h1 style={{ margin: "4px 0 8px", fontSize: 30 }}>순수익 마진계산기<span>.</span></h1>
      </div>

      <div style={{ background: "#fff", border: "1px solid #e4e7e2", borderRadius: 14, padding: "14px 18px", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", fontSize: 13 }}>
        <span style={{ background: "#2f6b47", color: "#fff", fontWeight: 700, padding: "5px 12px", borderRadius: 8 }}>실제 순이익</span>
        <strong>=</strong>
        <span style={{ background: "#f7f8f6", padding: "5px 12px", borderRadius: 8 }}>(판매가 - 원가 - 수수료 판매가×{sheet.feeRate}%) × 실제 판매 개수</span>
        <strong>-</strong>
        <span style={{ background: "#f7f8f6", padding: "5px 12px", borderRadius: 8 }}>체험단 비용 (리뷰비+택배값 + 체험단 수수료)</span>
      </div>

      <div style={{ background: "#fff", border: "1px solid #e4e7e2", borderRadius: 16, padding: 20, display: "grid", gap: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <strong style={{ fontSize: 15 }}>여러 상품 한번에 계산</strong>
            <input placeholder="과일 이름 (예: 복숭아)" value={fruitInput} onChange={e => setFruitInput(e.target.value)} onKeyDown={e => { if (e.key === "Enter") createFruitSheet(); }} style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid #d6dcd4", fontSize: 13 }} />
            <button type="button" className="dark-button" onClick={createFruitSheet} style={{ padding: "8px 14px", borderRadius: 8, fontSize: 13 }}>생성</button>
          </div>
          <small style={{ color: "#666" }}>수수료율 기본 11.66% = 쿠팡 수수료 10.6% + 부가세</small>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          {sheets.map(s => (
            <div key={s.id} style={{ display: "inline-flex", alignItems: "center", borderRadius: 999, background: s.id === sheet.id ? "#20251f" : "#f2f4f0", color: s.id === sheet.id ? "#fff" : "#333", padding: "5px 12px", fontSize: 13, gap: 6 }}>
              <button type="button" onClick={() => setActiveId(s.id)} style={{ background: "none", border: 0, color: "inherit", fontWeight: 700, cursor: "pointer", padding: 0 }}>{s.name} ({s.rows.length})</button>
              {sheets.length > 1 && <button type="button" aria-label={`${s.name} 시트 삭제`} onClick={() => { const next = sheets.filter(x => x.id !== s.id); setSheets(next); if (activeId === s.id) setActiveId(next[0].id); }} style={{ background: "none", border: 0, color: "inherit", cursor: "pointer", opacity: 0.75, padding: 0 }}>×</button>}
            </div>
          ))}
          <button type="button" onClick={() => { const id = `sheet-${Date.now()}`; setSheets(prev => [...prev, { ...defaultSheet(), id, name: `상품 ${prev.length + 1}` }]); setActiveId(id); }} style={{ border: "1px dashed #c8cfc6", background: "#fff", borderRadius: 999, padding: "5px 12px", fontSize: 13, cursor: "pointer" }}>+ 시트 추가</button>
          <button type="button" onClick={() => setEditingFee(!editingFee)} style={{ border: "1px solid #dce2da", background: "#fff", borderRadius: 8, padding: "5px 10px", fontSize: 12, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 4 }}>
            <Settings2 size={13} />수수료율 {sheet.feeRate}%
          </button>
          {editingFee && (
            <input type="number" step="0.01" value={sheet.feeRate} onChange={e => updateSheet({ feeRate: Number(e.target.value) || 0 })} style={{ width: 80, padding: "4px 8px", borderRadius: 6, border: "1px solid #cbd2c9", fontSize: 13 }} />
          )}
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "#f7f8f6", borderBottom: "1px solid #e4e7e2", textAlign: "right" }}>
                <th style={{ textAlign: "left", padding: "10px 12px" }}>상품명</th>
                <th style={{ padding: "10px 12px", color: "#b13a26" }}>원가</th>
                <th style={{ padding: "10px 12px", color: "#b13a26" }}>판매가</th>
                <th style={{ padding: "10px 12px" }}>수수료 ({sheet.feeRate}%)</th>
                <th style={{ padding: "10px 12px" }}>개당 순이익</th>
                <th style={{ padding: "10px 12px" }}>마진율</th>
                <th style={{ padding: "10px 12px", color: "#b13a26" }}>판매 개수</th>
                <th style={{ padding: "10px 12px" }}>순이익</th>
                <th style={{ padding: "10px 8px" }} />
              </tr>
            </thead>
            <tbody>
              {sheet.rows.map((r, i) => {
                const st = rowStats[i];
                return (
                  <tr key={r.id} style={{ borderBottom: "1px solid #eef0ec" }}>
                    <td style={{ padding: "8px 10px" }}>
                      <input value={r.name} onChange={e => updateSheet({ rows: sheet.rows.map(x => (x.id === r.id ? { ...x, name: e.target.value } : x)) })} style={{ width: "100%", minWidth: 140, padding: "6px 8px", borderRadius: 6, border: "1px solid #e2e6e0" }} />
                    </td>
                    <td style={{ padding: "8px 10px", textAlign: "right" }}>
                      <input type="text" inputMode="numeric" value={r.cost ? fmt(r.cost) : ""} placeholder="금액" onChange={e => updateSheet({ rows: sheet.rows.map(x => (x.id === r.id ? { ...x, cost: parseAmount(e.target.value) } : x)) })} style={{ width: 98, textAlign: "right", padding: "6px 8px", borderRadius: 6, border: "1px solid #e2e6e0", color: "#b13a26" }} />
                    </td>
                    <td style={{ padding: "8px 10px", textAlign: "right" }}>
                      <input type="text" inputMode="numeric" value={r.price ? fmt(r.price) : ""} placeholder="금액" onChange={e => updateSheet({ rows: sheet.rows.map(x => (x.id === r.id ? { ...x, price: parseAmount(e.target.value) } : x)) })} style={{ width: 98, textAlign: "right", padding: "6px 8px", borderRadius: 6, border: "1px solid #e2e6e0", color: "#b13a26" }} />
                    </td>
                    <td style={{ padding: "8px 12px", textAlign: "right" }}>{r.price > 0 ? `${fmt(st.fee)}원` : "-"}</td>
                    <td style={{ padding: "8px 12px", textAlign: "right", fontWeight: 700, color: st.unitProfit < 0 ? "#b13a26" : "#2f6b47" }}>{r.price > 0 ? `${fmt(st.unitProfit)}원` : "-"}</td>
                    <td style={{ padding: "8px 12px", textAlign: "right" }}>{r.price > 0 ? `${st.marginPct.toFixed(1)}%` : "-"}</td>
                    <td style={{ padding: "8px 10px", textAlign: "right" }}>
                      <input type="text" inputMode="numeric" value={r.qty ? fmt(r.qty) : ""} placeholder="0" onChange={e => updateSheet({ rows: sheet.rows.map(x => (x.id === r.id ? { ...x, qty: parseAmount(e.target.value) } : x)) })} style={{ width: 76, textAlign: "right", padding: "6px 8px", borderRadius: 6, border: "1px solid #e2e6e0", color: "#b13a26" }} />
                    </td>
                    <td style={{ padding: "8px 12px", textAlign: "right", fontWeight: 700 }}>{r.qty > 0 && r.price > 0 ? `${fmt(st.totalRowProfit)}원` : "-"}</td>
                    <td style={{ padding: "8px 6px", textAlign: "center" }}>
                      <button type="button" aria-label="행 삭제" onClick={() => updateSheet({ rows: sheet.rows.filter(x => x.id !== r.id) })} style={{ background: "none", border: 0, cursor: "pointer", color: "#888" }}><Trash2 size={14} /></button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" onClick={() => updateSheet({ rows: [...sheet.rows, newRow(`${sheet.name} 새 옵션`)] })} style={{ padding: "6px 12px", borderRadius: 8, border: "1px dashed #c8cfc6", background: "#fff", cursor: "pointer", fontSize: 13, display: "inline-flex", alignItems: "center", gap: 4 }}><Plus size={13} />행 추가</button>
            <button type="button" onClick={() => updateSheet({ rows: sheet.rows.map(r => ({ ...r, cost: 0, price: 0, qty: 0 })) })} style={{ padding: "6px 12px", borderRadius: 8, border: "1px solid #e2e6e0", background: "#fff", cursor: "pointer", fontSize: 13, display: "inline-flex", alignItems: "center", gap: 4 }}><RotateCcw size={13} />표 비우기</button>
          </div>
          <div style={{ fontSize: 14, fontWeight: 700 }}>합계: {fmt(totalQty)}개 · {fmt(grossMargin)}원</div>
        </div>

        <div style={{ background: "#fafbf9", border: "1px solid #e5e9e3", borderRadius: 12, padding: 16, display: "grid", gap: 12 }}>
          <div style={{ display: "flex", gap: 10, alignItems: "baseline" }}>
            <strong style={{ fontSize: 14 }}>체험단 비용</strong>
            <small style={{ color: "#777" }}>안 했으면 비워 두세요</small>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
            <label style={{ display: "grid", gap: 4, fontSize: 12, color: "#555" }}>
              건당 리뷰비+택배값
              <input type="text" inputMode="numeric" placeholder="예: 6,000" value={sheet.reviewUnitCost ? fmt(sheet.reviewUnitCost) : ""} onChange={e => updateSheet({ reviewUnitCost: parseAmount(e.target.value) })} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #dce1da" }} />
            </label>
            <label style={{ display: "grid", gap: 4, fontSize: 12, color: "#555" }}>
              체험단 개수
              <input type="text" inputMode="numeric" placeholder="예: 30" value={sheet.reviewCount ? fmt(sheet.reviewCount) : ""} onChange={e => updateSheet({ reviewCount: parseAmount(e.target.value) })} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #dce1da" }} />
            </label>
            <label style={{ display: "grid", gap: 4, fontSize: 12, color: "#555" }}>
              체험단 물건값 (등록 판매가)
              <input type="text" inputMode="numeric" placeholder="예: 10,000" value={sheet.reviewProductPrice ? fmt(sheet.reviewProductPrice) : ""} onChange={e => updateSheet({ reviewProductPrice: parseAmount(e.target.value) })} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #dce1da" }} />
            </label>
          </div>
          <small style={{ color: "#666" }}>
            리뷰비 합계 {fmt(reviewBaseCost)}원 · 체험단 수수료 {fmt(reviewFeeCost)}원 (물건값 × {sheet.feeRate}% × 개수) · 최종 체험단 비용 {fmt(totalReviewCost)}원
          </small>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, paddingTop: 8, borderTop: "1px solid #eceee9" }}>
          <div style={{ fontSize: 13, color: "#555" }}>
            실제 판매 개수 <strong>{fmt(totalQty)}개</strong> · 수수료+세금 <strong>{fmt(totalFees)}원</strong> · 순이익 <strong>{fmt(grossMargin)}원</strong> · 체험단 비용 <strong>{fmt(totalReviewCost)}원</strong>
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: netProfit < 0 ? "#b13a26" : "#2f6b47" }}>
            실제 순이익 {fmt(netProfit)}원
          </div>
        </div>
      </div>
    </section>
  );
}
