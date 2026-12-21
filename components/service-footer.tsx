import { BrandLogo } from "@/components/brand-logo";
import "@/app/commerce.css";

export function ServiceFooter() {
  return (
    <footer className="fd-footer-wrap">
      <div className="fd-footer-inner fd-container">
        <div className="fd-footer-top">
          <div className="fd-footer-brand">
            <BrandLogo compact />
            <p>산지의 신선함을, 자동화된 후킹으로 판매까지 잇는 곳.</p>
          </div>
          <nav className="fd-footer-links" aria-label="하단 메뉴">
            <a href="/about">산지훅 이야기</a>
            <a href="/catalog">공급상품</a>
            <a href="/pricing">요금제</a>
            <a href="/supplier">판매자 입점</a>
            <a href="/admin">운영 관리</a>
          </nav>
        </div>

        <div className="fd-footer-biz">
          <p>스마트미샵 | 대표 김재영</p>
          <p>사업자등록번호 320-26-01752 | 통신판매업신고 제 2024-경기김포-8663 호</p>
          <p>경기도 김포시 풍무1로 65-1, 풍무씨티프라자 2층 202호</p>
          <p>Tel. 010-4137-0010 | E. 2024wodud@naver.com</p>
          <p className="fd-footer-notice">
            산지훅(스마트미샵)은 농가·직매장(공급처)과 셀러를 연결하는 통신판매중개자이며, 개별 상품의 품질·배송·환불에 관한 책임은 해당 거래의 공급처 및 판매 셀러에게 있습니다.
          </p>
        </div>

        <div className="fd-footer-bottom">
          <small>© {new Date().getFullYear()} SANJIHOOK · 스마트미샵. All rights reserved.</small>
          <div className="fd-footer-legal">
            <a href="/terms">이용약관</a>
            <span aria-hidden="true">|</span>
            <a href="/privacy">개인정보처리방침</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
