"use client";

import { useEffect, useRef, useState, type FormEvent, type MouseEventHandler } from "react";
import { Bell, ChevronDown, Menu, Mic, Search, ShoppingBag, User, X } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { onCartChange, readCart } from "@/lib/cart-store";
import { supplyCategories, type Member, type Notice } from "@/lib/commerce";
import "@/app/commerce.css";

type SpeechRecognitionInstance = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionInstance;
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
};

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
  const [voiceMode, setVoiceMode] = useState<"idle" | "speech" | "recording" | "processing">("idle");
  const [voiceNotice, setVoiceNotice] = useState("");
  const [localNoticesOpen, setLocalNoticesOpen] = useState(false);
  const [localNotices, setLocalNotices] = useState<Notice[]>([]);
  const [localNoticesLoaded, setLocalNoticesLoaded] = useState(false);
  const [localUnread, setLocalUnread] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recordTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const sync = () => setCartCount(readCart().length);
    sync();
    return onCartChange(sync);
  }, []);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if (recordTimerRef.current) window.clearTimeout(recordTimerRef.current);
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        recorderRef.current.stop();
      }
      streamRef.current?.getTracks().forEach(t => t.stop());
    };
  }, []);

  function navigateToCatalog(queryText: string, cat = searchCategory) {
    const params = new URLSearchParams();
    if (cat && cat !== "전체") params.set("category", cat);
    const trimmed = queryText.trim();
    if (trimmed) params.set("q", trimmed);
    const qs = params.toString();
    window.location.assign(qs ? `/catalog?${qs}` : "/catalog");
  }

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
    navigateToCatalog(searchQuery);
  }

  function stopVoiceSession() {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    if (recordTimerRef.current) {
      window.clearTimeout(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    } else {
      streamRef.current?.getTracks().forEach(t => t.stop());
      streamRef.current = null;
      setVoiceMode("idle");
    }
  }

  async function startGeminiAudioFallback() {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setVoiceNotice("이 브라우저에서는 마이크 음성 검색을 지원하지 않습니다.");
      setVoiceMode("idle");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const chunks: BlobPart[] = [];
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      setVoiceMode("recording");
      setVoiceNotice("");

      recorder.ondataavailable = event => {
        if (event.data.size > 0) chunks.push(event.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        streamRef.current = null;
        recorderRef.current = null;
        if (!chunks.length) {
          setVoiceMode("idle");
          return;
        }
        setVoiceMode("processing");
        try {
          const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
          const form = new FormData();
          form.append("audio", blob, "voice.webm");
          const res = await fetch("/api/voice-search", { method: "POST", body: form });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "음성을 인식하지 못했습니다.");
          const recognized = String(data.text || "").trim();
          if (!recognized) {
            setVoiceNotice("음성을 알아듣지 못했습니다. 다시 말씀해 주세요.");
            setVoiceMode("idle");
            return;
          }
          setSearchQuery(recognized);
          setVoiceMode("idle");
          navigateToCatalog(recognized);
        } catch (err) {
          setVoiceNotice(
            err instanceof Error ? err.message : "AI 음성 검색 중 오류가 발생했습니다."
          );
          setVoiceMode("idle");
        }
      };

      recorder.start();
      recordTimerRef.current = window.setTimeout(() => {
        if (recorder.state !== "inactive") recorder.stop();
      }, 5000);
    } catch {
      setVoiceNotice("마이크 권한을 허용해 주세요.");
      setVoiceMode("idle");
    }
  }

  function toggleVoiceSearch() {
    setVoiceNotice("");
    if (voiceMode !== "idle") {
      stopVoiceSession();
      return;
    }

    const w = window as SpeechWindow;
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      void startGeminiAudioFallback();
      return;
    }

    const recognition = new SR();
    recognition.lang = "ko-KR";
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognitionRef.current = recognition;
    setVoiceMode("speech");

    let resolvedFinal = false;

    recognition.onresult = event => {
      let transcript = "";
      let isFinal = false;
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
        if (event.results[i].isFinal) isFinal = true;
      }
      const clean = transcript.trim();
      if (clean) setSearchQuery(clean);
      if (isFinal && clean) {
        resolvedFinal = true;
        recognition.stop();
        setVoiceMode("idle");
        navigateToCatalog(clean);
      }
    };

    recognition.onerror = event => {
      recognitionRef.current = null;
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        setVoiceNotice("마이크 권한을 허용해 주세요.");
        setVoiceMode("idle");
        return;
      }
      if (event.error === "network" || event.error === "audio-capture" || event.error === "no-speech") {
        void startGeminiAudioFallback();
        return;
      }
      setVoiceMode("idle");
    };

    recognition.onend = () => {
      recognitionRef.current = null;
      if (!resolvedFinal) {
        setVoiceMode(prev => (prev === "speech" ? "idle" : prev));
      }
    };

    try {
      recognition.start();
    } catch {
      void startGeminiAudioFallback();
    }
  }

  const listening = voiceMode === "speech" || voiceMode === "recording";
  const showUnread = unread || localUnread;

  async function toggleLocalNotices() {
    const next = !localNoticesOpen;
    setLocalNoticesOpen(next);
    if (!next) return;
    try {
      const r = await fetch("/api/commerce", { cache: "no-store" });
      const d = await r.json();
      if (Array.isArray(d.notices)) {
        setLocalNotices(d.notices);
        setLocalUnread(false);
      }
      setLocalNoticesLoaded(true);
      void fetch("/api/commerce", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "readNotices" }),
      });
    } catch {
      setLocalNoticesLoaded(true);
    }
  }

  return (
    <div className="fd-app fd-service-shell">
      <div className="fd-topline">
        <div className="fd-topline-message">
          산지의 신선함이, 가장 어울리는 이야기로 닿습니다.<span>SANJIHOOK · FRESH ORIGIN, NATURALLY CONNECTED</span>
        </div>
        <div className="fd-top-account" role="group" aria-label="로그인 계정">
          {member && (
            <>
              <button
                type="button"
                className="fd-top-notice-btn"
                aria-label="알림"
                onClick={onNotices ?? (() => void toggleLocalNotices())}
              >
                <Bell size={14} />
                <span className="fd-top-notice-tooltip" aria-hidden="true">알림</span>
                {showUnread && <em className="fd-top-notice-dot" aria-label="읽지 않은 알림" />}
              </button>
              <i aria-hidden="true" />
            </>
          )}
          {member ? (
            <>
              <strong title={member.name === "열매담" ? "산지훅" : member.name}>
                {member.name === "열매담" ? "산지훅" : member.name}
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
          <i aria-hidden="true" />
          <a href="/supplier" onClick={onNavigate}>
            판매자 입점
          </a>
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

          <div className="fd-header-search-wrap">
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
                placeholder={
                  voiceMode === "recording"
                    ? "말씀해 주세요... (다시 누르면 검색)"
                    : voiceMode === "speech"
                    ? "듣고 있습니다..."
                    : voiceMode === "processing"
                    ? "AI가 음성을 인식하고 있습니다..."
                    : "찾고 싶은 상품을 검색해보세요!"
                }
                aria-label="공급상품 검색"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
              <button
                type="button"
                className={`fd-mic-btn ${listening ? "listening" : ""} ${
                  voiceMode === "processing" ? "processing" : ""
                }`}
                aria-label="음성으로 상품 검색"
                aria-pressed={listening}
                title={listening ? "음성 인식 중 (클릭 시 종료)" : "음성 검색 (Web + AI)"}
                onClick={toggleVoiceSearch}
              >
                <Mic size={17} />
              </button>
              <button type="submit" aria-label="검색">
                <Search size={18} />
              </button>
            </form>
            {voiceNotice && (
              <div className="fd-voice-notice" role="status">
                {voiceNotice}
              </div>
            )}
          </div>

          <div className="fd-header-actions">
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
              산지훅 이야기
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
                  active === "/cart" ||
                  active === "/orders/input" ||
                  active.startsWith("/orders") ||
                  active.startsWith("/supplier")
                    ? "active"
                    : ""
                }
                aria-expanded={openMenu === "orders"}
                onClick={() => setOpenMenu(openMenu === "orders" ? null : "orders")}
              >
                주문관리 <ChevronDown size={13} />
              </button>
              <div className={`fd-nav-dropdown ${openMenu === "orders" ? "open" : ""}`}>
                {member?.role === "supplier" ? (
                  <>
                    <a href="/supplier?tab=overview" onClick={onNavigate}>
                      대시보드
                    </a>
                    <a href="/supplier?tab=products" onClick={onNavigate}>
                      상품 관리
                    </a>
                    <a href="/supplier?tab=orders" onClick={onNavigate}>
                      주문·배송 관리
                    </a>
                    <a href="/supplier?tab=claims" onClick={onNavigate}>
                      문제 접수
                    </a>
                    <a href="/supplier?tab=settlements" onClick={onNavigate}>
                      정산 내역
                    </a>
                  </>
                ) : member?.role === "admin" ? (
                  <>
                    <div style={{ padding: "6px 12px 2px", fontSize: 11, fontWeight: 700, color: "#6c7b72" }}>
                      셀러 주문관리
                    </div>
                    <a href="/orders/input" onClick={onNavigate}>
                      주문입력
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
                    <div style={{ margin: "6px 8px 2px", borderTop: "1px solid #e7ece3", paddingTop: 6, paddingLeft: 4, fontSize: 11, fontWeight: 700, color: "#6c7b72" }}>
                      농가 주문관리
                    </div>
                    <a href="/supplier?tab=overview" onClick={onNavigate}>
                      대시보드
                    </a>
                    <a href="/supplier?tab=products" onClick={onNavigate}>
                      상품 관리
                    </a>
                    <a href="/supplier?tab=orders" onClick={onNavigate}>
                      주문·배송 관리
                    </a>
                    <a href="/supplier?tab=claims" onClick={onNavigate}>
                      문제 접수
                    </a>
                  </>
                ) : (
                  <>
                    <a href="/orders/input" onClick={onNavigate}>
                      주문입력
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
                  </>
                )}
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
      {!onNotices && localNoticesOpen && (
        <aside className="fd-notices" aria-label="알림">
          <div className="fd-between">
            <h3>알림</h3>
            <button
              type="button"
              className="fd-icon"
              onClick={() => setLocalNoticesOpen(false)}
              aria-label="알림 닫기"
            >
              <X size={18} />
            </button>
          </div>
          {!localNoticesLoaded ? (
            <p>불러오는 중...</p>
          ) : localNotices.length ? (
            localNotices.map(n => (
              <article key={n.id}>
                <strong>{n.title}</strong>
                <p>{n.body}</p>
                <small>{new Date(n.createdAt).toLocaleString("ko-KR")}</small>
              </article>
            ))
          ) : (
            <p>새로운 알림이 없습니다.</p>
          )}
        </aside>
      )}
    </div>
  );
}
