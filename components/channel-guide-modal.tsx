"use client";

import { useState } from "react";
import { ExternalLink, X } from "lucide-react";
import type { ChannelId } from "@/lib/commerce";

type GuideStep = {
  step: string;
  title: string;
  desc: string;
  mockTitle: string;
  mockRows: { label: string; value: string; highlight?: boolean }[];
};

type GuideChannel = {
  id: ChannelId;
  name: string;
  badgeBg: string;
  badgeFg: string;
  badgeBorder: string;
  portalUrl: string;
  steps: GuideStep[];
};

function buildGuides(ips: string[]): GuideChannel[] {
  const ip1 = ips[0] || "산지훅 고정 IP 1";
  const ip2 = ips[1] || "산지훅 고정 IP 2";
  const ipSemi = ips.length ? ips.join(";") : `${ip1};${ip2}`;

  return [
    {
      id: "coupang",
      name: "쿠팡 (Wing API)",
      badgeBg: "#fff1f0",
      badgeFg: "#b42318",
      badgeBorder: "#f5c2be",
      portalUrl: "https://wing.coupang.com/tenants/wing-account/vendor/salesinfo",
      steps: [
        {
          step: "1",
          title: "추가판매정보 메뉴 열기",
          desc: "쿠팡 Wing 로그인 → [판매자정보] → [추가판매정보]로 이동 후 비밀번호를 확인합니다.",
          mockTitle: "쿠팡 Wing 메뉴",
          mockRows: [
            { label: "메뉴", value: "판매자정보 → 추가판매정보", highlight: true },
            { label: "항목", value: "OPEN API 키 발급 / 수정" },
          ],
        },
        {
          step: "2",
          title: "자체개발 선택 + 고정 IP 2개 추가",
          desc: "[수정] → [자체개발(직접입력)] 선택 → IP 주소를 1개씩 입력하고 [추가]를 누릅니다.",
          mockTitle: "연동 정보 수정",
          mockRows: [
            { label: "업체 입력 방식", value: "자체개발(직접입력)", highlight: true },
            { label: "업체명 / URL", value: "산지훅 / www.sanjihook.com" },
            { label: "IP 주소 (1)", value: ip1, highlight: true },
            { label: "IP 주소 (2)", value: ip2, highlight: true },
          ],
        },
        {
          step: "3",
          title: "키 3개 복사해 산지훅에 저장",
          desc: "Access Key · Secret Key · 업체코드(Vendor ID)를 붙여 넣고 [저장하고 바로 확인]을 누릅니다.",
          mockTitle: "산지훅 간편 연결",
          mockRows: [
            { label: "Access Key", value: "••••••••••••", highlight: true },
            { label: "Secret Key", value: "••••••••••••", highlight: true },
            { label: "업체코드", value: "A00123456", highlight: true },
          ],
        },
      ],
    },
    {
      id: "smartstore",
      name: "네이버 스마트스토어",
      badgeBg: "#edf7f0",
      badgeFg: "#1b6e3c",
      badgeBorder: "#b9dfc4",
      portalUrl: "https://apicenter.commerce.naver.com",
      steps: [
        {
          step: "1",
          title: "통합 매니저 계정으로 로그인",
          desc: "커머스 API센터에 스토어 [통합 매니저] 계정으로 로그인 → 개발업체 계정 생성 후 [애플리케이션 등록]을 누릅니다.",
          mockTitle: "커머스 API센터",
          mockRows: [
            { label: "권한", value: "통합 매니저 계정", highlight: true },
            { label: "메뉴", value: "내 애플리케이션 → 등록" },
          ],
        },
        {
          step: "2",
          title: "설명·IP 2개·API 그룹 5개 추가",
          desc: "이름/설명 입력, 허용 IP 2개 추가 → API 그룹(주문·상품/N배송·문의 등) 추가 → 체크 동의 후 [등록]합니다.",
          mockTitle: "애플리케이션 등록",
          mockRows: [
            { label: "이름 / 설명", value: "산지훅 / 상품·주문 자동 연동", highlight: true },
            { label: "API 호출 IP (1)", value: ip1, highlight: true },
            { label: "API 호출 IP (2)", value: ip2, highlight: true },
            { label: "API 그룹", value: "주문 · 상품/N배송 · 문의 등" },
          ],
        },
        {
          step: "3",
          title: "애플리케이션 ID·시크릿 저장",
          desc: "발급된 애플리케이션 ID와 시크릿을 붙여 넣고 [저장하고 바로 확인]을 누릅니다.",
          mockTitle: "산지훅 간편 연결",
          mockRows: [
            { label: "애플리케이션 ID", value: "••••••••••••", highlight: true },
            { label: "애플리케이션 시크릿", value: "$2a$••••••••", highlight: true },
          ],
        },
      ],
    },
    {
      id: "toss",
      name: "토스쇼핑",
      badgeBg: "#eef4ff",
      badgeFg: "#1d4ed8",
      badgeBorder: "#c3d5fc",
      portalUrl: "https://shopping-seller.toss.im",
      steps: [
        {
          step: "1",
          title: "내 연동키 메뉴 이동",
          desc: "토스쇼핑 파트너스 로그인 → 좌측 메뉴 [관리] → [셀러 정보] → [내 연동키]를 클릭합니다.",
          mockTitle: "토스쇼핑 파트너스",
          mockRows: [
            { label: "좌측 메뉴", value: "관리 → 셀러 정보 → 내 연동키", highlight: true },
            { label: "발급 항목", value: "Direct API 키 발급" },
          ],
        },
        {
          step: "2",
          title: "업체명과 허용 IP 2개 등록",
          desc: "업체명에 [산지훅]을 입력하고 IP 주소 칸에 고정 IP 2개를 모두 추가합니다.",
          mockTitle: "Direct API 키 설정",
          mockRows: [
            { label: "업체명", value: "산지훅", highlight: true },
            { label: "IP 주소 (1)", value: ip1, highlight: true },
            { label: "IP 주소 (2)", value: ip2, highlight: true },
          ],
        },
        {
          step: "3",
          title: "Access Key·Secret Key 저장",
          desc: "발급된 Access Key와 Secret Key를 붙여 넣고 [저장하고 바로 확인]을 누릅니다.",
          mockTitle: "산지훅 간편 연결",
          mockRows: [
            { label: "Access Key", value: "••••••••••••", highlight: true },
            { label: "Secret Key", value: "••••••••••••", highlight: true },
          ],
        },
      ],
    },
    {
      id: "11st",
      name: "11번가",
      badgeBg: "#fff4ec",
      badgeFg: "#c2410c",
      badgeBorder: "#f7cfa8",
      portalUrl: "https://openapi.11st.co.kr",
      steps: [
        {
          step: "1",
          title: "API 관리 → 서비스 등록",
          desc: "11번가 오픈API 센터 판매자 로그인 → [API 관리]에서 [IP 직접 입력 → 사용]을 선택합니다.",
          mockTitle: "11번가 오픈API 센터",
          mockRows: [
            { label: "셀링툴 업체 선택", value: "비워두기 (선택 안 함)" },
            { label: "IP 직접 입력", value: "사용", highlight: true },
          ],
        },
        {
          step: "2",
          title: "3개 IP 칸 모두 입력",
          desc: "11번가는 [개발서버 IP]도 필수입니다. 아래 값 그대로 붙여 넣고 [등록하기]를 누릅니다.",
          mockTitle: "IP 직접 입력",
          mockRows: [
            { label: "개발서버 IP", value: ip1, highlight: true },
            { label: "개발자 PC", value: ip2, highlight: true },
            { label: "상용서버 IP", value: ipSemi, highlight: true },
          ],
        },
        {
          step: "3",
          title: "Open API Key 저장",
          desc: "발급된 Open API Key를 산지훅 팝업에 붙여 넣고 [저장하고 바로 확인]을 누릅니다.",
          mockTitle: "산지훅 간편 연결",
          mockRows: [
            { label: "Open API Key", value: "••••••••••••", highlight: true },
          ],
        },
      ],
    },
  ];
}

export function ChannelGuideModal({
  initialChannel = "coupang",
  staticIps,
  inline = false,
  onClose,
}: {
  initialChannel?: ChannelId;
  staticIps: string[];
  inline?: boolean;
  onClose: () => void;
}) {
  const guides = buildGuides(staticIps);
  const [activeId, setActiveId] = useState<ChannelId>(initialChannel);
  const current = guides.find(g => g.id === activeId) || guides[0];

  const card = (
      <div
        style={{
          width: "100%",
          maxWidth: inline ? 560 : 920,
          maxHeight: "90vh",
          overflowY: "auto",
          background: "#fff",
          borderRadius: 16,
          padding: 22,
          boxShadow: "0 20px 54px rgba(0,0,0,0.22)",
        }}
      >
        <div className="fd-between" style={{ alignItems: "center", marginBottom: 14, gap: 10 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 18, color: "#1f2e25" }}>판매 채널 API 연결 가이드북</h3>
            <p className="fd-caption" style={{ margin: "3px 0 0" }}>
              빨간 테두리 칸만 따라 하시면 마켓당 2~3분 안에 연결됩니다.
            </p>
          </div>
          <button type="button" className="fd-icon" onClick={onClose} aria-label="닫기">
            <X size={18} />
          </button>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 18 }}>
          {guides.map(g => {
            const active = g.id === activeId;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setActiveId(g.id)}
                style={{
                  padding: "6px 13px",
                  borderRadius: 999,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                  background: active ? g.badgeFg : g.badgeBg,
                  color: active ? "#fff" : g.badgeFg,
                  border: `1px solid ${active ? g.badgeFg : g.badgeBorder}`,
                }}
              >
                {g.name}
              </button>
            );
          })}
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
            gap: 12,
          }}
        >
          {current.steps.map(s => (
            <article
              key={s.step}
              style={{
                border: "1px solid #e4e9e2",
                borderRadius: 12,
                padding: 13,
                background: "#fafcf9",
                display: "flex",
                flexDirection: "column",
                gap: 9,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                <span
                  style={{
                    width: 21,
                    height: 21,
                    borderRadius: "50%",
                    background: "#203f30",
                    color: "#fff",
                    fontSize: 11,
                    fontWeight: 700,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  {s.step}
                </span>
                <strong style={{ fontSize: 13, color: "#1f2e25" }}>{s.title}</strong>
              </div>

              <div
                style={{
                  background: "#fff",
                  border: "1px solid #d9e0d7",
                  borderRadius: 8,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    padding: "5px 9px",
                    background: "#f1f5f0",
                    borderBottom: "1px solid #e2e8e0",
                    fontSize: 11,
                    fontWeight: 700,
                    color: "#4a5a50",
                  }}
                >
                  {s.mockTitle}
                </div>
                <div style={{ padding: 9, display: "flex", flexDirection: "column", gap: 5 }}>
                  {s.mockRows.map(row => (
                    <div
                      key={row.label}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 6,
                        padding: "4px 7px",
                        borderRadius: 5,
                        background: row.highlight ? "#fff7f5" : "#f7f9f7",
                        border: row.highlight ? "1.5px solid #e15241" : "1px solid #e6ebe4",
                        fontSize: 11,
                      }}
                    >
                      <span style={{ color: "#4a574f", fontWeight: 600, whiteSpace: "nowrap" }}>
                        {row.label}
                      </span>
                      <code
                        style={{
                          color: "#1f2e25",
                          fontWeight: row.highlight ? 700 : 500,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {row.value}
                      </code>
                    </div>
                  ))}
                </div>
              </div>

              <p style={{ margin: 0, fontSize: 12, lineHeight: 1.5, color: "#4b5a51" }}>{s.desc}</p>
            </article>
          ))}
        </div>

        <div className="fd-between" style={{ marginTop: 16, gap: 10, flexWrap: "wrap" }}>
          <a
            href={current.portalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="fd-button small outline"
            style={{ display: "inline-flex", alignItems: "center", gap: 5 }}
          >
            {current.name} 발급 페이지 열기 <ExternalLink size={13} />
          </a>
          <button type="button" className="fd-button small" onClick={onClose}>
            닫기
          </button>
        </div>
      </div>
  );

  if (inline) return card;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="판매 채널 API 연결 가이드"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(18, 28, 22, 0.56)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
        zIndex: 1100,
      }}
    >
      {card}
    </div>
  );
}
