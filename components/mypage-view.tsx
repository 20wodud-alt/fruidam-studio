"use client";
import { useEffect, useState } from "react";
import { ArrowRight, Check, Copy, CreditCard, Link2, Package, ShieldCheck, Store, User } from "lucide-react";
import { ServiceHeader } from "@/components/service-header";
import { PortalSidebarLayout } from "@/components/portal-sidebar-layout";
import { orderLabels, plans, subscribed, won, type ChannelId, type Member, type SupplyOrder } from "@/lib/commerce";
import "@/app/commerce.css";

type Tab = "profile" | "orders" | "plan" | "business" | "integrations";
type ChannelInfo = { channel: ChannelId; enabled: boolean; configured: boolean; apiKeyHint: string; vendorId: string; updatedAt: string };
const CHANNELS_META: { id: ChannelId; label: string; desc: string }[] = [
  { id: "coupang", label: "쿠팡 (Wing API)", desc: "발주서 자동 수집 및 송장 등록 연동" },
  { id: "smartstore", label: "네이버 스마트스토어", desc: "커머스 API 주문·반품 동기화" },
  { id: "11st", label: "11번가", desc: "오픈마켓 주문 수집 연동" },
  { id: "toss", label: "토스쇼핑", desc: "토스쇼핑 주문 연동" },
];
const ROLE_LABEL: Record<Member["role"], string> = { seller: "셀러", supplier: "공급처", admin: "운영자" };

export function MypageView() {
  const [member, setMember] = useState<Member | null | undefined>(undefined);
  const [orders, setOrders] = useState<SupplyOrder[]>([]);
  const [tab, setTab] = useState<Tab>("profile");
  const [integrations, setIntegrations] = useState<ChannelInfo[]>([]);
  const [editingChannel, setEditingChannel] = useState<ChannelId | null>(null);
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [secretKeyInput, setSecretKeyInput] = useState("");
  const [vendorIdInput, setVendorIdInput] = useState("");
  const [savingChannel, setSavingChannel] = useState(false);
  const [toast, setToast] = useState("");
  const [notifyLocal, setNotifyLocal] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("tab");
    if (q === "orders" || q === "plan" || q === "business" || q === "profile" || q === "integrations") setTab(q);
    void fetch("/api/commerce", { cache: "no-store" })
      .then(r => r.json())
      .then(d => {
        setMember(d.member || null);
        setOrders(Array.isArray(d.orders) ? d.orders : []);
        if (Array.isArray(d.channelIntegrations)) setIntegrations(d.channelIntegrations);
      })
      .catch(() => setMember(null));
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const displayName = member ? (member.name === "열매담" ? "산지록" : member.name) : "";
  const referralCode = member ? member.id.replace(/[^a-zA-Z0-9]/g, "").slice(0, 8).toUpperCase() : "";
  const referralUrl = typeof window !== "undefined" && referralCode ? `${window.location.origin}/login?mode=signup&code=${referralCode}` : "";
  const activePlan = member?.plan ? plans.find(p => p.id === member.plan) : null;
  const isSubscribed = member ? subscribed(member) : false;

  async function copyText(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setToast(`${label}를 복사했습니다.`);
    } catch {
      setToast("클립보드 복사를 지원하지 않는 브라우저입니다.");
    }
  }

  const mypageNavItems = [
    { id: "profile", label: "회원정보", icon: <User size={16} />, active: tab === "profile", onClick: () => setTab("profile") },
    { id: "orders", label: "주문·발주 내역", icon: <Package size={16} />, active: tab === "orders", onClick: () => setTab("orders") },
    { id: "plan", label: "이용권·요금제", icon: <CreditCard size={16} />, active: tab === "plan", onClick: () => setTab("plan") },
    { id: "business", label: "사업자·입점 정보", icon: <Store size={16} />, active: tab === "business", onClick: () => setTab("business") },
    { id: "integrations", label: "연동 관리", icon: <Link2 size={16} />, active: tab === "integrations", onClick: () => setTab("integrations") },
  ];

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
                <span className="fd-eyebrow">MY PAGE · SANJIROK</span>
                <h1 className="fd-page-title">{mypageNavItems.find(i => i.id === tab)?.label || "마이페이지"}</h1>
              </div>
              <a className="fd-button outline" href={member.role === "admin" ? "/admin" : member.role === "supplier" ? "/supplier" : "/seller"}>
                나의 {ROLE_LABEL[member.role]} 공간 <ArrowRight size={16} />
              </a>
            </div>

            {tab === "profile" && (
              <div className="fd-mypage-stack">
                <section className="fd-mypage-card">
                  <h3>계정 정보</h3>
                  <div className="fd-mypage-grid">
                    <div><small>이름 · 업체명</small><strong>{displayName}</strong></div>
                    <div><small>이메일 (아이디)</small><strong>{member.email}</strong></div>
                    <div><small>회원 구분</small><strong>{ROLE_LABEL[member.role]} 계정</strong></div>
                    <div><small>승인 상태</small><strong>{member.approved ? "승인 완료" : "승인 대기"}</strong></div>
                  </div>
                </section>

                <section className="fd-mypage-card">
                  <div className="fd-between">
                    <div>
                      <h3>알림 받기</h3>
                      <p className="fd-caption" style={{ margin: "4px 0 0" }}>산지록의 주문·출고·공지 소식을 브라우저에서 확인합니다.</p>
                    </div>
                    <label className="fd-order-check">
                      <input type="checkbox" checked={notifyLocal} onChange={e => { setNotifyLocal(e.target.checked); setToast(e.target.checked ? "사이트 알림 수신을 켰습니다." : "사이트 알림 수신을 껐습니다."); }} />
                      <span>{notifyLocal ? "켜짐" : "꺼짐"}</span>
                    </label>
                  </div>
                </section>

                <section className="fd-mypage-card">
                  <h3>내 추천 코드</h3>
                  <p className="fd-caption">지인이 아래 링크로 가입하면 추천 코드가 함께 전달됩니다.</p>
                  <div className="fd-mypage-copy-row">
                    <code className="fd-mypage-code">{referralCode}</code>
                    <button type="button" className="fd-button small outline" onClick={() => void copyText(referralCode, "추천 코드")}><Copy size={13} /> 복사</button>
                  </div>
                  <div className="fd-mypage-copy-row">
                    <input readOnly value={referralUrl} aria-label="추천 가입 링크" />
                    <button type="button" className="fd-button small outline" onClick={() => void copyText(referralUrl, "추천 링크")}><Copy size={13} /> 링크 복사</button>
                  </div>
                </section>
              </div>
            )}

            {tab === "orders" && (
              <section className="fd-mypage-card">
                <div className="fd-between" style={{ marginBottom: 14 }}>
                  <h3>최근 주문·발주 내역 ({orders.length}건)</h3>
                  <a className="fd-text-link" href="/cart">장바구니 보기 <ArrowRight size={14} /></a>
                </div>
                {orders.length ? (
                  <div className="fd-orders">
                    {orders.slice(0, 10).map(o => (
                      <article className="fd-order" key={o.id}>
                        <div className="fd-between">
                          <span className={`fd-status ${o.status}`}>{orderLabels[o.status]}</span>
                          <small>{new Date(o.createdAt).toLocaleDateString("ko-KR")} · {o.id.slice(0, 8)}</small>
                        </div>
                        <div className="fd-order-body">
                          <div>
                            <h3>{o.productName}</h3>
                            <p>{o.optionLabel} · {o.quantity}개</p>
                            <small>{o.recipient} · {o.address}</small>
                          </div>
                          <strong>{won(o.amount)}</strong>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="fd-empty">
                    <span><Package size={26} /></span>
                    <h2>주문 내역이 없습니다.</h2>
                    <p>공급상품 둘러보기에서 상품을 주문하거나 장바구니에 담아보세요.</p>
                  </div>
                )}
              </section>
            )}

            {tab === "plan" && (
              <section className="fd-mypage-card">
                <h3>이용권 · 요금제 현황</h3>
                <div className="fd-mypage-grid" style={{ marginTop: 12 }}>
                  <div><small>현재 이용권</small><strong>{activePlan ? activePlan.name : "무료 체험"}</strong></div>
                  <div><small>구독 상태</small><strong>{member.role === "admin" ? "운영자 전체 권한" : isSubscribed ? "구독 이용 중" : "미구독"}</strong></div>
                  <div><small>남은 상세페이지 제작 건수</small><strong>{member.credits}건</strong></div>
                  <div><small>이용 기한</small><strong>{member.periodEnd ? new Date(member.periodEnd).toLocaleDateString("ko-KR") : "가입 후 기본 체험"}</strong></div>
                </div>
                <div style={{ marginTop: 18, display: "flex", gap: 10 }}>
                  <a className="fd-button small" href="/pricing"><CreditCard size={15} /> 요금제 보기</a>
                  <a className="fd-button small outline" href="/studio">상세페이지 스튜디오 열기</a>
                </div>
              </section>
            )}

            {tab === "integrations" && (
              <section className="fd-mypage-card">
                <h3>판매 채널 연동 관리</h3>
                <p className="fd-caption" style={{ marginBottom: 16 }}>나중에 오픈마켓(쿠팡·스마트스토어·11번가·토스쇼핑) API 키를 발급받으시면 이곳에 등록해 계정별로 안전하게 저장할 수 있습니다.</p>
                <div className="fd-mypage-grid">
                  {CHANNELS_META.map(ch => {
                    const saved = integrations.find(i => i.channel === ch.id);
                    const isEditing = editingChannel === ch.id;
                    return (
                      <div key={ch.id} style={{ gap: 8 }}>
                        <div className="fd-between">
                          <small>{ch.label}</small>
                          <span className={`fd-status ${saved?.configured ? "approved" : ""}`}>{saved?.configured ? `연동됨 (${saved.apiKeyHint})` : "미연결"}</span>
                        </div>
                        <strong>{ch.desc}</strong>
                        <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                          <button type="button" className="fd-button small outline" onClick={() => {
                            if (isEditing) { setEditingChannel(null); }
                            else { setEditingChannel(ch.id); setApiKeyInput(""); setSecretKeyInput(""); setVendorIdInput(saved?.vendorId || ""); }
                          }}>
                            {isEditing ? "닫기" : saved?.configured ? "키 변경" : "API 키 등록"}
                          </button>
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
                        {isEditing && (
                          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 8, paddingTop: 10, borderTop: "1px solid var(--fd-line)" }}>
                            <input type="password" placeholder="API Key (필수)" value={apiKeyInput} onChange={e => setApiKeyInput(e.target.value)} style={{ height: 36, padding: "0 10px", borderRadius: 6, border: "1px solid #d5ddd3" }} />
                            <input type="password" placeholder="Secret Key (선택)" value={secretKeyInput} onChange={e => setSecretKeyInput(e.target.value)} style={{ height: 36, padding: "0 10px", borderRadius: 6, border: "1px solid #d5ddd3" }} />
                            <input placeholder="업체/판매자 코드 (선택)" value={vendorIdInput} onChange={e => setVendorIdInput(e.target.value)} style={{ height: 36, padding: "0 10px", borderRadius: 6, border: "1px solid #d5ddd3" }} />
                            <button type="button" className="fd-button small" disabled={savingChannel || !apiKeyInput.trim()} onClick={async () => {
                              setSavingChannel(true);
                              try {
                                const r = await fetch("/api/commerce", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "saveChannelIntegration", channel: ch.id, enabled: true, apiKey: apiKeyInput, secretKey: secretKeyInput, vendorId: vendorIdInput }) });
                                const d = await r.json();
                                if (!r.ok) throw new Error(d.error);
                                setIntegrations(d.channelIntegrations || []);
                                setEditingChannel(null);
                                setToast(`${ch.label} API 키를 저장했습니다.`);
                              } catch (e) { setToast(e instanceof Error ? e.message : "저장하지 못했습니다."); }
                              finally { setSavingChannel(false); }
                            }}>저장하기</button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div style={{ marginTop: 18, display: "flex", gap: 10 }}>
                  <a className="fd-button small" href="/orders/input">엑셀 주문입력 바로가기</a>
                  <a className="fd-button small outline" href="/orders?tab=channels">채널 주문으로 돌아가기</a>
                </div>
              </section>
            )}
            {tab === "business" && (
              <section className="fd-mypage-card">
                <h3>사업자 · 입점 정보</h3>
                {member.supplierApplication ? (
                  <div className="fd-mypage-grid" style={{ marginTop: 12 }}>
                    <div><small>대표자명</small><strong>{member.supplierApplication.representative || "-"}</strong></div>
                    <div><small>연락처</small><strong>{member.supplierApplication.phone || "-"}</strong></div>
                    <div><small>사업자등록번호</small><strong>{member.supplierApplication.businessNumber || "-"}</strong></div>
                    <div><small>주요 취급 품목</small><strong>{member.supplierApplication.mainProducts || "-"}</strong></div>
                    <div style={{ gridColumn: "1 / -1" }}><small>사업장 주소</small><strong>{member.supplierApplication.address || "-"}</strong></div>
                  </div>
                ) : (
                  <div className="fd-empty" style={{ padding: "28px 16px" }}>
                    <span><ShieldCheck size={24} /></span>
                    <h2>등록된 사업자 정보가 없습니다.</h2>
                    <p>농가·직매장 입점 신청 시 입력한 사업자 정보가 이곳에 표시됩니다.</p>
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </PortalSidebarLayout>
      {toast && <div className="fd-toast" role="status"><Check size={17} />{toast}</div>}
    </div>
  );
}
