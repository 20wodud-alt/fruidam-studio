"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useState } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  FileImage,
  Leaf,
  Pause,
  Play,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Truck,
} from "lucide-react";

type PromoSlide = {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  href: string;
  image: string;
  alt: string;
  themeClass: string;
};

const promoSlides: PromoSlide[] = [
  {
    id: "seasonal-citrus",
    tag: "SEASONAL HARVEST",
    title: "산지의 좋은 과일,\n오늘 바로 판매 시작",
    subtitle: "재고 부담 없는 위탁판매 · 배송비 포함 공급가",
    ctaLabel: "공급상품 둘러보기",
    href: "/catalog",
    image: "/photos/fruit-citrus.webp",
    alt: "산지에서 수확한 신선한 감귤 사진",
    themeClass: "theme-forest",
  },
  {
    id: "ai-studio",
    tag: "DETAIL STUDIO",
    title: "상세페이지 제작,\n클릭 몇 번으로 완성",
    subtitle: "상품 정보만 고르면 AI 연출컷과 판매 카피까지",
    ctaLabel: "3일 무료 체험",
    href: "/login?mode=signup",
    image: "/photos/fruit-apple.webp",
    alt: "물방울이 맺힌 신선한 사과 사진",
    themeClass: "theme-crimson",
  },
  {
    id: "market-insight",
    tag: "MARKET INSIGHT",
    title: "도매시장 시세·트렌드\n매일 자동 업데이트",
    subtitle: "KAMIS 공공데이터 기반 제철 품목 마진 계산",
    ctaLabel: "시장 동향 보기",
    href: "/insights?tab=market",
    image: "/photos/fruit-grape.webp",
    alt: "싱그러운 청포도 실사 사진",
    themeClass: "theme-sage",
  },
  {
    id: "farm-direct",
    tag: "DIRECT FROM FARM",
    title: "농가·직매장에서\n고객 식탁까지 직배송",
    subtitle: "주문 등록만 하면 산지가 직접 포장·출고합니다",
    ctaLabel: "농가 입점 신청",
    href: "/login?mode=signup&role=supplier",
    image: "/photos/fruit-orchard.webp",
    alt: "제주 과수원 가지에 열린 감귤류 과일 사진",
    themeClass: "theme-earth",
  },
  {
    id: "harvest-story",
    tag: "SANJIHOOK STORY",
    title: "정성껏 기른 과일,\n더 넓은 판매 기회를",
    subtitle: "산지훅과 함께하는 셀러·공급처 상생 플랫폼",
    ctaLabel: "산지훅 이야기",
    href: "/about",
    image: "/photos/fruidam-harvest-story.webp",
    alt: "산지 수확 스토리 사진",
    themeClass: "theme-amber",
  },
];

type DiscoveryTile = {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  badge: string;
  href: string;
  image: string;
  alt: string;
};

const featuredTiles: DiscoveryTile[] = [
  {
    id: "featured-citrus",
    eyebrow: "지금 가장 인기",
    title: "제철 제주 감귤·만감류",
    description: "산지 직배송 · 당도 선별 공급상품 모아보기",
    badge: "위탁판매 추천",
    href: "/catalog?category=" + encodeURIComponent("감귤·만감류"),
    image: "/photos/fruit-citrus.webp",
    alt: "제주 감귤·만감류",
  },
  {
    id: "featured-studio",
    eyebrow: "셀러 제작 툴",
    title: "AI 상세페이지 스튜디오",
    description: "과일 사진과 판매 문구를 5분 만에 완성",
    badge: "무료 체험 3일",
    href: "/studio",
    image: "/photos/fruidam-harvest-story.webp",
    alt: "산지훅 상세페이지 스튜디오",
  },
];

const gridTiles: DiscoveryTile[] = [
  {
    id: "tile-apple",
    eyebrow: "사과·배",
    title: "아삭한 산지 사과",
    description: "선물용·가정용 옵션별 공급",
    badge: "산지 직송",
    href: "/catalog?category=" + encodeURIComponent("사과·배"),
    image: "/photos/fruit-apple.webp",
    alt: "산지 사과",
  },
  {
    id: "tile-grape",
    eyebrow: "포도·샤인머스캣",
    title: "탱글한 제철 포도",
    description: "당도 높은 우수 농가 선별",
    badge: "당도 보증",
    href: "/catalog?category=" + encodeURIComponent("포도·샤인머스캣"),
    image: "/photos/fruit-grape.webp",
    alt: "제철 청포도",
  },
  {
    id: "tile-insight",
    eyebrow: "판매 인사이트",
    title: "제철 캘린더·시세",
    description: "팔기 좋은 시기와 예상 마진",
    badge: "KAMIS 연동",
    href: "/insights",
    image: "/photos/fruit-orchard.webp",
    alt: "판매 인사이트",
  },
  {
    id: "tile-pricing",
    eyebrow: "요금제 안내",
    title: "건별부터 구독까지",
    description: "내 판매 속도에 맞는 플랜",
    badge: "월 5회 AI 생성",
    href: "/pricing",
    image: "/photos/fruit-citrus.webp",
    alt: "산지훅 요금제",
  },
];

export function HomeShowcase() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);

  const total = promoSlides.length;

  useEffect(() => {
    if (paused || hovered) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % total);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [paused, hovered, total]);

  const prevIndex = (activeIndex - 1 + total) % total;
  const nextIndex = (activeIndex + 1) % total;
  const visibleSlots = [
    { slot: "prev" as const, slide: promoSlides[prevIndex], index: prevIndex },
    { slot: "center" as const, slide: promoSlides[activeIndex], index: activeIndex },
    { slot: "next" as const, slide: promoSlides[nextIndex], index: nextIndex },
  ];

  return (
    <>
      <section
        className="fd-promo-stage"
        aria-label="산지훅 추천 배너"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <div className="fd-promo-track">
          {visibleSlots.map(({ slot, slide, index }) => (
            <a
              key={`${slot}-${slide.id}`}
              href={slide.href}
              className={`fd-promo-card ${slide.themeClass} is-${slot}`}
              tabIndex={slot === "center" ? 0 : -1}
              aria-hidden={slot !== "center"}
              onClick={(e) => {
                if (slot !== "center") {
                  e.preventDefault();
                  setActiveIndex(index);
                }
              }}
            >
              <img className="fd-promo-bg" src={slide.image} alt={slide.alt} />
              <div className="fd-promo-scrim" />
              <div className="fd-promo-copy">
                <span className="fd-promo-tag">{slide.tag}</span>
                <h2>
                  {slide.title.split("\n").map((line, i) => (
                    <span key={i}>
                      {line}
                      {i === 0 && <br />}
                    </span>
                  ))}
                </h2>
                <p>{slide.subtitle}</p>
                <span className="fd-promo-cta">
                  {slide.ctaLabel} <ArrowRight size={15} />
                </span>
              </div>
            </a>
          ))}

          <div className="fd-promo-controls">
            <button
              type="button"
              className="fd-promo-arrow prev"
              aria-label="이전 배너"
              onClick={() => setActiveIndex((prev) => (prev - 1 + total) % total)}
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              className="fd-promo-arrow next"
              aria-label="다음 배너"
              onClick={() => setActiveIndex((prev) => (prev + 1) % total)}
            >
              <ChevronRight size={20} />
            </button>
            <div className="fd-promo-counter">
              <span>
                <strong>{activeIndex + 1}</strong> / {total}
              </span>
              <button
                type="button"
                aria-label={paused ? "배너 자동 재생" : "배너 일시 정지"}
                onClick={() => setPaused((p) => !p)}
              >
                {paused ? <Play size={12} /> : <Pause size={12} />}
              </button>
            </div>
          </div>
        </div>

        <div className="fd-promo-dots" role="tablist" aria-label="배너 페이지 선택">
          {promoSlides.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              role="tab"
              aria-selected={idx === activeIndex}
              aria-label={`${idx + 1}번 배너`}
              className={idx === activeIndex ? "active" : ""}
              onClick={() => setActiveIndex(idx)}
            />
          ))}
        </div>
      </section>

      <section className="fd-benefit-strip">
        <div className="fd-container">
          <span>
            <Leaf /> 승인된 산지 공급처
          </span>
          <span>
            <FileImage /> 내 상품에 맞는 상세페이지
          </span>
          <span>
            <Truck /> 공급처에서 바로 배송
          </span>
          <span>
            <ShieldCheck /> 주문부터 정산까지 한곳에서
          </span>
        </div>
      </section>

      <section className="fd-discovery fd-container">
        <div className="fd-discovery-head">
          <div>
            <h2>오늘의 산지 발견</h2>
            <p>산지훅이 엄선한 제철 과일과 셀러 성장 도구를 만나보세요</p>
          </div>
          <a className="fd-text-link" href="/catalog">
            전체 보기 <ArrowRight size={16} />
          </a>
        </div>

        <div className="fd-discovery-featured">
          {featuredTiles.map((tile) => (
            <a key={tile.id} href={tile.href} className="fd-discovery-card is-large">
              <div className="fd-discovery-copy">
                <span className="fd-discovery-badge">
                  <Sparkles size={12} /> {tile.badge}
                </span>
                <small>{tile.eyebrow}</small>
                <h3>{tile.title}</h3>
                <p>{tile.description}</p>
                <span className="fd-discovery-go" aria-hidden="true">
                  <ChevronRight size={17} />
                </span>
              </div>
              <div className="fd-discovery-media">
                <img src={tile.image} alt={tile.alt} />
              </div>
            </a>
          ))}
        </div>

        <div className="fd-discovery-grid">
          {gridTiles.map((tile) => (
            <a key={tile.id} href={tile.href} className="fd-discovery-card">
              <div className="fd-discovery-copy">
                <small>{tile.eyebrow}</small>
                <h3>{tile.title}</h3>
                <p>{tile.description}</p>
              </div>
              <div className="fd-discovery-thumb">
                <img src={tile.image} alt={tile.alt} />
                <span className="fd-discovery-pill">
                  <TrendingUp size={11} /> {tile.badge}
                </span>
                <span className="fd-discovery-go" aria-hidden="true">
                  <ChevronRight size={16} />
                </span>
              </div>
            </a>
          ))}
        </div>
      </section>
    </>
  );
}
