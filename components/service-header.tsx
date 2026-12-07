"use client";

import { useEffect, useState, type MouseEventHandler } from "react";
import { ArrowRight, Bell, ChevronDown, Menu, ShoppingBag } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { onCartChange, readCart } from "@/lib/cart-store";
import type { Member } from "@/lib/commerce";
import "@/app/commerce.css";

export function ServiceHeader({ active, member, unread = false, onNotices, onNavigate, beforeLogout }: {
  active: string; member?: Member | null; unread?: boolean; onNotices?: () => void;
  onNavigate?: MouseEventHandler<HTMLAnchorElement>;
  beforeLogout?:()=>Promise<boolean>;
}) {
  const [mobile, setMobile] = useState(false);
  const [openMenu, setOpenMenu] = useState<"orders" | "insights" | null>(null);
  const [cartCount, setCartCount] = useState(0);
  const [signingOut,setSigningOut]=useState(false),[logoutError,setLogoutError]=useState("");

  useEffect(() => {
    const sync = () => setCartCount(readCart().length);
    sync();
    return onCartChange(sync);
  }, []);

  async function logout(){
    if(signingOut)return;setSigningOut(true);setLogoutError("");
    try{
      if(beforeLogout&&!await beforeLogout())return;
      const response=await fetch("/api/account",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"logout"})});
      if(!response.ok)throw Error("로그아웃하지 못했습니다. 다시 시도해주세요.");
      window.location.assign("/");
    }catch(reason){setLogoutError(reason instanceof Error?reason.message:"로그아웃하지 못했습니다. 다시 시도해주세요.");}
    finally{setSigningOut(false);}
  }
  const destination = member?.role === "supplier" ? "/supplier" : member?.role === "admin" ? "/admin" : "/seller";
  const role = member?.role === "supplier" ? "공급처" : member?.role === "admin" ? "운영자" : "셀러";
  const ordersUrl = `${destination}?tab=orders`;

  return <div className="fd-app fd-service-shell">
    <div className="fd-topline"><div className="fd-topline-message">산지의 좋은 과일과, 판매의 첫 시작을 잇습니다.<span>SANJIROK · GROW TOGETHER</span></div><div className="fd-top-account" role="group" aria-label="로그인 계정">{member?<><strong title={member.name === "열매담" ? "산지록" : member.name}>{member.name === "열매담" ? "산지록" : member.name}</strong><i aria-hidden="true"/><button type="button" disabled={signingOut} onClick={()=>void logout()}>{signingOut?"로그아웃 중":"로그아웃"}</button></>:<a href="/login" onClick={onNavigate}>로그인</a>}</div></div>
    {logoutError&&<p className="fd-header-logout-error" role="alert">{logoutError}</p>}
    <header className="fd-header">
      <BrandLogo onClick={onNavigate}/>
      <nav id="fruidam-service-menu" className={mobile ? "fd-nav open" : "fd-nav"} aria-label="주 메뉴">
        <a href="/catalog" className={active === "/catalog" ? "active" : ""} onClick={onNavigate}>공급상품</a>
        <div className="fd-nav-group" onMouseEnter={() => setOpenMenu("orders")} onMouseLeave={() => setOpenMenu(null)}>
          <button type="button" className={active === "/cart" || active === "/orders/input" || active.startsWith("/orders") ? "active" : ""} aria-expanded={openMenu === "orders"} onClick={() => setOpenMenu(openMenu === "orders" ? null : "orders")}>
            주문관리 <ChevronDown size={13} />
          </button>
          <div className={`fd-nav-dropdown ${openMenu === "orders" ? "open" : ""}`}>
            <a href="/orders/input" onClick={onNavigate}>주문입력</a>
            <a href="/cart" onClick={onNavigate}>발주 예정 목록 (장바구니{cartCount > 0 ? ` ${cartCount}` : ""})</a>
            <a href="/orders?tab=history" onClick={onNavigate}>주문내역</a>
            <a href="/orders?tab=matching" onClick={onNavigate}>매칭내역</a>
            <a href="/orders?tab=channels" onClick={onNavigate}>채널 주문</a>
            <a href={ordersUrl} onClick={onNavigate}>나의 주문·배송 관리</a>
          </div>
        </div>
        <div className="fd-nav-group" onMouseEnter={() => setOpenMenu("insights")} onMouseLeave={() => setOpenMenu(null)}>
          <button type="button" className={active === "/insights" ? "active" : ""} aria-expanded={openMenu === "insights"} onClick={() => setOpenMenu(openMenu === "insights" ? null : "insights")}>
            판매 인사이트 <ChevronDown size={13} />
          </button>
          <div className={`fd-nav-dropdown ${openMenu === "insights" ? "open" : ""}`}>
            <a href="/insights?tab=calendar" onClick={onNavigate}>판매 캘린더</a>
            <a href="/insights?tab=market" onClick={onNavigate}>시장 동향</a>
            <a href="/insights?tab=keywords" onClick={onNavigate}>키워드 검색</a>
            <a href="/insights?tab=margin" onClick={onNavigate}>마진 계산기</a>
          </div>
        </div>
        <a href="/studio" className={active === "/studio" ? "active" : ""} onClick={onNavigate}>상세페이지 스튜디오</a>
        <a href="/pricing" className={active === "/pricing" ? "active" : ""} onClick={onNavigate}>요금제</a>
        {member?.role === "admin" && <a href="/admin" className={active === "/admin" ? "active" : ""} onClick={onNavigate}>운영 관리</a>}
      </nav>
      <div className="fd-header-actions">
        <a href="/cart" className="fd-icon fd-cart-link" aria-label="장바구니" onClick={onNavigate}>
          <ShoppingBag size={19} />
          {cartCount > 0 && <span className="fd-cart-badge">{cartCount}</span>}
        </a>
        {member ? <>{onNotices && <button aria-label="알림 열기" className="fd-icon" onClick={onNotices}><Bell size={20}/>{unread && <i/>}</button>}<a className="fd-button small" href="/mypage" onClick={onNavigate}>마이페이지 <ArrowRight size={15}/></a></> : <>{active === "/" && <a className="fd-button small" href="/login?mode=signup" onClick={onNavigate}>무료로 시작하기 <ArrowRight size={15}/></a>}</>}
        <button className="fd-mobile-menu fd-icon" aria-label="메뉴 열기" aria-expanded={mobile} aria-controls="fruidam-service-menu" onClick={() => setMobile(!mobile)}><Menu size={22}/></button>
      </div>
    </header>
  </div>;
}
