"use client";

import { useEffect, useState, type FormEvent, type MouseEventHandler } from "react";
import { Bell, ChevronDown, Menu, Search, ShoppingBag, User } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { onCartChange, readCart } from "@/lib/cart-store";
import { supplyCategories, type Member } from "@/lib/commerce";
import "@/app/commerce.css";

export function ServiceHeader({
  active,
  member,
  unread = false,
  onNotices,
  onNavigate,
  beforeLogout,
}: {
  active: string;
  member?: Member | null;
  unread?: boolean;
  onNotices?: () => void;
  onNavigate?: MouseEventHandler<HTMLAnchorElement>;
  beforeLogout?: () => Promise<boolean>;
}) {
  const [mobile, setMobile] = useState(false);
  const [openMenu, setOpenMenu] = useState<"orders" | "insights" | null>(null);
  const [cartCount, setCartCount] = useState(0);
  const [signingOut, setSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [searchCategory, setSearchCategory] = useState(() => {
    if (typeof window === "undefined") return "전체";
    return new URLSearchParams(window.location.search).get("category") || "전체";
  });
  const [searchQuery, setSearchQuery] = useState(() => {
    if (typeof window === "undefined") return "";
    return new URLSearchParams(window.location.search).get("q") || "";
  });

  useEffect(() => {
    const sync = () => setCartCount(readCart().length);
    sync();
    return onCartChange(sync);
  }, []);

  async function logout() {
    if (signingOut) return;
    setSigningOut(true);
    setLogoutError("");
    try {
      if (beforeLogout && !(await beforeLogout())) return;
      const response = await fetch("/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "logout" }),
      });
      if (!response.ok) throw Error("로그아웃하지 못했습니다. 다시 시도해주세요.");
      window.location.assign("/");
    } catch (reason) {
      setLogoutError(
        reason instanceof Error ? reason.message : "로그아웃하지 못했습니다. 다시 시도해주세요."
      );
    } finally {
      setSigningOut(false);
    }
  }

  function handleSearch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchCategory && searchCategory !== "전체") {
      params.set("category", searchCategory);
    }
    const trimmed = searchQuery.trim();
    if (trimmed) {
      params.set("q", trimmed);
    }
    const qs = params.toString();
    window.location.assign(qs ? `/catalog?${qs}` : "/catalog");
  }

  return (
    <div className="fd-app fd-service-shell">
      <div className="fd-topline">
        <div className="fd-topline-message">
          산지의 좋은 과일과, 판매의 첫 시작을 잇습니다.<span>SANJIROK · GROW TOGETHER</span>
        </div>
        <div className="fd-top-account" role="group" aria-label="로그인 계정">
          {member ? (
            <>
              <strong title={member.name === "열매담" ? "산지록" : member.name}>
                {member.name === "열매담" ? "산지록" : member.name}
              </strong>
              <i aria-hidden="true" />
              <button type="button" disabled={signingOut} onClick={() => void logout()}>
                {signingOut ? "로그아웃 중" : "로그아웃"}
              </button>
            </>
          ) : (
            <a href="/login" onClick={onNavigate}>
              로그인
            </a>
          )}
        </div>
      </div>

      {logoutError && (
        <p className="fd-header-logout-error" role="alert">
          {logoutError}
        </p>
      )}

      <header className="fd-header fd-header-stacked">
        <div className="fd-header-top">
          <BrandLogo onClick={onNavigate} />

          <form className="fd-header-search" onSubmit={handleSearch} role="search">
            <select
              aria-label="상품 카테고리"
              value={searchCategory}
              onChange={e => setSearchCategory(e.target.value)}
            >
              <option value="전체">전체</option>
              {supplyCategories.map(cat => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <input
              type="search"
              placeholder="찾고 싶은 상품을 검색해보세요!"
              aria-label="공급상품 검색"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
            <button type="submit" aria-label="검색">
              <Search size={18} />
            </button>
          </form>

          <div className="fd-header-actions">
            {member && onNotices && (
              <button
                type="button"
                aria-label="알림 열기"
                className="fd-header-action-tile"
                onClick={onNotices}
              >
                <span className="fd-tile-icon">
                  <Bell size={20} />
                  {unread && <i />}
                </span>
                <span>알림</span>
              </button>
            )}

            {member ? (
              <a className="fd-header-action-tile" href="/mypage" onClick={onNavigate}>
                <span className="fd-tile-icon">
                  <User size={20} />
                </span>
                <span>마이페이지</span>
              </a>
            ) : (
              <a className="fd-header-action-tile" href="/login" onClick={onNavigate}>
                <span className="fd-tile-icon">
                  <User size={20} />
                </span>
                <span>로그인</span>
              </a>
            )}

            <a
              href="/cart"
              className="fd-header-action-tile fd-cart-link"
              aria-label="장바구니"
              onClick={onNavigate}
            >
              <span className="fd-tile-icon">
                <ShoppingBag size={20} />
                {cartCount > 0 && <span className="fd-cart-badge">{cartCount}</span>}
              </span>
              <span>장바구니</span>
            </a>

            <button
              type="button"
              className="fd-mobile-menu fd-icon"
              aria-label="메뉴 열기"
              aria-expanded={mobile}
              aria-controls="fruidam-service-menu"
              onClick={() => setMobile(!mobile)}
            >
              <Menu size={22} />
            </button>
          </div>
        </div>

        <div className="fd-header-menubar">
          <nav
            id="fruidam-service-menu"
            className={mobile ? "fd-nav open" : "fd-nav"}
            aria-label="주 메뉴"
          >
            <a href="/about" className={active === "/about" ? "active" : ""} onClick={onNavigate}>
              산지록 이야기
            </a>
            <a
              href="/catalog"
              className={active === "/catalog" ? "active" : ""}
              onClick={onNavigate}
            >
              공급상품
            </a>
            <div
              className="fd-nav-group"
              onMouseEnter={() => setOpenMenu("orders")}
              onMouseLeave={() => setOpenMenu(null)}
            >
              <button
                type="button"
                className={
                  active === "/cart" || active === "/orders/input" || active.startsWith("/orders")
                    ? "active"
                    : ""
                }
                aria-expanded={openMenu === "orders"}
                onClick={() => setOpenMenu(openMenu === "orders" ? null : "orders")}
              >
                주문관리 <ChevronDown size={13} />
              </button>
              <div className={`fd-nav-dropdown ${openMenu === "orders" ? "open" : ""}`}>
                <a href="/orders/input" onClick={onNavigate}>
                  주문입력
                </a>
                <a href="/cart" onClick={onNavigate}>
                  발주 예정 목록 (장바구니{cartCount > 0 ? ` ${cartCount}` : ""})
                </a>
                <a href="/orders?tab=history" onClick={onNavigate}>
                  주문내역
                </a>
                <a href="/orders?tab=matching" onClick={onNavigate}>
                  매칭내역
                </a>
                <a href="/orders?tab=channels" onClick={onNavigate}>
                  채널 주문
                </a>
              </div>
            </div>
            <div
              className="fd-nav-group"
              onMouseEnter={() => setOpenMenu("insights")}
              onMouseLeave={() => setOpenMenu(null)}
            >
              <button
                type="button"
                className={active === "/insights" ? "active" : ""}
                aria-expanded={openMenu === "insights"}
                onClick={() => setOpenMenu(openMenu === "insights" ? null : "insights")}
              >
                판매 인사이트 <ChevronDown size={13} />
              </button>
              <div className={`fd-nav-dropdown ${openMenu === "insights" ? "open" : ""}`}>
                <a href="/insights?tab=calendar" onClick={onNavigate}>
                  판매 캘린더
                </a>
                <a href="/insights?tab=market" onClick={onNavigate}>
                  시장 동향
                </a>
                <a href="/insights?tab=keywords" onClick={onNavigate}>
                  키워드 검색
                </a>
                <a href="/insights?tab=margin" onClick={onNavigate}>
                  마진 계산기
                </a>
              </div>
            </div>
            <a href="/studio" className={active === "/studio" ? "active" : ""} onClick={onNavigate}>
              상세페이지 스튜디오
            </a>
            <a
              href="/pricing"
              className={active === "/pricing" ? "active" : ""}
              onClick={onNavigate}
            >
              요금제
            </a>
          </nav>
        </div>
      </header>
    </div>
  );
}
