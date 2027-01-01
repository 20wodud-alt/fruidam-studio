"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, X } from "lucide-react";
import { ChannelGuideModal } from "@/components/channel-guide-modal";
import type { ChannelId } from "@/lib/commerce";

export type ChannelIntegrationItem = {
  channel: ChannelId;
  enabled: boolean;
  configured: boolean;
  apiKeyHint: string;
  vendorId: string;
  updatedAt: string;
};

type IpRow = { label: string; value: string };

type ChannelGuide = {
  id: ChannelId;
  label: string;
  portalLabel: string;
  portalUrl: string;
  portalPath?: string;
  ipNote?: string;
  buildIpRows: (ips: string[]) => IpRow[];
  apiKeyLabel: string;
  apiKeyPlaceholder: string;
  showSecret: boolean;
  secretLabel: string;
  secretPlaceholder: string;
  secretRequired: boolean;
  showVendorId: boolean;
  vendorIdLabel: string;
  vendorIdPlaceholder: string;
  vendorIdRequired: boolean;
  liveSupported: boolean;
};

export const CHANNEL_GUIDES: Record<ChannelId, ChannelGuide> = {
  coupang: {
    id: "coupang",
    label: "쿠팡 (Wing API)",
    portalLabel: "쿠팡 Wing 추가판매정보 열기",
    portalUrl: "https://wing.coupang.com/tenants/wing-account/vendor/salesinfo",
    portalPath: "판매자정보 → 추가판매정보",
    ipNote: "자체개발(직접입력) · 반영 최대 30분",
    buildIpRows: ips => ips.map((ip, i) => ({ label: `IP 주소 (${i + 1})`, value: ip })),
    apiKeyLabel: "Access Key",
    apiKeyPlaceholder: "Access Key 붙여넣기",
    showSecret: true,
    secretLabel: "Secret Key",
    secretPlaceholder: "Secret Key 붙여넣기",
    secretRequired: true,
    showVendorId: true,
    vendorIdLabel: "업체코드 (Vendor ID)",
    vendorIdPlaceholder: "예: A00123456",
    vendorIdRequired: true,
    liveSupported: true,
  },
  smartstore: {
    id: "smartstore",
    label: "네이버 스마트스토어",
    portalLabel: "네이버 커머스 API센터 열기",
    portalUrl: "https://apicenter.commerce.naver.com",
    portalPath: "내 애플리케이션 → API 호출 허용 IP",
    ipNote: "통합매니저 계정으로 로그인",
    buildIpRows: ips => ips.map((ip, i) => ({ label: `허용 IP (${i + 1})`, value: ip })),
    apiKeyLabel: "애플리케이션 ID",
    apiKeyPlaceholder: "애플리케이션 ID 입력",
    showSecret: true,
    secretLabel: "애플리케이션 시크릿",
    secretPlaceholder: "애플리케이션 시크릿 입력",
    secretRequired: true,
    showVendorId: false,
    vendorIdLabel: "",
    vendorIdPlaceholder: "",
    vendorIdRequired: false,
    liveSupported: true,
  },
  "11st": {
    id: "11st",
    label: "11번가",
    portalLabel: "11번가 오픈API 관리 열기",
    portalUrl: "https://openapi.11st.co.kr",
    portalPath: "API 관리 → IP 직접 입력(사용)",
    ipNote: "셀링툴 업체 선택은 비워두기",
    buildIpRows: ips => {
      if (!ips.length) return [];
      const rows: IpRow[] = [{ label: "개발서버 IP", value: ips[0] }];
      if (ips[1]) rows.push({ label: "개발자 PC", value: ips[1] });
      rows.push({ label: "상용서버 IP", value: ips.join(";") });
      return rows;
    },
    apiKeyLabel: "Open API Key",
    apiKeyPlaceholder: "발급된 Open API Key 입력",
    showSecret: false,
    secretLabel: "",
    secretPlaceholder: "",
    secretRequired: false,
    showVendorId: false,
    vendorIdLabel: "",
    vendorIdPlaceholder: "",
    vendorIdRequired: false,
    liveSupported: true,
  },
  toss: {
    id: "toss",
    label: "토스쇼핑",
    portalLabel: "토스쇼핑 파트너스 열기",
    portalUrl: "https://shopping-seller.toss.im",
    portalPath: "좌측 [관리] → [셀러 정보] → [내 연동키]",
    ipNote: "허용 IP 설정 사용 시 등록",
    buildIpRows: ips => ips.map((ip, i) => ({ label: `허용 IP (${i + 1})`, value: ip })),
    apiKeyLabel: "Access Key",
    apiKeyPlaceholder: "Access Key 붙여넣기",
    showSecret: true,
    secretLabel: "Secret Key",
    secretPlaceholder: "Secret Key 붙여넣기",
    secretRequired: true,
    showVendorId: false,
    vendorIdLabel: "",
    vendorIdPlaceholder: "",
    vendorIdRequired: false,
    liveSupported: true,
  },
};

type Props = {
  channelId: ChannelId;
  saved?: ChannelIntegrationItem;
  staticIps: string[];
  onClose: () => void;
  onSaved: (list: ChannelIntegrationItem[]) => void;
  onToast: (message: string) => void;
};

export function ChannelIntegrationModal({
  channelId,
  saved,
  staticIps,
  onClose,
  onSaved,
  onToast,
}: Props) {
  const guide = CHANNEL_GUIDES[channelId];
  const ipRows = guide.buildIpRows(staticIps);
  const [apiKey, setApiKey] = useState("");
  const [secretKey, setSecretKey] = useState("");
  const [vendorId, setVendorId] = useState(saved?.vendorId || "");
  const [busy, setBusy] = useState(false);
  const [copiedKey, setCopiedKey] = useState("");
  const [showGuide, setShowGuide] = useState(false);

  function copyRow(row: IpRow) {
    void navigator.clipboard?.writeText(row.value);
    setCopiedKey(row.label);
    onToast(`${row.label} 복사됨`);
    setTimeout(() => setCopiedKey(prev => (prev === row.label ? "" : prev)), 1600);
  }

  async function handleSaveAndVerify() {
    if (!apiKey.trim()) {
      onToast(`${guide.apiKeyLabel}을(를) 입력해주세요.`);
      return;
    }
    if (guide.showSecret && guide.secretRequired && !secretKey.trim() && !saved?.configured) {
      onToast(`${guide.secretLabel}을(를) 입력해주세요.`);
      return;
    }
    if (guide.showVendorId && guide.vendorIdRequired && !vendorId.trim()) {
      onToast(`${guide.vendorIdLabel}을(를) 입력해주세요.`);
      return;
    }

    setBusy(true);
    try {
      const saveRes = await fetch("/api/commerce", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "saveChannelIntegration",
          channel: channelId,
          enabled: true,
          apiKey: apiKey.trim(),
          secretKey: secretKey.trim(),
          vendorId: vendorId.trim(),
        }),
      });
      const saveData = await saveRes.json();
      if (!saveRes.ok) throw new Error(saveData.error || "저장하지 못했습니다.");
      onSaved(saveData.channelIntegrations || []);

      const liveEndpointMap: Record<ChannelId, string> = {
        coupang: "/api/channels/coupang/orders",
        toss: "/api/channels/toss/orders",
        "11st": "/api/channels/11st/orders",
        smartstore: "/api/channels/smartstore/orders",
      };
      const testRes = await fetch(liveEndpointMap[channelId], { cache: "no-store" });
      const testData = await testRes.json();
      if (!testRes.ok) {
        onToast(`저장 완료 · 연결 확인 필요: ${testData.error || "설정을 확인해주세요."}`);
      } else {
        const count = Array.isArray(testData.orders) ? testData.orders.length : 0;
        onToast(`${guide.label} 연결 성공! (${testData.range?.start || ""} ~ ${testData.range?.end || ""} 주문 ${count}건)`);
      }
      onClose();
    } catch (e) {
      onToast(e instanceof Error ? e.message : "저장하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${guide.label} 연결`}
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(18, 28, 22, 0.48)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexWrap: "wrap",
        gap: 16,
        overflowY: "auto",
        padding: 16,
        zIndex: 1000,
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 460,
          background: "#fff",
          borderRadius: 14,
          padding: 22,
          boxShadow: "0 18px 48px rgba(0,0,0,0.18)",
          display: "flex",
          flexDirection: "column",
          gap: 14,
          flexShrink: 0,
        }}
      >
        <div className="fd-between" style={{ alignItems: "center", gap: 8 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <h3 style={{ margin: 0, fontSize: 18, color: "#1f2e25" }}>{guide.label} 연결</h3>
            <button
              type="button"
              onClick={() => setShowGuide(v => !v)}
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: showGuide ? "#fff" : "#203f30",
                background: showGuide ? "#203f30" : "#eef4ed",
                border: `1px solid ${showGuide ? "#203f30" : "#c9d8c7"}`,
                borderRadius: 999,
                padding: "3px 8px",
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              {showGuide ? "가이드 닫기" : "사진 가이드"}
            </button>
          </div>
          <button type="button" className="fd-icon" onClick={onClose} aria-label="닫기">
            <X size={18} />
          </button>
        </div>

        {/* 1단계 */}
        <div style={{ padding: "10px 12px", borderRadius: 10, background: "#f7faf6", border: "1px solid #e1e8df" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: "#203f30" }}>1. 발급 페이지</span>
            <a
              href={guide.portalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="fd-button small outline"
              style={{ display: "inline-flex", alignItems: "center", gap: 5 }}
            >
              {guide.portalLabel} <ExternalLink size={13} />
            </a>
          </div>
          {guide.portalPath && (
            <div style={{ marginTop: 6, fontSize: 12, color: "#4e5e54" }}>
              이동 경로: <b style={{ color: "#1f2e25" }}>{guide.portalPath}</b>
            </div>
          )}
        </div>

        {/* 2단계: 칸별 1:1 복사 테이블 */}
        <div style={{ padding: "12px", borderRadius: 10, background: "#f7faf6", border: "1px solid #e1e8df" }}>
          <div className="fd-between" style={{ marginBottom: 8, gap: 8 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: "#203f30" }}>2. IP 복사 → 해당 칸에 붙여넣기</span>
            {guide.ipNote && <span style={{ fontSize: 11, color: "#617066" }}>{guide.ipNote}</span>}
          </div>
          {ipRows.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {ipRows.map(row => (
                <div
                  key={row.label}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "92px 1fr auto",
                    alignItems: "center",
                    gap: 8,
                    padding: "6px 8px",
                    borderRadius: 7,
                    background: "#fff",
                    border: "1px solid #dce3da",
                  }}
                >
                  <span style={{ fontSize: 12, fontWeight: 600, color: "#34463b" }}>{row.label}</span>
                  <code style={{ fontSize: 12, color: "#1f2e25", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {row.value}
                  </code>
                  <button
                    type="button"
                    onClick={() => copyRow(row)}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      padding: "4px 8px",
                      borderRadius: 5,
                      border: copiedKey === row.label ? "1px solid #203f30" : "1px solid #b8c7b5",
                      background: copiedKey === row.label ? "#203f30" : "#f8faf7",
                      color: copiedKey === row.label ? "#fff" : "#1f2e25",
                      fontSize: 11,
                      fontWeight: 600,
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {copiedKey === row.label ? <Check size={12} /> : <Copy size={12} />}
                    {copiedKey === row.label ? "복사됨" : "복사"}
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ fontSize: 12, color: "#617066" }}>고정 IP가 아직 설정되지 않았습니다.</div>
          )}
        </div>

        {/* 3단계: 키 입력 */}
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: "#203f30" }}>3. 발급받은 키 입력</span>
          <input
            type="password"
            value={apiKey}
            onChange={e => setApiKey(e.target.value)}
            placeholder={`${guide.apiKeyLabel} *`}
            aria-label={guide.apiKeyLabel}
            style={{ height: 38, padding: "0 12px", borderRadius: 7, border: "1px solid #cfd8cd", fontSize: 13 }}
          />
          {guide.showSecret && (
            <input
              type="password"
              value={secretKey}
              onChange={e => setSecretKey(e.target.value)}
              placeholder={`${guide.secretLabel}${guide.secretRequired ? " *" : ""}`}
              aria-label={guide.secretLabel}
              style={{ height: 38, padding: "0 12px", borderRadius: 7, border: "1px solid #cfd8cd", fontSize: 13 }}
            />
          )}
          {guide.showVendorId && (
            <input
              value={vendorId}
              onChange={e => setVendorId(e.target.value)}
              placeholder={`${guide.vendorIdLabel}${guide.vendorIdRequired ? " *" : ""}`}
              aria-label={guide.vendorIdLabel}
              style={{ height: 38, padding: "0 12px", borderRadius: 7, border: "1px solid #cfd8cd", fontSize: 13 }}
            />
          )}
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 2 }}>
          <button type="button" className="fd-button outline small" onClick={onClose} disabled={busy}>
            취소
          </button>
          <button
            type="button"
            className="fd-button small"
            disabled={busy || !apiKey.trim()}
            onClick={() => void handleSaveAndVerify()}
          >
            {busy ? "확인 중..." : guide.liveSupported ? "저장하고 바로 확인" : "저장하기"}
          </button>
        </div>
      </div>
      {showGuide && (
        <ChannelGuideModal
          initialChannel={channelId}
          staticIps={staticIps}
          inline
          onClose={() => setShowGuide(false)}
        />
      )}
    </div>
  );
}
