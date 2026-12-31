"use client";
import { useEffect, useState } from "react";
import { ArrowRight, Check, Copy, CreditCard, Download, FileText, Link2, Plus, User, Wallet } from "lucide-react";
import { ServiceHeader } from "@/components/service-header";
import { ServiceFooter } from "@/components/service-footer";
import { PortalSidebarLayout, type SidebarNavItem } from "@/components/portal-sidebar-layout";
import { MypageStatements } from "@/components/mypage-statements";
import { ChannelIntegrationModal } from "@/components/channel-integration-modal";
import { ChannelGuideModal } from "@/components/channel-guide-modal";
import { MypageManage, type ManageTab } from "@/components/mypage-manage";
import { isTrialActive, plans, subscribed, won, type ChannelId, type Claim, type Member, type Purchase, type SupplyOrder, type SupplyProduct, type WalletKind, type WalletTransaction } from "@/lib/commerce";
import { startTossPayment } from "@/lib/toss-client";
import "@/app/commerce.css";

type Tab = "profile" | "wallet" | "statements" | "plan" | "integrations" | ManageTab;
type ChannelInfo = { channel: ChannelId; enabled: boolean; configured: boolean; apiKeyHint: string; vendorId: string; updatedAt: string };
const CHANNELS_META: { id: ChannelId; label: string; desc: string }[] = [
  { id: "coupang", label: "쿠팡 (Wing API)", desc: "발주서 자동 수집 및 송장 등록 연동" },
  { id: "smartstore", label: "네이버 스마트스토어", desc: "커머스 API 주문·반품 동기화" },
  { id: "toss", label: "토스쇼핑", desc: "토스쇼핑 주문 연동" },
  { id: "11st", label: "11번가", desc: "오픈마켓 주문 수집 연동" },
];
const ROLE_LABEL: Record<Member["role"], string> = { seller: "셀러", supplier: "공급처", admin: "운영자" };

export function MypageView() {
  const [member, setMember] = useState<Member | null | undefined>(undefined);
  const [products, setProducts] = useState<SupplyProduct[]>([]);
  const [orders, setOrders] = useState<SupplyOrder[]>([]);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [paymentReady, setPaymentReady] = useState(false);
  const [manageBusy, setManageBusy] = useState(false);
  const [tab, setTab] = useState<Tab>("profile");
  const [integrations, setIntegrations] = useState<ChannelInfo[]>([]);
  const [editingChannel, setEditingChannel] = useState<ChannelId | null>(null);
  const [savingChannel, setSavingChannel] = useState(false);
  const [testingChannel, setTestingChannel] = useState<ChannelId | null>(null);
  const [coupangStaticIps, setCoupangStaticIps] = useState<string[]>([]);
  const [guideOpen, setGuideOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [notifyLocal, setNotifyLocal] = useState(false);
  const [walletLogs, setWalletLogs] = useState<WalletTransaction[]>([]);
  const [walletView, setWalletView] = useState<WalletKind>("deposit");
  const [walletFrom, setWalletFrom] = useState("");
  const [walletTo, setWalletTo] = useState("");
  const [walletModal, setWalletModal] = useState<"charge" | "refund" | null>(null);
  const [walletAmount, setWalletAmount] = useState("");
  const [walletExtra, setWalletExtra] = useState("");
  const [walletBusy, setWalletBusy] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("tab");
    void fetch("/api/commerce", { cache: "no-store" })
      .then(r => r.json())
      .then(d => {
        const role: Member["role"] | undefined = d.member?.role;
        const allowedTabs = new Set<Tab>(
          role === "seller"
            ? ["profile", "wallet", "plan", "integrations"]
            : role === "supplier"
            ? ["profile", "statements", "manage-settlements"]
            : [
                "profile",
                "wallet",
                "statements",
                "plan",
                "integrations",
                "manage-settlements",
              ]
        );
        if (q === "business") setTab("profile");
        else if (q && allowedTabs.has(q as Tab)) {
          setTab(q as Tab);
        } else {
          setTab("profile");
        }
        setMember(d.member || null);
        setProducts(Array.isArray(d.products) ? d.products : []);
        setOrders(Array.isArray(d.orders) ? d.orders : []);
        setClaims(Array.isArray(d.claims) ? d.claims : []);
        setPurchases(Array.isArray(d.purchases) ? d.purchases : []);
        setPaymentReady(Boolean(d.paymentReady));
        if (Array.isArray(d.channelIntegrations)) setIntegrations(d.channelIntegrations);
        if (Array.isArray(d.coupangStaticIps)) setCoupangStaticIps(d.coupangStaticIps);
        if (Array.isArray(d.walletTransactions)) setWalletLogs(d.walletTransactions);
      })
      .catch(() => setMember(null));
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const referralCode = member ? member.id.replace(/[^a-zA-Z0-9]/g, "").slice(0, 8).toUpperCase() : "";
  const referralUrl = typeof window !== "undefined" && referralCode ? `${window.location.origin}/login?mode=signup&code=${referralCode}` : "";
  const activePlan = member?.plan ? plans.find(p => p.id === member.plan) : null;
  const isSubscribed = member ? subscribed(member) : false;
  const isSeller = member?.role === "seller";
  const isSupplier = member?.role === "supplier";
  const showWallet = !!member && !isSupplier;
  const showStatements = !!member && !isSeller;
  const showPlan = !!member && !isSupplier;
  const showIntegrations = !!member && !isSupplier;

  async function actManage(payload: Record<string, unknown>, message = "저장했습니다.") {
    if (manageBusy) return false;
    setManageBusy(true);
    try {
      const r = await fetch("/api/commerce", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "처리하지 못했습니다.");
      if (d.member) setMember(d.member);
      if (Array.isArray(d.products)) setProducts(d.products);
      if (Array.isArray(d.orders)) setOrders(d.orders);
      if (Array.isArray(d.claims)) setClaims(d.claims);
      if (message) setToast(message);
      return true;
    } catch (e) {
      setToast(e instanceof Error ? e.message : "처리하지 못했습니다.");
      return false;
    } finally {
      setManageBusy(false);
    }
  }

  const biz = member?.supplierApplication;
  const [pwSending, setPwSending] = useState(false);
  async function sendPasswordReset() {
    if (!window.confirm("가입한 이메일로 비밀번호 재설정 링크를 보낼까요?")) return;
    setPwSending(true);
    try {
      const r = await fetch("/api/account", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "passwordReset" }) });
      const d = await r.json();
      setToast(r.ok ? d.message : d.error || "재설정 메일을 보내지 못했습니다.");
    } catch {
      setToast("재설정 메일을 보내지 못했습니다.");
    } finally {
      setPwSending(false);
    }
  }

  async function copyText(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setToast(`${label}를 복사했습니다.`);
    } catch {
      setToast("클립보드 복사를 지원하지 않는 브라우저입니다.");
    }
  }

  const mypageNavItems: SidebarNavItem[] = isSeller
    ? [
        { id: "profile", label: "회원정보", icon: <User size={16} />, active: tab === "profile", onClick: () => setTab("profile") },
        { id: "wallet", label: "예치금/적립금", icon: <Wallet size={16} />, active: tab === "wallet", onClick: () => setTab("wallet") },
        { id: "plan", label: "이용권·요금제", icon: <CreditCard size={16} />, active: tab === "plan", onClick: () => setTab("plan") },
        { id: "integrations", label: "연동 관리", icon: <Link2 size={16} />, active: tab === "integrations", onClick: () => setTab("integrations") },
      ]
    : isSupplier
    ? [
        { id: "profile", label: "회원정보", icon: <User size={16} />, active: tab === "profile", onClick: () => setTab("profile") },
        { id: "statements", label: "거래명세서", icon: <FileText size={16} />, active: tab === "statements", onClick: () => setTab("statements") },
        { id: "manage-settlements", label: "정산 내역", icon: <Wallet size={16} />, active: tab === "manage-settlements", onClick: () => setTab("manage-settlements") },
      ]
    : [
        { id: "profile", label: "회원정보", icon: <User size={16} />, active: tab === "profile", onClick: () => setTab("profile") },
        { id: "wallet", label: "예치금/적립금", section: "셀러", icon: <Wallet size={16} />, active: tab === "wallet", onClick: () => setTab("wallet") },
        { id: "plan", label: "이용권·요금제", section: "셀러", icon: <CreditCard size={16} />, active: tab === "plan", onClick: () => setTab("plan") },
        { id: "integrations", label: "연동 관리", section: "셀러", icon: <Link2 size={16} />, active: tab === "integrations", onClick: () => setTab("integrations") },
        { id: "statements", label: "거래명세서", section: "농가", icon: <FileText size={16} />, active: tab === "statements", onClick: () => setTab("statements") },
        { id: "manage-settlements", label: "정산 내역", section: "농가", icon: <Wallet size={16} />, active: tab === "manage-settlements", onClick: () => setTab("manage-settlements") },
      ];

  const depositBalance = member?.depositBalance || 0;
  const pointBalance = member?.pointBalance || 0;
  const filteredWalletLogs = walletLogs.filter(t => {
    if (t.wallet !== walletView) return false;
    const day = t.createdAt.slice(0, 10);
    if (walletFrom && day < walletFrom) return false;
    if (walletTo && day > walletTo) return false;
    return true;
  });

  function downloadWalletCsv() {
    const rows = [["일시", "구분", "주문번호", "내역", "금액", "잔액", "상태"]];
    const kindMap: Record<WalletTransaction["kind"], string> = { charge: "충전", use: "사용", refund: "환불", reward: "적립", charge_request: "충전 신청", refund_request: "환불 신청" };
    for (const t of filteredWalletLogs) {
      rows.push([new Date(t.createdAt).toLocaleString("ko-KR"), kindMap[t.kind], t.orderNo || "-", t.memo, String(t.amount), String(t.balanceAfter), t.status === "pending" ? "대기" : t.status === "rejected" ? "반려" : "완료"]);
    }
    const csv = "\uFEFF" + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    a.download = `sanjirok-${walletView}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function submitWalletRequest() {
    if (!walletModal || walletBusy) return;
    setWalletBusy(true);
    try {
      const action = walletModal === "charge" ? "requestWalletCharge" : "requestWalletRefund";
      const payload = walletModal === "charge"
        ? { action, amount: Number(walletAmount), depositor: walletExtra }
        : { action, amount: Number(walletAmount), bankAccount: walletExtra };
      const r = await fetch("/api/commerce", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "요청을 처리하지 못했습니다.");
      if (Array.isArray(d.walletTransactions)) setWalletLogs(d.walletTransactions);
      setToast(walletModal === "charge" ? "예치금 충전 신청이 접수되었습니다." : "예치금 환불 신청이 접수되었습니다.");
      setWalletModal(null); setWalletAmount(""); setWalletExtra("");
    } catch (e) {
      setToast(e instanceof Error ? e.message : "요청을 처리하지 못했습니다.");
    } finally {
      setWalletBusy(false);
    }
  }

  return (
    <div className="fd-app">
      <ServiceHeader active="/mypage" member={member} />
      <PortalSidebarLayout
        eyebrow="MY ACCOUNT"
        title="마이페이지"
        items={mypageNavItems}
        noteTitle={"내 계정과 연동을\n안전하게 관리."}
        noteBody="회원정보, 주문내역, 오픈마켓 API 키까지 한곳에서."
      >
        {member === undefined ? (
          <div className="fd-empty"><p>회원 정보를 불러오고 있습니다.</p></div>
        ) : !member ? (
          <div className="fd-empty">
            <span><User size={28} /></span>
            <h2>로그인 후 마이페이지를 이용할 수 있습니다.</h2>
            <p>회원정보, 주문내역, 이용권 현황과 추천 코드를 확인할 수 있습니다.</p>
            <a className="fd-button" href="/login">로그인하기 <ArrowRight size={16} /></a>
          </div>
        ) : (
          <div className="fd-mypage">
            <div className="fd-between" style={{ marginBottom: 18 }}>
              <div>
                <span className="fd-eyebrow">MY PAGE · SANJIHOOK</span>
                <h1 className="fd-page-title">{mypageNavItems.find(i => i.id === tab)?.label || "마이페이지"}</h1>
              </div>
            </div>

            {tab === "profile" && (
              <div className="fd-mypage-stack">
                <section className="fd-mypage-card fd-profile-card">
                  <h3>계정 정보</h3>
                  <div className="fd-profile-grid">
                    <div className="fd-profile-field">
                      <label>아이디</label>
                      <div className="fd-profile-input">{member.email}</div>
                    </div>
                    <div className="fd-profile-field">
                      <label>비밀번호</label>
                      <button type="button" className="fd-profile-pw-btn" disabled={pwSending} onClick={() => void sendPasswordReset()}>{pwSending ? "발송 중..." : "비밀번호 변경"}</button>
                    </div>
                    <div className="fd-profile-field">
                      <label>회원 구분</label>
                      <div className="fd-profile-input">{ROLE_LABEL[member.role]} 계정</div>
                    </div>
                    {!member.approved && member.role !== "admin" && (
                      <div className="fd-profile-field">
                        <label>승인 상태</label>
                        <div className="fd-profile-input"><span className="fd-badge-wait">승인 대기</span></div>
                      </div>
                    )}
                  </div>
                </section>

                <section className="fd-mypage-card fd-profile-card">
                  <h3>사업자 정보</h3>
                  <div className="fd-profile-grid">
                    <div className="fd-profile-field">
                      <label>사업자등록번호</label>
                      <div className="fd-profile-input">{biz?.businessNumber || "-"}</div>
                    </div>
                    <div className="fd-profile-field">
                      <label>대표자명</label>
                      <div className="fd-profile-input">{biz?.representative || "-"}</div>
                    </div>
                    <div className="fd-profile-field full">
                      <label>업태/종목</label>
                      <div className="fd-profile-input">{biz?.businessCategory || "-"}</div>
                    </div>
                    <div className="fd-profile-field full">
                      <label>주소</label>
                      <div className="fd-profile-input">{biz?.address || "-"}</div>
                    </div>
                  </div>
                  {!biz && <p className="fd-caption" style={{ margin: "10px 0 0" }}>가입 또는 입점 신청 시 입력한 사업자 정보가 이곳에 표시됩니다.</p>}
                </section>

                <section className="fd-mypage-card fd-profile-card">
                  <h3>연락처</h3>
                  <div className="fd-profile-grid cols-3">
                    <div className="fd-profile-field">
                      <label>전화번호</label>
                      <div className="fd-profile-input">{biz?.tel || "-"}</div>
                    </div>
                    <div className="fd-profile-field">
                      <label>휴대폰</label>
                      <div className="fd-profile-input">{biz?.phone || "-"}</div>
                    </div>
                    <div className="fd-profile-field">
                      <label>팩스</label>
                      <div className="fd-profile-input">{biz?.fax || "-"}</div>
                    </div>
                  </div>
                </section>

                <section className="fd-mypage-card fd-profile-card">
                  <h3>이메일</h3>
                  <div className="fd-profile-grid">
                    <div className="fd-profile-field">
                      <label>발주 이메일</label>
                      <div className="fd-profile-input">{biz?.orderEmail || member.email}</div>
                    </div>
                    <div className="fd-profile-field">
                      <label>정산 이메일</label>
                      <div className="fd-profile-input">{biz?.settlementEmail || member.email}</div>
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginTop: 10, flexWrap: "wrap" }}>
                    <p className="fd-caption" style={{ margin: 0 }}>비밀번호를 찾을 때 이 이메일로 재설정 링크가 발송됩니다.</p>
                    <span className="fd-badge-ok">인증 완료</span>
                  </div>
                </section>

                <section className="fd-mypage-card">
                  <div style={{ marginBottom: 12 }}>
                    <h3 style={{ marginBottom: 4 }}>알림 받기</h3>
                    <p className="fd-caption" style={{ margin: 0 }}>산지훅의 주문·출고·공지 소식을 알림으로 받습니다. 브라우저가 켜져 있을 때 알림이 옵니다.</p>
                  </div>
                  <div className="fd-between">
                    <div>
                      <strong style={{ fontSize: 13.5, color: "#1f2c24" }}>이 기기에서 알림 받기</strong>
                      <p className="fd-caption" style={{ margin: "2px 0 0" }}>{notifyLocal ? "알림 수신이 켜져 있습니다." : "아직 켜지 않았습니다. 켜면 알림이 활성화됩니다."}</p>
                    </div>
                    <label className="fd-toggle" aria-label="이 기기에서 알림 받기">
                      <input type="checkbox" checked={notifyLocal} onChange={e => { setNotifyLocal(e.target.checked); setToast(e.target.checked ? "사이트 알림 수신을 켰습니다." : "사이트 알림 수신을 껐습니다."); }} />
                      <span className="fd-toggle-track" />
                    </label>
                  </div>
                </section>

                <section className="fd-mypage-card">
                  <h3 style={{ marginBottom: 4 }}>내 추천 코드</h3>
                  <p className="fd-caption" style={{ margin: "0 0 10px" }}>지인이 이 코드로 신규 가입하면 추천 코드가 함께 전달됩니다.</p>
                  <div className="fd-mypage-copy-row" style={{ marginTop: 0 }}>
                    <code className="fd-mypage-code">{referralCode}</code>
                    <button type="button" className="fd-button small outline" onClick={() => void copyText(referralCode, "추천 코드")}><Copy size={13} /> 복사</button>
                  </div>
                  <p className="fd-caption" style={{ margin: "12px 0 6px" }}>아래 링크로 접속하면 추천 코드가 자동으로 입력됩니다.</p>
                  <div className="fd-mypage-copy-row" style={{ marginTop: 0 }}>
                    <input readOnly value={referralUrl} aria-label="추천 가입 링크" />
                    <button type="button" className="fd-button small outline" onClick={() => void copyText(referralUrl, "추천 링크")}><Copy size={13} /> 링크 복사</button>
                  </div>
                </section>
              </div>
            )}

            {tab === "wallet" && showWallet && (
              <div className="fd-mypage-stack">
                <section className="fd-mypage-card fd-profile-card">
                  <h3>예치금 / 적립금</h3>
                  <div className="fd-wallet-cards">
                    <button type="button" className={`fd-wallet-box ${walletView === "deposit" ? "active" : ""}`} onClick={() => setWalletView("deposit")}>
                      <span>예치금</span>
                      <strong>{won(depositBalance)}</strong>
                    </button>
                    <button type="button" className={`fd-wallet-box ${walletView === "point" ? "active" : ""}`} onClick={() => setWalletView("point")}>
                      <span>적립금</span>
                      <strong>{won(pointBalance)}</strong>
                    </button>
                  </div>
                </section>

                <section className="fd-mypage-card">
                  <div className="fd-wallet-head">
                    <h3>{walletView === "deposit" ? "예치금 내역" : "적립금 내역"}</h3>
                    {walletView === "deposit" && (
                      <div className="fd-wallet-actions">
                        <button type="button" className="fd-button small" onClick={() => { setWalletModal("charge"); setWalletAmount(""); setWalletExtra(""); }}><Plus size={14} /> 충전 신청</button>
                        <button type="button" className="fd-button small outline" onClick={() => { setWalletModal("refund"); setWalletAmount(""); setWalletExtra(""); }}>환불 신청</button>
                      </div>
                    )}
                  </div>
                  <strong style={{ fontSize: 13, color: "#1f2c24", display: "block" }}>거래 내역</strong>
                  <div className="fd-wallet-toolbar">
                    <span>기간</span>
                    <input type="date" value={walletFrom} onChange={e => setWalletFrom(e.target.value)} aria-label="조회 시작일" />
                    <span>-</span>
                    <input type="date" value={walletTo} onChange={e => setWalletTo(e.target.value)} aria-label="조회 종료일" />
                    <button type="button" className="fd-button small outline" onClick={downloadWalletCsv}><Download size={13} /> 엑셀 받기</button>
                  </div>
                  {filteredWalletLogs.length ? (
                    <div className="fd-wallet-list">
                      {filteredWalletLogs.map(t => {
                        const isPlus = t.amount > 0;
                        const kindMap: Record<WalletTransaction["kind"], string> = { charge: "충전", use: "사용", refund: "환불", reward: "적립", charge_request: "충전 신청", refund_request: "환불 신청" };
                        return (
                          <div className="fd-wallet-row" key={t.id}>
                            <span className="time">{new Date(t.createdAt).toLocaleString("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false })}</span>
                            <span className={`kind ${isPlus ? "plus" : ""}`}>{kindMap[t.kind]}</span>
                            <span className="order">{t.orderNo || "-"}</span>
                            <span className="memo">
                              <span>{t.memo || "-"}</span>
                              {t.status === "pending" && <span className="fd-badge-wait">확인 대기</span>}
                            </span>
                            <div className="amount">
                              <strong className={isPlus ? "plus" : ""}>{isPlus ? `+${won(t.amount)}` : won(t.amount)}</strong>
                              <small>잔액 {won(t.balanceAfter)}</small>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="fd-empty" style={{ padding: "28px 16px" }}>
                      <p style={{ margin: 0 }}>표시할 {walletView === "deposit" ? "예치금" : "적립금"} 거래 내역이 없습니다.</p>
                    </div>
                  )}
                </section>
              </div>
            )}

            {tab === "statements" && showStatements && (
              <MypageStatements member={member} orders={orders} onToast={setToast} />
            )}

            {(isSupplier || member.role === "admin") && tab === "manage-settlements" && (
                <MypageManage
                  tab={tab}
                  member={member}
                  products={products}
                  orders={orders}
                  claims={claims}
                  busy={manageBusy}
                  act={actManage}
                  onSwitchTab={next => setTab(next)}
                />
              )}

            {tab === "plan" && showPlan && (() => {
              const trialActive = isTrialActive(member);
              const nextPlan = member.nextBillingPlan ? plans.find(p => p.id === member.nextBillingPlan) : null;
              const untilDate = trialActive ? member.trialEndsAt : member.periodEnd;
              const badgeLabel = member.role === "admin"
                ? "운영자"
                : trialActive
                ? member.cancelAtPeriodEnd ? "해지 예약" : "3일 무료 체험"
                : activePlan && isSubscribed
                ? activePlan.name
                : "미구독";
              const statusLabel = member.role === "admin"
                ? "운영자 전체 권한 이용 중"
                : trialActive
                ? member.cancelAtPeriodEnd
                  ? `3일 체험 해지 예약됨 (${untilDate ? new Date(untilDate).toLocaleString("ko-KR") : ""}까지 이용 가능)`
                  : `3일 무료 체험 중 (${untilDate ? new Date(untilDate).toLocaleString("ko-KR") : ""} 종료)`
                : isSubscribed
                ? member.cancelAtPeriodEnd
                  ? `해지 예약됨 (${untilDate ? new Date(untilDate).toLocaleDateString("ko-KR") : ""}까지 이용 가능)`
                  : `${activePlan?.name || "구독"} 이용 중`
                : "이용 중인 멤버십이 없습니다";
              const memberNo = member.id.replace(/[^a-zA-Z0-9]/g, "").slice(0, 8).toUpperCase();
              const cancelSub = async () => {
                const nextPlanLabel = nextPlan ? `${nextPlan.name}(월 ${won(nextPlan.price)})` : "유료 구독";
                const msg = trialActive
                  ? `해지 예약하면 ${nextPlanLabel}으로 자동 전환되지 않습니다.\n남은 무료 체험 기간(${untilDate ? new Date(untilDate).toLocaleString("ko-KR") : ""})은 끝까지 이용할 수 있습니다.\n해지 예약할까요?`
                  : `해지 예약하면 다음 달 자동결제가 중단됩니다.\n남은 이용 기간(${untilDate ? new Date(untilDate).toLocaleDateString("ko-KR") : ""})까지는 모든 혜택을 그대로 이용할 수 있습니다.\n해지 예약할까요?`;
                if (!window.confirm(msg)) return;
                setManageBusy(true);
                try {
                  const r = await fetch("/api/subscriptions/cancel", { method: "POST" });
                  const d = await r.json();
                  if (!r.ok) throw new Error(d.error || "해지 예약에 실패했습니다.");
                  if (d.member) setMember(d.member);
                  setToast("해지 예약이 완료되었습니다. 남은 기간 동안 계속 이용할 수 있습니다.");
                } catch (e) {
                  setToast(e instanceof Error ? e.message : "해지 예약에 실패했습니다.");
                } finally {
                  setManageBusy(false);
                }
              };
              const resumeSub = async () => {
                setManageBusy(true);
                try {
                  const r = await fetch("/api/subscriptions/resume", { method: "POST" });
                  const d = await r.json();
                  if (!r.ok) throw new Error(d.error || "해지 철회에 실패했습니다.");
                  if (d.member) setMember(d.member);
                  setToast("자동결제가 다시 켜졌습니다.");
                } catch (e) {
                  setToast(e instanceof Error ? e.message : "해지 철회에 실패했습니다.");
                } finally {
                  setManageBusy(false);
                }
              };
              return (
                <div className="fd-mypage-stack">
                  <section className="fd-mypage-card fd-membership-card">
                    <div className="fd-between" style={{ marginBottom: 14 }}>
                      <h3 style={{ margin: 0 }}>멤버십</h3>
                      <span className={`fd-membership-pill ${trialActive || isSubscribed || member.role === "admin" ? "active" : ""}`}>
                        {badgeLabel}
                      </span>
                    </div>
                    <dl className="fd-membership-dl">
                      <div><dt>이름</dt><dd>{member.name === "열매담" ? "산지훅" : member.name}</dd></div>
                      <div><dt>이메일</dt><dd>{member.email}</dd></div>
                      <div><dt>회원번호</dt><dd>{memberNo}</dd></div>
                      <div>
                        <dt>계정 상태</dt>
                        <dd><span className={member.approved || member.role === "admin" ? "fd-badge-ok" : "fd-badge-wait"}>{member.approved || member.role === "admin" ? "승인" : "승인 대기"}</span></dd>
                      </div>
                      <div><dt>현재 등급</dt><dd><strong>{activePlan && isSubscribed ? activePlan.name : trialActive ? "3일 무료 체험" : member.role === "admin" ? "운영자" : "미구독"}</strong></dd></div>
                      <div>
                        <dt>남은 크레딧</dt>
                        <dd>
                          <strong>{member.credits > 0 ? `상세페이지 ${member.credits}건` : "없음"}</strong>
                          {trialActive && <span className="fd-membership-hint"> · 체험 중 미리보기 1개 · AI 이미지 3회</span>}
                          {!trialActive && activePlan && isSubscribed && <span className="fd-membership-hint"> · 제작 건당 AI 이미지 {activePlan.id === "single" ? 3 : 5}회</span>}
                        </dd>
                      </div>
                      {untilDate && (
                        <div>
                          <dt>{trialActive ? "체험 종료" : "이용 기한"}</dt>
                          <dd>{new Date(untilDate).toLocaleString("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit", ...(trialActive ? { hour: "2-digit", minute: "2-digit" } : {}) })}</dd>
                        </div>
                      )}
                    </dl>
                    <p className="fd-membership-foot">
                      체험·정기결제·카드·해지는 아래 <b>결제 · 카드</b>에서 확인하세요. 크레딧은 결제일마다 다시 채워집니다(체험은 72시간 동안 1회). <a href="/pricing">요금표 보기 →</a>
                    </p>
                  </section>

                  <section className="fd-mypage-card fd-membership-card">
                    <h3 style={{ marginBottom: 14 }}>결제 · 카드</h3>
                    <dl className="fd-membership-dl">
                      <div><dt>상태</dt><dd><strong>{statusLabel}</strong></dd></div>
                      <div><dt>등록 카드</dt><dd>{member.cardHint ? <strong>{member.cardHint}</strong> : "미등록"}</dd></div>
                      {(trialActive || isSubscribed) && (
                        <div>
                          <dt>다음 결제</dt>
                          <dd>
                            {member.cancelAtPeriodEnd
                              ? "자동결제 중단됨 (남은 기간 후 종료)"
                              : member.autoRenew && nextPlan
                              ? `${nextPlan.name} · ${won(nextPlan.price)}/월 자동결제`
                              : "수동 갱신"}
                          </dd>
                        </div>
                      )}
                    </dl>

                    {member.lastBillingError && (
                      <p className="fd-form-error" style={{ marginTop: 12 }}>
                        최근 자동결제 실패: {member.lastBillingError}
                      </p>
                    )}

                    <div className="fd-membership-actions">
                      {!trialActive && !isSubscribed && member.role !== "admin" ? (
                        <a className="fd-button small" href={`/pricing/checkout?plan=basic&mode=${member.trialUsed ? "paid" : "trial"}`}>
                          <CreditCard size={15} /> {member.trialUsed ? "멤버십 시작하기" : "카드 등록 · 3일 무료 체험"}
                        </a>
                      ) : (
                        <a className="fd-button small" href="/pricing"><CreditCard size={15} /> 요금제 변경·보기</a>
                      )}
                      <a className="fd-button small outline" href="/studio">상세페이지 스튜디오</a>
                      {(trialActive || (isSubscribed && member.plan && member.plan !== "single")) && !member.cancelAtPeriodEnd && (
                        <button type="button" className="fd-button small outline" disabled={manageBusy} onClick={() => void cancelSub()}>
                          {trialActive ? "체험 해지 (자동전환 취소)" : "구독 해지 예약"}
                        </button>
                      )}
                      {member.cancelAtPeriodEnd && member.cardHint && (trialActive || isSubscribed) && (
                        <button type="button" className="fd-button small outline" disabled={manageBusy} onClick={() => void resumeSub()}>
                          해지 예약 철회
                        </button>
                      )}
                    </div>

                    <details className="fd-membership-history">
                      <summary>결제 내역 · 최근 {purchases.length}건</summary>
                      {purchases.length ? (
                        <div className="fd-membership-history-list">
                          {purchases.slice(0, 10).map(p => {
                            const pl = plans.find(x => x.id === p.plan);
                            return (
                              <div key={p.id} className="fd-membership-history-row">
                                <span>{new Date(p.createdAt).toLocaleDateString("ko-KR")}</span>
                                <strong>{pl ? pl.name : p.plan}</strong>
                                <span>{won(p.amount)}</span>
                                <span className={`fd-status ${p.status === "paid" ? "approved" : ""}`}>
                                  {p.status === "paid" ? "결제 완료" : p.status === "cancelled" ? "취소" : "대기"}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="fd-caption" style={{ margin: "10px 0 0" }}>아직 결제 내역이 없습니다.</p>
                      )}
                    </details>
                  </section>
                </div>
              );
            })()}

            {tab === "integrations" && showIntegrations && (
              <section className="fd-mypage-card">
                <div className="fd-between" style={{ alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 6 }}>
                  <h3 style={{ margin: 0 }}>판매 채널 연동 관리</h3>
                  <button
                    type="button"
                    className="fd-button small outline"
                    onClick={() => setGuideOpen(true)}
                  >
                    연동 가이드북 보기
                  </button>
                </div>
                <p className="fd-caption" style={{ marginBottom: 16 }}>
                  오픈마켓(쿠팡·스마트스토어·11번가·토스쇼핑) API 키를 등록해 계정별로 안전하게 저장할 수 있습니다. <b>연결하기</b>를 누르면 단계별 안내와 고정 IP 복사 버튼이 표시됩니다.
                </p>
                <div className="fd-mypage-grid">
                  {CHANNELS_META.map(ch => {
                    const saved = integrations.find(i => i.channel === ch.id);
                    const isLive = true;
                    return (
                      <div key={ch.id} style={{ gap: 8 }}>
                        <div className="fd-between">
                          <small>{ch.label}</small>
                          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                            {!isLive && !saved?.configured && (
                              <span className="fd-caption" style={{ fontSize: 11, color: "#7a857e" }}>키 사전 등록</span>
                            )}
                            <span className={`fd-status ${saved?.configured ? "approved" : ""}`}>
                              {saved?.configured ? `연동됨 (${saved.apiKeyHint})` : "미연결"}
                            </span>
                          </div>
                        </div>
                        <strong>{ch.desc}</strong>
                        <div style={{ display: "flex", gap: 8, marginTop: 4, alignItems: "center", flexWrap: "wrap" }}>
                          <button type="button" className="fd-button small outline" onClick={() => setEditingChannel(ch.id)}>
                            {saved?.configured ? "키 변경" : "연결하기"}
                          </button>
                          {saved?.configured && (
                            <button
                              type="button"
                              className="fd-button small outline"
                              disabled={testingChannel === ch.id}
                              onClick={async () => {
                                setTestingChannel(ch.id);
                                try {
                                  const urlMap: Record<ChannelId, string> = {
                                    coupang: "/api/channels/coupang/orders",
                                    toss: "/api/channels/toss/orders",
                                    "11st": "/api/channels/11st/orders",
                                    smartstore: "/api/channels/smartstore/orders",
                                  };
                                  const r = await fetch(urlMap[ch.id], { cache: "no-store" });
                                  const d = await r.json();
                                  if (!r.ok) throw new Error(d.error || "연동 테스트에 실패했습니다.");
                                  const count = Array.isArray(d.orders) ? d.orders.length : 0;
                                  setToast(`${ch.label} 연결 성공 · ${d.range?.start || ""} ~ ${d.range?.end || ""} 주문 ${count}건 확인`);
                                } catch (e) {
                                  setToast(e instanceof Error ? e.message : `${ch.label} 연동 테스트에 실패했습니다.`);
                                } finally {
                                  setTestingChannel(null);
                                }
                              }}
                            >
                              {testingChannel === ch.id ? "확인 중..." : "연동 테스트"}
                            </button>
                          )}
                          {saved?.configured && (
                            <button type="button" className="fd-text-link" disabled={savingChannel} onClick={async () => {
                              setSavingChannel(true);
                              try {
                                const r = await fetch("/api/commerce", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "saveChannelIntegration", channel: ch.id, clearKey: true }) });
                                const d = await r.json();
                                if (!r.ok) throw new Error(d.error);
                                setIntegrations(d.channelIntegrations || []);
                                setToast(`${ch.label} 연동을 해제했습니다.`);
                              } catch (e) { setToast(e instanceof Error ? e.message : "해제하지 못했습니다."); }
                              finally { setSavingChannel(false); }
                            }}>해제</button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                {editingChannel && (
                  <ChannelIntegrationModal
                    channelId={editingChannel}
                    saved={integrations.find(i => i.channel === editingChannel)}
                    staticIps={coupangStaticIps}
                    onClose={() => setEditingChannel(null)}
                    onSaved={setIntegrations}
                    onToast={setToast}
                  />
                )}
                {guideOpen && (
                  <ChannelGuideModal
                    staticIps={coupangStaticIps}
                    onClose={() => setGuideOpen(false)}
                  />
                )}
                <div style={{ marginTop: 18, display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <a className="fd-button small" href="/orders/input">엑셀 주문입력 바로가기</a>
                  <a className="fd-button small outline" href="/orders?tab=channels">채널 주문으로 돌아가기</a>
                </div>
              </section>
            )}
          </div>
        )}
      </PortalSidebarLayout>
      {walletModal && (
        <div className="fd-dialog-backdrop" onClick={e => { if (!walletBusy && e.target === e.currentTarget) setWalletModal(null); }}>
          <section className="fd-dialog" role="dialog" aria-modal="true" style={{ maxWidth: 420 }}>
            <div className="fd-dialog-head">
              <h2>{walletModal === "charge" ? "예치금 충전 신청" : "예치금 환불 신청"}</h2>
              <button type="button" className="fd-icon" onClick={() => !walletBusy && setWalletModal(null)}>×</button>
            </div>
            <form className="fd-form" onSubmit={e => { e.preventDefault(); void submitWalletRequest(); }}>
              <label>신청 금액 (원)<input type="text" inputMode="numeric" required placeholder="예: 100,000" value={walletAmount ? Number(walletAmount).toLocaleString("ko-KR") : ""} onChange={e => { const digits = e.target.value.replace(/[^0-9]/g, ""); if (digits.length <= 9) setWalletAmount(digits); }} /></label>
              <label>{walletModal === "charge" ? "입금자명" : "환불 계좌 (은행 / 계좌번호 / 예금주)"}<input required maxLength={120} placeholder={walletModal === "charge" ? "예: 홍길동" : "예: 국민 123-456-7890 홍길동"} value={walletExtra} onChange={e => setWalletExtra(e.target.value)} /></label>
              <p className="fd-caption" style={{ margin: 0 }}>{walletModal === "charge" ? "충전 신청 후 운영자 입금 확인이 완료되면 예치금 잔액에 반영됩니다." : `현재 보유 예치금: ${won(depositBalance)}`}</p>
              {walletModal === "charge" && paymentReady && (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <button
                    type="button"
                    className="fd-button"
                    disabled={walletBusy || Number(walletAmount) < 1000}
                    onClick={async () => {
                      setWalletBusy(true);
                      try {
                        await startTossPayment({ kind: "wallet", method: "카드", amount: Number(walletAmount) });
                      } catch (err) {
                        setToast(err instanceof Error ? err.message : "결제창을 열지 못했습니다.");
                      } finally {
                        setWalletBusy(false);
                      }
                    }}
                  >
                    신용카드 충전
                  </button>
                  <button
                    type="button"
                    className="fd-button outline"
                    disabled={walletBusy || Number(walletAmount) < 1000}
                    onClick={async () => {
                      setWalletBusy(true);
                      try {
                        await startTossPayment({ kind: "wallet", method: "가상계좌", amount: Number(walletAmount) });
                      } catch (err) {
                        setToast(err instanceof Error ? err.message : "가상계좌 발급을 열지 못했습니다.");
                      } finally {
                        setWalletBusy(false);
                      }
                    }}
                  >
                    가상계좌 충전
                  </button>
                </div>
              )}
              <button type="submit" className="fd-button" disabled={walletBusy}>{walletBusy ? "접수 중..." : walletModal === "charge" ? "무통장 충전 신청하기" : "환불 신청하기"}</button>
            </form>
          </section>
        </div>
      )}
      {toast && <div className="fd-toast" role="status"><Check size={17} />{toast}</div>}
      <ServiceFooter />
    </div>
  );
}
