"use client";
import { useEffect, useMemo, useState } from "react";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Calculator, CalendarDays, Search, TrendingUp } from "lucide-react";
import { ServiceHeader } from "@/components/service-header";
import { ServiceFooter } from "@/components/service-footer";
import { PortalSidebarLayout } from "@/components/portal-sidebar-layout";
import { KeywordTrendPanel } from "@/components/keyword-trend-panel";
import { MarginCalculatorPanel } from "@/components/margin-calculator-panel";
import {
  currentKstMonth,
  deriveSeasonalStatus,
  fallbackMarketTrends,
  seasonalCalendarData,
  yearRoundItems,
  type MarketTrendItem,
} from "@/lib/market-trends";
import type { Member } from "@/lib/commerce";
import "@/app/commerce.css";

type Tab = "calendar" | "market" | "keywords" | "margin";
const MARKETS = ["전체", "가락", "강서", "구리", "대구북부", "부산반여"] as const;
const CALENDAR_CATS = ["전체", "과일", "농산", "수산", "김치류"] as const;

function MiniSparkline({ values, color }: { values: number[]; color: string }) {
  if (!values.length) return null;
  const min = Math.min(...values), max = Math.max(...values), span = Math.max(1, max - min);
  const pts = values.map((v, i) => {
    const x = (i / Math.max(1, values.length - 1)) * 96 + 2;
    const y = 26 - ((v - min) / span) * 20;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");
  return (
    <svg width="100" height="30" viewBox="0 0 100 30" aria-hidden="true">
      <polyline fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" points={pts} />
    </svg>
  );
}

function MiniBars({ values, color }: { values: number[]; color: string }) {
  const max = Math.max(1, ...values);
  return (
    <svg width="100" height="30" viewBox="0 0 100 30" aria-hidden="true">
      {values.map((v, i) => {
        const h = Math.max(4, (v / max) * 24);
        return <rect key={i} x={i * 10 + 1} y={28 - h} width="6" height={h} rx="1.5" fill={color} opacity={i === values.length - 1 ? 1 : 0.45} />;
      })}
    </svg>
  );
}

export function SalesInsights() {
  const [member, setMember] = useState<Member | null | undefined>(undefined);
  const [tab, setTab] = useState<Tab>("calendar");
  const [calCategory, setCalCategory] = useState<(typeof CALENDAR_CATS)[number]>("전체");
  const [calQuery, setCalQuery] = useState("");
  const [market, setMarket] = useState<(typeof MARKETS)[number]>("전체");
  const [marketQuery, setMarketQuery] = useState("");
  const [marketSort, setMarketSort] = useState<"recent" | "volume_up" | "price_down">("recent");
  const [marketItems, setMarketItems] = useState<MarketTrendItem[]>(fallbackMarketTrends);
  const [sourceNote, setSourceNote] = useState("");

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("tab");
    if (q === "market" || q === "keywords" || q === "calendar" || q === "margin") setTab(q);
    void fetch("/api/commerce", { cache: "no-store" })
      .then(r => r.json())
      .then(d => setMember(d.member || null))
      .catch(() => setMember(null));
  }, []);

  useEffect(() => {
    const params = new URLSearchParams({ market, q: marketQuery, sort: marketSort });
    void fetch(`/api/market-trends?${params.toString()}`, { cache: "no-store" })
      .then(r => r.json())
      .then(d => {
        if (Array.isArray(d.items)) setMarketItems(d.items);
        if (d.sourceNote) setSourceNote(d.sourceNote);
      })
      .catch(() => {});
  }, [market, marketQuery, marketSort]);

  const filteredCalendar = useMemo(() => {
    return seasonalCalendarData.filter(item =>
      (calCategory === "전체" || item.category === calCategory) &&
      (!calQuery.trim() || `${item.name} ${item.peakNote}`.includes(calQuery.trim()))
    );
  }, [calCategory, calQuery]);

  const currentMonth = currentKstMonth();
  const classifiedCalendar = useMemo(
    () =>
      filteredCalendar.map(item => {
        const liveStatus = deriveSeasonalStatus(item.months, currentMonth);
        const q = item.searchQuery.trim();
        const liveTrend = marketItems.find(
          m =>
            m.name.includes(q) ||
            q.includes(m.name) ||
            m.variety.includes(q),
        );
        return { item, liveStatus, liveTrend };
      }),
    [filteredCalendar, currentMonth, marketItems],
  );
  const upcomingItems = classifiedCalendar.filter(x => x.liveStatus === "upcoming");
  const activeItems = classifiedCalendar.filter(x => x.liveStatus === "active");
  const endingItems = classifiedCalendar.filter(x => x.liveStatus === "ending");

  const insightNavItems = [
    { id: "calendar", label: "판매 캘린더", icon: <CalendarDays size={16} />, active: tab === "calendar", onClick: () => setTab("calendar") },
    { id: "market", label: "시장 동향", icon: <TrendingUp size={16} />, active: tab === "market", onClick: () => setTab("market") },
    { id: "keywords", label: "키워드 검색", icon: <Search size={16} />, active: tab === "keywords", onClick: () => setTab("keywords") },
    { id: "margin", label: "마진 계산기", icon: <Calculator size={16} />, active: tab === "margin", onClick: () => setTab("margin") },
  ];

  return (
    <div className="fd-app">
      <ServiceHeader active="/insights" member={member} />
      <PortalSidebarLayout
        eyebrow="MARKET INSIGHT"
        title="판매 인사이트"
        items={insightNavItems}
        noteTitle={"제철과 시세를\n데이터로 먼저."}
        noteBody="시즌 일정·도매 시세·검색 트렌드·마진 계산을 한눈에 확인하세요."
      >
        <div className="fd-insights-top">
          <div>
            <span className="fd-eyebrow">MARKET INSIGHT · SANJIHOOK</span>
            <h1 className="fd-page-title">{tab === "calendar" ? "판매 캘린더" : tab === "market" ? "시장 동향" : tab === "keywords" ? "키워드 검색" : "마진 계산기"}</h1>
            <p className="fd-lead">제철 판매 일정, 도매시장 시세·물량, 검색어 트렌드와 마진 계산을 한곳에서 확인하세요.</p>
          </div>
        </div>

        {tab === "calendar" && (
          <div className="fd-insights-body">
            <div className="fd-calendar-toolbar">
              <div className="fd-filter-tabs">
                {CALENDAR_CATS.map(c => (
                  <button key={c} className={calCategory === c ? "active" : ""} onClick={() => setCalCategory(c)}>{c}</button>
                ))}
              </div>
              <label className="fd-search">
                <Search size={16} />
                <input value={calQuery} onChange={e => setCalQuery(e.target.value)} placeholder="품목 검색 (예: 감귤, 사과, 딸기)" />
              </label>
            </div>

            <section className="fd-season-summary">
              <div className="fd-season-col is-upcoming">
                <div className="fd-season-head"><strong>곧 시작</strong><span>{upcomingItems.length}</span></div>
                <small>4주 내 출하 시작 · 미리 상세페이지를 준비하세요</small>
                {upcomingItems.length ? upcomingItems.map(({ item }) => (
                  <div className="fd-season-item" key={item.id}>
                    <div><strong>{item.name}</strong><small>{item.peakNote}</small></div>
                    <a className="fd-button small outline" href={`/catalog?q=${encodeURIComponent(item.searchQuery)}`}>상품 보기</a>
                  </div>
                )) : <p className="fd-caption">4주 내 시작 예정 품목이 없습니다.</p>}
              </div>

              <div className="fd-season-col is-active">
                <div className="fd-season-head"><strong>지금 판매 중</strong><span>{activeItems.length}</span></div>
                <small>제철 판매가 활발한 품목</small>
                {activeItems.length ? activeItems.map(({ item, liveTrend }) => (
                  <div className="fd-season-item" key={item.id}>
                    <div>
                      <strong>{item.name}</strong>
                      <small>
                        {item.peakNote}
                        {liveTrend
                          ? ` · ${liveTrend.priceDirection === "up" ? `오름세 ${liveTrend.priceChangePct}%` : `내림세 ${liveTrend.priceChangePct}%`}`
                          : ""}
                      </small>
                    </div>
                    <a className="fd-button small outline" href={`/catalog?q=${encodeURIComponent(item.searchQuery)}`}>상품 보기</a>
                  </div>
                )) : <p className="fd-caption">해당 조건의 품목이 없습니다.</p>}
              </div>

              <div className="fd-season-col is-ending">
                <div className="fd-season-head"><strong>막바지</strong><span>{endingItems.length}</span></div>
                <small>시즌 마무리 구간 · 재고 및 마감일 확인</small>
                {endingItems.length ? endingItems.map(({ item, liveTrend }) => (
                  <div className="fd-season-item" key={item.id}>
                    <div>
                      <strong>{item.name}</strong>
                      <small>
                        {item.peakNote}
                        {liveTrend
                          ? ` · ${liveTrend.priceDirection === "up" ? `오름세 ${liveTrend.priceChangePct}%` : `내림세 ${liveTrend.priceChangePct}%`}`
                          : ""}
                      </small>
                    </div>
                    <a className="fd-button small outline" href={`/catalog?q=${encodeURIComponent(item.searchQuery)}`}>상품 보기</a>
                  </div>
                )) : <p className="fd-caption">이번 달 마감 예정 품목이 없습니다.</p>}
              </div>
            </section>

            <section className="fd-month-section">
              <div className="fd-between">
                <h2>{new Date().getFullYear()} 월별 판매 캘린더</h2>
                <small>현재 {currentMonth}월 기준 · 강조된 달이 현재 시즌입니다</small>
              </div>
              <div className="fd-month-grid-wrap">
                <div className="fd-month-grid">
                  {Array.from({ length: 12 }, (_, idx) => {
                    const month = idx + 1;
                    const monthItems = filteredCalendar.filter(i => i.months.includes(month));
                    return (
                      <article key={month} className={`fd-month-card ${month === currentMonth ? "is-now" : ""}`}>
                        <div className="fd-month-top">
                          <strong>{month}월</strong>
                          {month === currentMonth && <span>이번 달</span>}
                        </div>
                        {monthItems.length ? (
                          <ul>
                            {monthItems.map(item => (
                              <li key={item.id}>
                                <a href="/catalog">{item.name}</a>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="fd-caption">등록된 시즌 품목 없음</p>
                        )}
                      </article>
                    );
                  })}
                </div>
                <aside className="fd-year-round-card">
                  <h3>연중 판매 품목</h3>
                  <small>1년 내내 꾸준히 판매되는 품목은 따로 모았습니다.</small>
                  <ul>
                    {yearRoundItems.map(name => <li key={name}>· {name}</li>)}
                  </ul>
                  <a className="fd-text-link" href="/catalog">공급상품 전체 보기 <ArrowRight size={14} /></a>
                </aside>
              </div>
            </section>
          </div>
        )}

        {tab === "market" && (
          <div className="fd-insights-body">
            {sourceNote && <p className="fd-info-card">{sourceNote}</p>}
            <div className="fd-calendar-toolbar">
              <div className="fd-filter-tabs">
                {MARKETS.map(m => (
                  <button key={m} className={market === m ? "active" : ""} onClick={() => setMarket(m)}>{m === "전체" ? "전체 시장" : m}</button>
                ))}
              </div>
              <label className="fd-search">
                <Search size={16} />
                <input value={marketQuery} onChange={e => setMarketQuery(e.target.value)} placeholder="품목·품종 검색 (예: 감귤, 사과, 딸기)" />
              </label>
            </div>

            <div className="fd-filter-tabs" style={{ marginBottom: 18 }}>
              <button className={marketSort === "recent" ? "active" : ""} onClick={() => setMarketSort("recent")}>최근 거래</button>
              <button className={marketSort === "volume_up" ? "active" : ""} onClick={() => setMarketSort("volume_up")}>물량 증가</button>
              <button className={marketSort === "price_down" ? "active" : ""} onClick={() => setMarketSort("price_down")}>가격 내림세</button>
            </div>

            <div className="fd-market-cards">
              {marketItems.slice(0, 3).map(item => (
                <article className="fd-market-card" key={item.id}>
                  <div className="fd-between">
                    <small>{item.market} · {item.date}</small>
                    <a href="/catalog" aria-label={`${item.name} 공급상품 보기`}><ArrowUpRight size={16} /></a>
                  </div>
                  <h3>{item.name} <span>{item.variety}</span></h3>
                  <div className="fd-market-metrics">
                    <div>
                      <small>가격 흐름</small>
                      <strong className={item.priceDirection === "up" ? "is-up" : "is-down"}>
                        {item.priceDirection === "up" ? <ArrowUpRight size={15} /> : <ArrowDownRight size={15} />}
                        {item.priceDirection === "up" ? "오름세" : "내림세"} {item.priceChangePct}%
                      </strong>
                      <small>{item.yoyPriceText}</small>
                      <MiniSparkline values={item.priceSeries} color={item.priceDirection === "up" ? "#c94b3b" : "#3b75b0"} />
                    </div>
                    <div>
                      <small>거래물량</small>
                      <strong className={item.volumeDirection === "up" ? "is-up" : "is-down"}>
                        {item.volumeDirection === "up" ? "↑ 물량 증가" : "↓ 물량 감소"} {item.volumeChangePct}%
                      </strong>
                      <small>{item.yoyVolumeText}</small>
                      <MiniBars values={item.volumeSeries} color="#315b42" />
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <div className="fd-market-list">
              {marketItems.map(item => (
                <article className="fd-market-row" key={item.id}>
                  <div>
                    <small>{item.market} · {item.date}</small>
                    <strong>{item.name} · {item.variety}</strong>
                    <small>{item.spec}</small>
                  </div>
                  <div className="fd-market-row-stat">
                    <span className={item.priceDirection === "up" ? "is-up" : "is-down"}>
                      {item.priceDirection === "up" ? "↑ 오름세" : "↓ 내림세"} {item.priceChangePct}%
                    </span>
                    <small>{item.yoyPriceText}</small>
                  </div>
                  <div className="fd-market-row-stat">
                    <span className={item.volumeDirection === "up" ? "is-up" : "is-down"}>
                      {item.volumeDirection === "up" ? "↑ 물량 증가" : "↓ 물량 감소"} {item.volumeChangePct}%
                    </span>
                    <small>{item.yoyVolumeText}</small>
                  </div>
                  <MiniBars values={item.volumeSeries} color="#315b42" />
                </article>
              ))}
            </div>
          </div>
        )}

        {tab === "keywords" && (
          <div className="fd-insights-body fd-keywords-wrap">
            {member ? (
              <KeywordTrendPanel isAdmin={member?.role === "admin"} />
            ) : (
              <div className="fd-empty">
                <span><Search size={28} /></span>
                <h2>로그인 후 키워드 검색을 이용할 수 있습니다.</h2>
                <p>네이버 데이터랩 기반 과일·농산물 검색 트렌드 비교 기능을 제공합니다.</p>
                <a className="fd-button" href="/login">로그인하기 <ArrowRight size={16} /></a>
              </div>
            )}
          </div>
        )}
        {tab === "margin" && (
          <div className="fd-insights-body fd-keywords-wrap">
            <MarginCalculatorPanel />
          </div>
        )}
      </PortalSidebarLayout>
      <ServiceFooter />
    </div>
  );
}
