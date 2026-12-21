"use client";

import { useEffect, useState } from "react";
import { KeyRound, LoaderCircle, Search, TrendingUp } from "lucide-react";

type TrendPoint = { period: string; ratio: number };
type TrendResult = { title: string; keywords: string[]; data: TrendPoint[] };
type MarketItem = {
  id?: string;
  name: string;
  variety?: string;
  volumeDirection?: "up" | "down";
  volumeChangePct?: number;
  priceChangePct?: number;
};

const COLORS = ["#2f6b47", "#e06c1f", "#3b75b0", "#a64d79", "#6a5acd"];
const FALLBACK_FRUITS = ["사과", "감홍사과", "부사사과", "귤", "샤인머스캣", "한라봉", "딸기", "배", "대봉감", "복숭아", "토마토", "사과10kg"];

function currentKstMonth() {
  const m = Number(new Intl.DateTimeFormat("en-US", { month: "numeric", timeZone: "Asia/Seoul" }).format(new Date()));
  return Number.isFinite(m) && m >= 1 && m <= 12 ? m : new Date().getMonth() + 1;
}

function seasonalFruitsForMonth(month: number): string[] {
  if (month === 12 || month <= 2) return ["감귤", "딸기", "한라봉", "레드향", "천혜향", "사과", "부사사과", "배", "토마토", "대봉감", "샤인머스캣", "황금향"];
  if (month <= 5) return ["딸기", "참외", "토마토", "방울토마토", "한라봉", "천혜향", "오렌지", "수박", "블루베리", "사과", "멜론", "키위"];
  if (month <= 8) return ["수박", "복숭아", "자두", "포도", "샤인머스캣", "참외", "멜론", "블루베리", "토마토", "망고", "사과", "배"];
  return ["사과", "감홍사과", "부사사과", "샤인머스캣", "배", "단감", "대봉감", "귤", "포도", "무화과", "토마토", "석류"];
}

function buildDynamicKeywords(items: MarketItem[], month: number): string[] {
  const fruitItems = items
    .filter(item => item.id?.startsWith("kamis-400-") || /사과|배|감귤|귤|만감|한라봉|레드향|천혜향|황금향|딸기|포도|샤인머스캣|복숭아|수박|참외|토마토|감|단감|대봉|멜론|자두|키위|블루베리|오렌지/.test(item.name))
    .sort((a, b) => {
      const aScore = (a.volumeDirection === "up" ? 100 : 0) + (a.volumeChangePct || 0);
      const bScore = (b.volumeDirection === "up" ? 100 : 0) + (b.volumeChangePct || 0);
      return bScore - aScore;
    });

  const marketTerms: string[] = [];
  for (const item of fruitItems) {
    const base = item.name.replace(/\([^)]*\)/g, "").trim();
    if (base && !marketTerms.includes(base)) marketTerms.push(base);
    const variety = (item.variety || "").replace(/\([^)]*\)/g, "").trim();
    if (variety && variety !== "일반" && variety !== "전체" && variety.length <= 10) {
      const combined = variety.includes(base) ? variety : `${variety}${base.length <= 2 ? base : ""}`;
      if (!marketTerms.includes(combined)) marketTerms.push(combined);
    }
  }

  const merged = [...marketTerms, ...seasonalFruitsForMonth(month), ...FALLBACK_FRUITS];
  return [...new Set(merged.filter(Boolean))].slice(0, 12);
}

function formatDateOffset(daysAgo: number) {
  return new Date(Date.now() - daysAgo * 86_400_000).toISOString().slice(0, 10);
}

export function KeywordTrendPanel({ isAdmin = false }: { isAdmin?: boolean }) {
  const [input, setInput] = useState("사과, 감홍사과");
  const [range, setRange] = useState<"1y" | "2y" | "3y" | "custom">("1y");
  const [startDate, setStartDate] = useState(() => formatDateOffset(365));
  const [endDate, setEndDate] = useState(() => formatDateOffset(1));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState<TrendResult[]>([]);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [showKeyBox, setShowKeyBox] = useState(false);
  const [clientId, setClientId] = useState(() => (typeof window !== "undefined" ? localStorage.getItem("sanjirok-naver-id") || "" : ""));
  const [clientSecret, setClientSecret] = useState(() => (typeof window !== "undefined" ? localStorage.getItem("sanjirok-naver-secret") || "" : ""));
  const [month] = useState(() => currentKstMonth());
  const [recommendedFruits, setRecommendedFruits] = useState<string[]>(() => seasonalFruitsForMonth(currentKstMonth()));
  const [marketSynced, setMarketSynced] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/market-trends", { cache: "no-store" })
      .then(res => (res.ok ? res.json() : null))
      .then((json: { sourceMode?: string; items?: MarketItem[] } | null) => {
        if (!active || !json?.items?.length) return;
        const dynamicList = buildDynamicKeywords(json.items, month);
        if (dynamicList.length) {
          setRecommendedFruits(dynamicList);
          setMarketSynced(json.sourceMode === "kamis");
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, [month]);

  function selectRange(next: "1y" | "2y" | "3y" | "custom") {
    setRange(next);
    if (next === "1y") { setStartDate(formatDateOffset(365)); setEndDate(formatDateOffset(1)); }
    if (next === "2y") { setStartDate(formatDateOffset(730)); setEndDate(formatDateOffset(1)); }
    if (next === "3y") { setStartDate(formatDateOffset(1095)); setEndDate(formatDateOffset(1)); }
  }

  function addKeywordChip(kw: string) {
    const list = input.split(",").map(s => s.trim()).filter(Boolean);
    if (list.includes(kw)) return;
    if (list.length >= 5) { setError("키워드는 최대 5개까지 비교할 수 있어요."); return; }
    setInput([...list, kw].join(", "));
  }

  async function runSearch(e?: React.FormEvent) {
    e?.preventDefault();
    const keywords = input.split(",").map(s => s.trim()).filter(Boolean).slice(0, 5);
    if (!keywords.length) { setError("검색할 키워드를 입력해주세요."); return; }
    setLoading(true);
    setError("");
    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (clientId.trim() && clientSecret.trim()) {
        headers["x-naver-client-id"] = clientId.trim();
        headers["x-naver-client-secret"] = clientSecret.trim();
      }
      const res = await fetch("/api/naver-datalab", {
        method: "POST",
        headers,
        body: JSON.stringify({ keywords, startDate, endDate, timeUnit: range === "1y" ? "date" : "week" }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.needsKey) {
          if (isAdmin) setShowKeyBox(true);
          else throw new Error("네이버 데이터랩 API가 아직 연결되지 않았습니다. 운영자에게 문의해주세요.");
        }
        throw new Error(data.error || "조회하지 못했어요.");
      }
      setResults(Array.isArray(data.results) ? data.results : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "검색 추이를 불러오지 못했어요.");
    } finally {
      setLoading(false);
    }
  }

  function saveKeys() {
    localStorage.setItem("sanjirok-naver-id", clientId.trim());
    localStorage.setItem("sanjirok-naver-secret", clientSecret.trim());
    setShowKeyBox(false);
    setError("");
  }

  const allDates = Array.from(new Set(results.flatMap(r => r.data.map(d => d.period)))).sort();
  const width = 720, height = 260, padX = 42, padY = 24, plotRight = width - 16, plotWidth = plotRight - padX;
  const xForIdx = (idx: number) => padX + (allDates.length > 1 ? (idx / (allDates.length - 1)) * plotWidth : 0);
  const yForRatio = (ratio: number) => padY + ((100 - ratio) / 100) * (height - padY * 2);

  const isShortSpan = allDates.length > 1 && allDates.length <= 45;
  const formatTick = (period: string) => {
    const parts = period.split("-");
    if (parts.length < 2) return period;
    return isShortSpan && parts[2] ? `${parts[1]}.${parts[2]}` : `${parts[0].slice(2)}.${parts[1]}`;
  };

  const tickIndices = (() => {
    if (allDates.length <= 1) return allDates.length ? [0] : [];
    const count = Math.min(7, allDates.length);
    const set = new Set<number>();
    for (let i = 0; i < count; i++) {
      set.add(Math.round((i / (count - 1)) * (allDates.length - 1)));
    }
    return Array.from(set).sort((a, b) => a - b);
  })();

  const hoveredDate = hoverIdx !== null ? allDates[hoverIdx] : undefined;
  const hoveredX = hoverIdx !== null ? xForIdx(hoverIdx) : 0;

  return (
    <section style={{ display: "grid", gap: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>
        <div>
          <span className="eyebrow">NAVER DATALAB TREND</span>
          <h1 style={{ margin: "4px 0 8px", fontSize: 30 }}>키워드 검색<span>.</span></h1>
          <p style={{ margin: 0, color: "#666", fontSize: 14, lineHeight: 1.6 }}>
            네이버 데이터랩 검색어 트렌드로 키워드의 네이버 검색 추이를 조회합니다. 값은 실제 검색 횟수가 아니라, 조회 기간 중 최다 검색 시점을 100으로 둔 상대 지수입니다.
          </p>
        </div>
        {isAdmin && (
          <button type="button" onClick={() => setShowKeyBox(!showKeyBox)} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "9px 14px", borderRadius: 10, border: "1px solid #cfd8cd", background: "#fff", color: "#203f30", fontWeight: 650, cursor: "pointer", fontSize: 13 }}>
            <KeyRound size={14} />네이버 API 키 설정
          </button>
        )}
      </div>

      {isAdmin && showKeyBox && (
        <div style={{ background: "#f7faf6", border: "1px solid #d7e2d5", borderRadius: 14, padding: 18, display: "grid", gap: 10 }}>
          <strong style={{ fontSize: 14, color: "#18291f" }}>네이버 클라우드 NAVER API HUB 키 (.env.local 또는 브라우저 저장)</strong>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 10 }}>
            <input placeholder="Client ID (X-NCP-APIGW-API-KEY-ID)" value={clientId} onChange={e => setClientId(e.target.value)} style={{ padding: "9px 12px", borderRadius: 8, border: "1px solid #cfd8cd", background: "#fff" }} />
            <input type="password" placeholder="Client Secret (X-NCP-APIGW-API-KEY)" value={clientSecret} onChange={e => setClientSecret(e.target.value)} style={{ padding: "9px 12px", borderRadius: 8, border: "1px solid #cfd8cd", background: "#fff" }} />
            <button type="button" onClick={saveKeys} style={{ padding: "9px 18px", borderRadius: 8, border: 0, background: "#315b42", color: "#fff", fontWeight: 700, cursor: "pointer" }}>저장</button>
          </div>
          <small style={{ color: "#6a7268" }}>2026년 7월 30일 이후 데이터랩(검색어 트렌드) 신규 신청은 네이버 클라우드 플랫폼(ncloud.com → NAVER API HUB)으로 이관되었습니다.</small>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 260px", gap: 18, alignItems: "start" }}>
        <div style={{ display: "grid", gap: 16 }}>
          <form onSubmit={runSearch} style={{ background: "#fff", border: "1px solid #e4e7e2", borderRadius: 16, padding: 20, display: "grid", gap: 14 }}>
            <label style={{ display: "grid", gap: 6, fontSize: 13, fontWeight: 600, color: "#444" }}>
              키워드 (쉼표로 구분, 최대 5개)
              <input value={input} onChange={e => setInput(e.target.value)} placeholder="예: 샤인머스캣, 사과, 한라봉" style={{ padding: "11px 14px", borderRadius: 10, border: "1px solid #d8ddd6", fontSize: 15 }} />
            </label>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {([["1y", "1년"], ["2y", "2년"], ["3y", "3년"], ["custom", "직접 설정"]] as const).map(([id, label]) => (
                  <button key={id} type="button" onClick={() => selectRange(id)} style={{ padding: "7px 14px", borderRadius: 8, border: "1px solid #d7dcd5", background: range === id ? "#2f6b47" : "#fff", color: range === id ? "#fff" : "#444", fontWeight: 600, fontSize: 13, cursor: "pointer" }}>{label}</button>
                ))}
              </div>
              <button type="submit" className="dark-button" disabled={loading} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "10px 20px", borderRadius: 10 }}>
                {loading ? <LoaderCircle size={15} className="spin" /> : <Search size={15} />}검색하기
              </button>
            </div>
            <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", background: "#f7f8f6", padding: "10px 14px", borderRadius: 10 }}>
              <span style={{ fontSize: 12, color: "#666" }}>기간</span>
              <input type="date" value={startDate} onChange={e => { setRange("custom"); setStartDate(e.target.value); }} style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid #d5dad3" }} />
              <span>~</span>
              <input type="date" value={endDate} onChange={e => { setRange("custom"); setEndDate(e.target.value); }} style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid #d5dad3" }} />
              <small style={{ color: "#777", marginLeft: "auto" }}>2016년 1월 1일부터 어제까지 조회 가능</small>
            </div>
          </form>

          {error && <div role="alert" style={{ background: "#fff4f2", border: "1px solid #f2c6be", color: "#a73726", padding: "12px 16px", borderRadius: 12, fontSize: 14 }}>{error}</div>}

          <div style={{ background: "#fff", border: "1px solid #e4e7e2", borderRadius: 16, padding: 22, minHeight: 290 }}>
            {!results.length ? (
              <div style={{ height: 240, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "#888", gap: 8 }}>
                <TrendingUp size={28} />
                <strong style={{ color: "#444" }}>아직 검색한 키워드가 없습니다</strong>
                <small>위에 키워드를 입력하고 &quot;검색하기&quot;를 누르면 네이버 검색 추이 그래프가 나타납니다.</small>
              </div>
            ) : (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                    {results.map((r, i) => {
                      const latest = r.data[r.data.length - 1]?.ratio ?? 0;
                      const avg = r.data.length ? (r.data.reduce((s, d) => s + d.ratio, 0) / r.data.length).toFixed(1) : "0";
                      return (
                        <div key={r.title} style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "#f7f8f6", padding: "6px 12px", borderRadius: 999, fontSize: 13 }}>
                          <span style={{ width: 10, height: 10, borderRadius: "50%", background: COLORS[i % COLORS.length] }} />
                          <strong>{r.title}</strong>
                          <span style={{ color: "#666" }}>평균 {avg} · 최근 {latest.toFixed(1)}</span>
                        </div>
                      );
                    })}
                  </div>
                  {allDates.length > 1 && (
                    <span style={{ fontSize: 12, color: "#5c6a61", background: "#f4f6f0", padding: "5px 10px", borderRadius: 8, fontWeight: 600 }}>
                      {allDates[0]} ~ {allDates[allDates.length - 1]}
                    </span>
                  )}
                </div>
                <div style={{ position: "relative" }}>
                  <svg
                    viewBox={`0 0 ${width} ${height}`}
                    style={{ width: "100%", height: "auto", display: "block", cursor: "crosshair" }}
                    onMouseMove={e => {
                      if (allDates.length < 2) return;
                      const rect = e.currentTarget.getBoundingClientRect();
                      const svgX = ((e.clientX - rect.left) / rect.width) * width;
                      const clamped = Math.max(padX, Math.min(plotRight, svgX));
                      const idx = Math.round(((clamped - padX) / plotWidth) * (allDates.length - 1));
                      setHoverIdx(Math.max(0, Math.min(allDates.length - 1, idx)));
                    }}
                    onMouseLeave={() => setHoverIdx(null)}
                  >
                    {[0, 25, 50, 75, 100].map(tick => {
                      const y = yForRatio(tick);
                      return (
                        <g key={tick}>
                          <line x1={padX} y1={y} x2={plotRight} y2={y} stroke="#eceee9" />
                          <text x={8} y={y + 4} fontSize="11" fill="#888">{tick}</text>
                        </g>
                      );
                    })}
                    {tickIndices.map(idx => {
                      const x = xForIdx(idx);
                      const anchor = idx === 0 ? "start" : idx === allDates.length - 1 ? "end" : "middle";
                      return (
                        <g key={idx}>
                          <line x1={x} y1={padY} x2={x} y2={height - padY} stroke="#eef1ec" strokeDasharray="3 3" />
                          <text x={x} y={height - 4} fontSize="11" fill="#66746b" textAnchor={anchor}>
                            {formatTick(allDates[idx])}
                          </text>
                        </g>
                      );
                    })}
                    {results.map((r, i) => {
                      const map = new Map(r.data.map(d => [d.period, d.ratio]));
                      const pts = allDates.map((d, idx) => `${xForIdx(idx).toFixed(1)},${yForRatio(map.get(d) ?? 0).toFixed(1)}`).join(" ");
                      return <polyline key={r.title} fill="none" stroke={COLORS[i % COLORS.length]} strokeWidth="2.5" points={pts} />;
                    })}
                    {hoveredDate && (
                      <g>
                        <line x1={hoveredX} y1={padY} x2={hoveredX} y2={height - padY} stroke="#7f9a87" strokeWidth="1.2" strokeDasharray="4 3" />
                        {results.map((r, i) => {
                          const val = r.data.find(d => d.period === hoveredDate)?.ratio ?? 0;
                          return <circle key={r.title} cx={hoveredX} cy={yForRatio(val)} r="4.5" fill={COLORS[i % COLORS.length]} stroke="#fff" strokeWidth="1.5" />;
                        })}
                      </g>
                    )}
                  </svg>
                  {hoveredDate && (
                    <div
                      style={{
                        position: "absolute",
                        top: 8,
                        left: `${Math.min(72, Math.max(8, (hoveredX / width) * 100))}%`,
                        transform: "translateX(-50%)",
                        background: "rgba(24, 41, 31, 0.94)",
                        color: "#fff",
                        padding: "8px 11px",
                        borderRadius: 10,
                        fontSize: 12,
                        pointerEvents: "none",
                        boxShadow: "0 8px 20px rgba(0,0,0,0.18)",
                        display: "grid",
                        gap: 4,
                        minWidth: 132,
                        zIndex: 5,
                      }}
                    >
                      <strong style={{ fontSize: 11.5, color: "#d5e4d7" }}>{hoveredDate}</strong>
                      {results.map((r, i) => {
                        const val = r.data.find(d => d.period === hoveredDate)?.ratio ?? 0;
                        return (
                          <div key={r.title} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                              <i style={{ width: 7, height: 7, borderRadius: "50%", background: COLORS[i % COLORS.length], display: "inline-block" }} />
                              {r.title}
                            </span>
                            <strong>{val.toFixed(1)}</strong>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <aside style={{ background: "#fff", border: "1px solid #e4e7e2", borderRadius: 16, padding: 18, display: "grid", gap: 12 }}>
          <strong style={{ fontSize: 15 }}>과일 추천 검색어</strong>
          <small style={{ color: "#777", lineHeight: 1.5 }}>
            {marketSynced ? `KAMIS 시장 동향 · ${month}월 제철 반영` : `${month}월 제철 기준 추천`}
            <br />
            클릭하면 비교 키워드에 추가됩니다.
          </small>
          <div style={{ display: "grid", gap: 6 }}>
            {recommendedFruits.map((kw, idx) => (
              <button key={kw} type="button" onClick={() => addKeywordChip(kw)} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 10px", borderRadius: 8, border: "1px solid #eef1ec", background: "#fafbf9", cursor: "pointer", fontSize: 13, textAlign: "left" }}>
                <span><b style={{ color: "#2f6b47", marginRight: 8 }}>{idx + 1}</b>{kw}</span>
                <span style={{ color: "#888", fontSize: 12 }}>+ 추가</span>
              </button>
            ))}
          </div>
        </aside>
      </div>
    </section>
  );
}
