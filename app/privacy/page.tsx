import { ServiceHeader } from "@/components/service-header";
import { ServiceFooter } from "@/components/service-footer";
import "@/app/commerce.css";

export const metadata = {
  title: "개인정보처리방침 · 산지훅",
};

export default function PrivacyPage() {
  return (
    <div className="fd-app">
      <ServiceHeader active="/privacy" />
      <main className="fd-container fd-legal-main">
        <article className="fd-legal-card">
          <div>
            <span className="fd-eyebrow">PRIVACY POLICY · SANJIHOOK</span>
            <h1>개인정보처리방침</h1>
            <p className="fd-legal-meta">
              운영사업자: 스마트미샵 (대표 김재영) · 시행일: 2026년 12월 10일
            </p>
          </div>

          <section className="fd-legal-section">
            <p>
              스마트미샵(이하 &ldquo;회사&rdquo;)은 「개인정보 보호법」 등 관련 법령에 따라
              이용자의 개인정보를 보호하고 이와 관련한 고충을 신속하고 원활하게 처리하기 위하여
              다음과 같이 개인정보처리방침을 수립·공개합니다.
            </p>
          </section>

          <section className="fd-legal-section">
            <h2>제1조 (개인정보의 처리 목적)</h2>
            <p>회사는 다음의 목적을 위하여 개인정보를 처리하며, 목적 외의 용도로는 이용하지 않습니다.</p>
            <ul>
              <li>
                <strong>회원 가입 및 관리</strong>: 회원 식별, 이메일 인증, 운영자 승인, 회원자격
                유지·관리, 부정 이용 방지 및 고지사항 전달
              </li>
              <li>
                <strong>공급처 입점 및 상품 중개</strong>: 농가·직매장 입점 심사, 공급상품 등록·검수,
                오픈마켓 주문 매칭 및 상세페이지 제작 지원
              </li>
              <li>
                <strong>발주·배송 및 정산 처리</strong>: 발주서 접수, 산지 직배송 처리, 송장 등록,
                문제 접수(CS) 대응, 예치금 충전·환불, 거래명세서 발급 및 주간 정산
              </li>
              <li>
                <strong>고객 문의 및 분쟁 처리</strong>: 민원 응대, 분쟁 조정을 위한 사실 확인 및
                처리 결과 통지
              </li>
            </ul>
          </section>

          <section className="fd-legal-section">
            <h2>제2조 (수집하는 개인정보 항목 및 수집 방법)</h2>
            <ul>
              <li>
                <strong>[필수] 회원가입 및 계정 정보</strong>: 이메일(아이디), 비밀번호(단방향 암호화
                저장), 이름 또는 업체명, 회원 구분(셀러·공급처)
              </li>
              <li>
                <strong>[필수/입점 시] 사업자 및 연락처 정보</strong>: 대표자명, 사업자등록번호,
                사업장 주소, 연락처(휴대폰·전화번호), 주요 취급 품목
              </li>
              <li>
                <strong>[선택] 추가 사업자 정보</strong>: 브랜드명, 업태/종목, 팩스번호, 발주
                이메일, 정산 이메일, 오픈마켓 API 키 및 판매자 코드
              </li>
              <li>
                <strong>[필수/발주·정산 시] 거래 및 배송 정보</strong>: 수령인 성명, 수령인 연락처,
                배송지 주소, 배송 요청사항, 입금자명(예치금 충전 신청 시), 환불 계좌정보(은행명·
                계좌번호·예금주)
              </li>
              <li>
                <strong>[자동 수집 항목]</strong>: 접속 IP 주소, 접속 일시, 브라우저 및 기기
                정보(User-Agent), 로그인 기록, 서비스 이용 기록, 쿠키(Cookie)
              </li>
            </ul>
          </section>

          <section className="fd-legal-section">
            <h2>제3조 (개인정보의 보유 및 이용 기간)</h2>
            <p>
              회사는 개인정보 수집 및 이용 목적이 달성된 후에는 해당 정보를 지체 없이 파기합니다.
              단, 관계 법령의 규정에 따라 보존할 필요가 있는 경우 아래와 같이 일정 기간 보관합니다.
            </p>
            <ul>
              <li>계약 또는 청약철회 등에 관한 기록: 5년 (전자상거래 등에서의 소비자보호에 관한 법률)</li>
              <li>대금결제 및 재화 등의 공급에 관한 기록: 5년 (전자상거래 등에서의 소비자보호에 관한 법률)</li>
              <li>소비자의 불만 또는 분쟁처리에 관한 기록: 3년 (전자상거래 등에서의 소비자보호에 관한 법률)</li>
              <li>표시·광고에 관한 기록: 6개월 (전자상거래 등에서의 소비자보호에 관한 법률)</li>
              <li>서비스 방문(접속 로그)에 관한 기록: 3개월 (통신비밀보호법)</li>
            </ul>
          </section>

          <section className="fd-legal-section">
            <h2>제4조 (개인정보의 제3자 제공)</h2>
            <p>
              회사는 원칙적으로 정보주체의 동의 없이 개인정보를 외부에 제공하지 않습니다. 다만,
              회원이 등록한 위탁 발주 건의 산지 직배송을 위해 필요한 최소한의 범위에서 아래와 같이
              제3자에게 제공합니다.
            </p>
            <ul>
              <li>
                <strong>제공받는 자</strong>: 해당 발주 상품의 공급처(농가·직매장) 및 배송 담당
                택배사
              </li>
              <li>
                <strong>제공 목적</strong>: 발주 상품의 포장, 출고, 산지 직배송 및 배송 관련 CS 처리
              </li>
              <li>
                <strong>제공 항목</strong>: 수령인 성명, 수령인 연락처, 배송지 주소, 배송 요청사항
              </li>
              <li>
                <strong>보유 및 이용 기간</strong>: 배송 완료 및 관련 법령에 따른 보존 기간 종료 시까지
              </li>
            </ul>
          </section>

          <section className="fd-legal-section">
            <h2>제5조 (개인정보 처리의 위탁)</h2>
            <p>
              회사는 안정적인 서비스 운영과 데이터 보관을 위해 클라우드 호스팅 및 데이터베이스
              인프라(Vercel, Supabase 등)를 이용하고 있으며, 향후 결제대행(PG) 또는 알림 발송
              서비스를 연동·위탁하는 경우 위탁받는 자와 위탁 업무 내용을 본 방침을 통해
              지체 없이 공개하겠습니다.
            </p>
          </section>

          <section className="fd-legal-section">
            <h2>제6조 (개인정보의 파기 절차 및 방법)</h2>
            <ol>
              <li>
                <strong>파기 절차</strong>: 보유 기간이 경과하거나 처리 목적이 달성된 개인정보는
                내부 방침 및 관련 법령에 따라 일정 기간 저장된 후 파기됩니다.
              </li>
              <li>
                <strong>파기 방법</strong>: 전자적 파일 형태로 기록·저장된 개인정보는 기록을
                재생할 수 없도록 영구 삭제하며, 종이 문서에 기록·저장된 개인정보는 분쇄기로
                분쇄하거나 소각하여 파기합니다.
              </li>
            </ol>
          </section>

          <section className="fd-legal-section">
            <h2>제7조 (정보주체의 권리·의무 및 행사 방법)</h2>
            <p>
              회원은 언제든지 마이페이지에서 등록된 본인의 개인정보를 열람하거나, 개인정보 보호책임자
              연락처를 통해 정정·삭제·처리정지 및 회원 탈퇴를 요청할 수 있습니다. 회사는 요청을
              받은 경우 지체 없이 필요한 조치를 취합니다.
            </p>
          </section>

          <section className="fd-legal-section">
            <h2>제8조 (쿠키의 설치·운영 및 거부에 관한 사항)</h2>
            <p>
              회사는 로그인 세션 유지 및 이용자 맞춤형 서비스 제공을 위해 쿠키(Cookie)를 사용합니다.
              이용자는 웹 브라우저의 설정(도구 &gt; 인터넷 옵션 또는 설정 &gt; 개인정보 및 보안)을
              통해 쿠키 저장을 거부하거나 삭제할 수 있습니다. 다만 쿠키 저장을 거부할 경우 로그인
              유지 등 일부 서비스 이용에 제한이 있을 수 있습니다.
            </p>
          </section>

          <section className="fd-legal-section">
            <h2>제9조 (개인정보의 안전성 확보 조치)</h2>
            <ul>
              <li>비밀번호의 암호화 저장 및 HTTPS(TLS) 암호화 통신 구간 적용</li>
              <li>개인정보 접근 권한 최소화 및 관리자 계정 보호</li>
              <li>오픈마켓 API 키 등 민감 정보의 마스킹 표시 및 서버 측 보호</li>
            </ul>
          </section>

          <section className="fd-legal-section">
            <h2>제10조 (개인정보 보호책임자 및 권익침해 구제방법)</h2>
            <p>
              회사는 개인정보 처리에 관한 업무를 총괄해서 책임지고, 관련 문의 및 피해 구제를
              처리하기 위하여 아래와 같이 개인정보 보호책임자를 지정하고 있습니다.
              <br />
              <strong>개인정보 보호책임자</strong>: 김재영 (대표) · 상호: 스마트미샵
              <br />
              <strong>주소</strong>: 경기도 김포시 유현로 200, 120동 1101호(풍무동, 풍무 푸르지오)
              <br />
              <strong>전화</strong>: 010-4137-0010 · <strong>이메일</strong>: cs@sanjihook.com
            </p>
            <p>
              기타 개인정보 침해에 대한 신고나 상담이 필요하신 경우에는 아래 기관에 문의하시기
              바랍니다.
            </p>
            <ul>
              <li>개인정보침해신고센터 (한국인터넷진흥원): (국번없이) 118 / privacy.kisa.or.kr</li>
              <li>개인정보분쟁조정위원회: (국번없이) 1833-6972 / www.kopico.go.kr</li>
              <li>대검찰청 사이버수사과: (국번없이) 1301 / www.spo.go.kr</li>
              <li>경찰청 사이버범죄 신고시스템: (국번없이) 182 / ecrm.police.go.kr</li>
            </ul>
          </section>

          <section className="fd-legal-section">
            <h2>제11조 (개인정보처리방침의 변경)</h2>
            <p>
              본 개인정보처리방침은 2026년 12월 10일부터 적용되며, 내용의 추가·삭제 및 수정이
              있을 경우 시행일 전에 서비스 공지사항 등을 통해 고지합니다.
            </p>
          </section>
        </article>
      </main>
      <ServiceFooter />
    </div>
  );
}
