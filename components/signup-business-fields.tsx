"use client";
import { useEffect, useState, type DragEvent } from "react";
import { CheckCircle2, LoaderCircle, Search, Upload, X } from "lucide-react";
import { supplierBusinessTypes } from "@/lib/commerce";
import { formatBusinessNumber, formatPhoneNumber } from "@/lib/business-verify";

declare global {
  interface Window {
    daum?: {
      Postcode: new (options: {
        oncomplete: (data: {
          zonecode: string;
          roadAddress: string;
          jibunAddress: string;
          buildingName?: string;
          sido?: string;
        }) => void;
      }) => { open: () => void };
    };
  }
}

let postcodePromise: Promise<void> | null = null;
function loadDaumPostcode(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject();
  if (window.daum?.Postcode) return Promise.resolve();
  if (!postcodePromise) {
    postcodePromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://t1.daumcdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js";
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        postcodePromise = null;
        reject(new Error("주소 검색 스크립트를 불러오지 못했습니다."));
      };
      document.head.appendChild(script);
    });
  }
  return postcodePromise;
}

const DOMAIN_OPTIONS = ["naver.com", "gmail.com", "daum.net", "kakao.com", "nate.com", "hanmail.net"];
const REFERRAL_SOURCES = ["광고", "인터넷 검색", "지인·거래처 소개", "기타"];

export function SignupBusinessFields({
  role,
  loginEmail,
  onValidityChange,
}: {
  role: "seller" | "supplier";
  loginEmail: string;
  onValidityChange?: (valid: boolean) => void;
}) {
  const [certFile, setCertFile] = useState<string>("");
  const [certError, setCertError] = useState("");
  const [dragging, setDragging] = useState(false);

  const [businessNumber, setBusinessNumber] = useState("");
  const [representative, setRepresentative] = useState("");
  const [openingDate, setOpeningDate] = useState("");
  const [verifyingBiz, setVerifyingBiz] = useState(false);
  const [bizVerified, setBizVerified] = useState(false);
  const [bizVerifyMsg, setBizVerifyMsg] = useState("");

  const [zipCode, setZipCode] = useState("");
  const [baseAddress, setBaseAddress] = useState("");
  const [detailAddress, setDetailAddress] = useState("");

  const [phone, setPhone] = useState("");
  const [tel, setTel] = useState("");
  const [fax, setFax] = useState("");

  const [orderLocal, setOrderLocal] = useState("");
  const [orderDomain, setOrderDomain] = useState("");
  const [sameSettlementEmail, setSameSettlementEmail] = useState(true);
  const [settlementLocal, setSettlementLocal] = useState("");
  const [settlementDomain, setSettlementDomain] = useState("");

  const [referralCode, setReferralCode] = useState(() =>
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("code") || ""
      : ""
  );
  const [referralSource, setReferralSource] = useState("");

  const [agreeTerms, setAgreeTerms] = useState(false);
  const [agreePrivacy, setAgreePrivacy] = useState(false);
  const [agreeMarketing, setAgreeMarketing] = useState(false);

  useEffect(() => {
    onValidityChange?.(agreeTerms && agreePrivacy);
  }, [agreeTerms, agreePrivacy, onValidityChange]);

  const orderEmail =
    orderLocal && orderDomain
      ? `${orderLocal.trim()}@${orderDomain.trim()}`
      : loginEmail.trim();
  const settlementEmail = sameSettlementEmail
    ? orderEmail
    : settlementLocal && settlementDomain
    ? `${settlementLocal.trim()}@${settlementDomain.trim()}`
    : orderEmail;

  const fullAddress = [zipCode ? `[${zipCode}]` : "", baseAddress, detailAddress]
    .filter(Boolean)
    .join(" ");

  function handleCertFile(file?: File) {
    if (!file) return;
    setCertError("");
    if (file.size > 1_000_000) {
      setCertError("사업자등록증 파일은 1MB 이하로 올려주세요.");
      return;
    }
    if (!/^(image\/(jpeg|png|webp|gif|bmp)|application\/pdf)$/i.test(file.type)) {
      setCertError("JPG, PNG, WEBP, GIF, BMP 또는 PDF 파일만 지원합니다.");
      return;
    }
    setCertFile(file.name);
  }

  function handleDrop(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setDragging(false);
    handleCertFile(e.dataTransfer.files?.[0]);
  }

  async function verifyBusiness() {
    if (!businessNumber.trim()) {
      setBizVerified(false);
      setBizVerifyMsg("사업자등록번호를 먼저 입력해주세요.");
      return;
    }
    setVerifyingBiz(true);
    setBizVerifyMsg("");
    try {
      const res = await fetch("/api/business/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessNumber,
          representative,
          openingDate,
        }),
      });
      const data = await res.json();
      setBizVerified(Boolean(data.verified));
      setBizVerifyMsg(data.message || "사업자 확인을 완료했습니다.");
    } catch {
      setBizVerified(false);
      setBizVerifyMsg("사업자 진위확인 요청 중 오류가 발생했습니다.");
    } finally {
      setVerifyingBiz(false);
    }
  }

  async function openAddressSearch() {
    try {
      await loadDaumPostcode();
      if (!window.daum?.Postcode) return;
      new window.daum.Postcode({
        oncomplete: data => {
          setZipCode(data.zonecode);
          setBaseAddress(data.roadAddress || data.jibunAddress);
        },
      }).open();
    } catch {
      setBizVerifyMsg("주소 검색 창을 열지 못했습니다. 직접 입력해주세요.");
    }
  }

  const allAgreed = agreeTerms && agreePrivacy && agreeMarketing;

  return (
    <div className="fd-signup-sections">
      <div className="fd-signup-block">
        <div className="fd-signup-block-title">사업자 정보</div>

        <label
          className={`fd-cert-dropzone ${dragging ? "dragging" : ""} ${certFile ? "has-file" : ""}`}
          onDragOver={e => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
        >
          <input
            type="file"
            accept=".jpg,.jpeg,.png,.webp,.gif,.bmp,.pdf"
            hidden
            onChange={e => handleCertFile(e.target.files?.[0])}
          />
          <Upload size={20} />
          {certFile ? (
            <div className="fd-cert-file">
              <strong>{certFile}</strong>
              <button
                type="button"
                aria-label="첨부 파일 제거"
                onClick={e => {
                  e.preventDefault();
                  setCertFile("");
                }}
              >
                <X size={14} />
              </button>
            </div>
          ) : (
            <>
              <strong>사업자등록증을 드래그하거나 클릭해서 첨부하세요</strong>
              <small>JPG, PNG, WEBP, GIF, BMP, PDF (1MB 이하) 지원</small>
            </>
          )}
        </label>
        {certError && <p className="fd-form-error" style={{ margin: 0 }}>{certError}</p>}

        <label>
          업체명 *
          <input name="name" required maxLength={60} autoComplete="organization" placeholder="예: 산지록 농장" />
          <small className="fd-caption" style={{ margin: 0 }}>
            사업자등록증의 상호와 다르면 직접 수정해주세요.
          </small>
        </label>

        <div className="fd-form-row">
          <label>
            업체 유형
            <select name="businessType" defaultValue="">
              <option value="">선택해주세요</option>
              {Object.entries(supplierBusinessTypes).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            브랜드명 (선택)
            <input name="brandName" maxLength={60} placeholder="예: 산지록" />
          </label>
        </div>

        <div className="fd-form-row">
          <label>
            사업자등록번호 *
            <input
              name="businessNumber"
              maxLength={12}
              inputMode="numeric"
              placeholder="예: 320-26-01752"
              value={businessNumber}
              onChange={e => {
                setBusinessNumber(formatBusinessNumber(e.target.value));
                setBizVerified(false);
              }}
            />
          </label>
          <label>
            대표자명 *
            <input
              name="representative"
              maxLength={60}
              autoComplete="name"
              placeholder="예: 김재영"
              value={representative}
              onChange={e => {
                setRepresentative(e.target.value);
                setBizVerified(false);
              }}
            />
          </label>
        </div>

        <div className="fd-form-row fd-biz-verify-row">
          <label>
            개업일자 *
            <input
              name="openingDate"
              type="date"
              value={openingDate}
              onChange={e => {
                setOpeningDate(e.target.value);
                setBizVerified(false);
              }}
            />
          </label>
          <div className="fd-biz-verify-btn-wrap">
            <button
              type="button"
              className="fd-button small outline"
              disabled={verifyingBiz || !businessNumber.trim()}
              onClick={() => void verifyBusiness()}
            >
              {verifyingBiz ? (
                <>
                  <LoaderCircle size={14} className="spin" /> 확인 중...
                </>
              ) : (
                <>
                  <CheckCircle2 size={14} /> 사업자 진위확인
                </>
              )}
            </button>
          </div>
        </div>

        {bizVerifyMsg && (
          <div className={`fd-verify-msg ${bizVerified ? "ok" : "warn"}`}>
            {bizVerifyMsg}
          </div>
        )}
        <input type="hidden" name="businessVerified" value={String(bizVerified)} />
      </div>

      <div className="fd-signup-block">
        <div className="fd-signup-block-title">주소 및 연락처</div>

        <div className="fd-address-group">
          <span>사업장 주소</span>
          <div className="fd-zip-row">
            <input
              name="zipCode"
              readOnly
              placeholder="우편번호"
              value={zipCode}
              style={{ maxWidth: 130 }}
            />
            <button
              type="button"
              className="fd-button small"
              onClick={() => void openAddressSearch()}
            >
              <Search size={14} /> 주소검색
            </button>
          </div>
          <input
            placeholder="주소검색을 이용하거나 직접 입력해주세요"
            value={baseAddress}
            onChange={e => setBaseAddress(e.target.value)}
          />
          <input
            name="detailAddress"
            maxLength={200}
            placeholder="상세주소 입력 (예: 2층 202호)"
            value={detailAddress}
            onChange={e => setDetailAddress(e.target.value)}
          />
          <input type="hidden" name="address" value={fullAddress} />
        </div>

        <label>
          업태/종목 (선택)
          <input
            name="businessCategory"
            maxLength={100}
            placeholder="예: 도매 및 소매업 / 전자상거래 소매업"
          />
        </label>

        <div className="fd-form-row">
          <label>
            전화번호 (선택)
            <input
              name="tel"
              type="tel"
              maxLength={30}
              placeholder="예: 02-0000-0000"
              value={tel}
              onChange={e => setTel(formatPhoneNumber(e.target.value))}
            />
          </label>
          <label>
            휴대폰
            <input
              name="phone"
              type="tel"
              maxLength={30}
              autoComplete="tel"
              placeholder="예: 010-0000-0000"
              value={phone}
              onChange={e => setPhone(formatPhoneNumber(e.target.value))}
            />
          </label>
        </div>

        <div className="fd-form-row">
          <label>
            팩스 (선택)
            <input
              name="fax"
              type="tel"
              maxLength={30}
              placeholder="예: 02-0000-0000"
              value={fax}
              onChange={e => setFax(formatPhoneNumber(e.target.value))}
            />
          </label>
          {role === "supplier" ? (
            <label>
              주요 취급 품목
              <input name="mainProducts" maxLength={300} placeholder="예: 사과, 감귤, 샤인머스캣" />
            </label>
          ) : (
            <div />
          )}
        </div>
      </div>

      <div className="fd-signup-block">
        <div className="fd-signup-block-title">이메일</div>

        <div className="fd-email-split">
          <span className="fd-field-label">발주 이메일</span>
          <div className="fd-email-split-row">
            <input
              placeholder="이메일 아이디"
              value={orderLocal}
              onChange={e => setOrderLocal(e.target.value)}
            />
            <span>@</span>
            <input
              placeholder="도메인 입력"
              value={orderDomain}
              onChange={e => setOrderDomain(e.target.value)}
            />
            <select
              aria-label="발주 이메일 도메인 선택"
              value={DOMAIN_OPTIONS.includes(orderDomain) ? orderDomain : ""}
              onChange={e => {
                if (e.target.value) setOrderDomain(e.target.value);
              }}
            >
              <option value="">직접입력</option>
              {DOMAIN_OPTIONS.map(d => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <small className="fd-caption" style={{ margin: 0 }}>
            비워두면 로그인 이메일을 사용하며, 가입 완료 시 무료 이메일 인증 링크가 발송됩니다.
          </small>
          <input type="hidden" name="orderEmail" value={orderEmail} />
        </div>

        <div className="fd-email-split">
          <div className="fd-between">
            <span className="fd-field-label">정산 이메일</span>
            <label className="fd-inline-check">
              <input
                type="checkbox"
                checked={sameSettlementEmail}
                onChange={e => setSameSettlementEmail(e.target.checked)}
              />
              <span>발주 이메일과 동일</span>
            </label>
          </div>
          {!sameSettlementEmail && (
            <div className="fd-email-split-row">
              <input
                placeholder="이메일 아이디"
                value={settlementLocal}
                onChange={e => setSettlementLocal(e.target.value)}
              />
              <span>@</span>
              <input
                placeholder="도메인 입력"
                value={settlementDomain}
                onChange={e => setSettlementDomain(e.target.value)}
              />
              <select
                aria-label="정산 이메일 도메인 선택"
                value={DOMAIN_OPTIONS.includes(settlementDomain) ? settlementDomain : ""}
                onChange={e => {
                  if (e.target.value) setSettlementDomain(e.target.value);
                }}
              >
                <option value="">직접입력</option>
                {DOMAIN_OPTIONS.map(d => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          )}
          <input type="hidden" name="settlementEmail" value={settlementEmail} />
        </div>
      </div>

      <div className="fd-signup-block">
        <label>
          추천 코드 (선택)
          <input
            name="referralCode"
            maxLength={40}
            placeholder="추천인/이벤트 코드 (있으면 입력)"
            value={referralCode}
            onChange={e => setReferralCode(e.target.value)}
          />
          <small className="fd-caption" style={{ margin: 0 }}>
            추천 코드는 회원가입 시에만 입력 가능하며, 가입 완료 후에는 추가 등록이 불가합니다.
          </small>
        </label>

        <div className="fd-referral-source">
          <span className="fd-field-label">어떻게 알고 오셨나요? (선택)</span>
          <div className="fd-source-pills">
            {REFERRAL_SOURCES.map(src => (
              <button
                key={src}
                type="button"
                className={referralSource === src ? "active" : ""}
                onClick={() => setReferralSource(referralSource === src ? "" : src)}
              >
                {src}
              </button>
            ))}
          </div>
          <input type="hidden" name="referralSource" value={referralSource} />
        </div>
      </div>

      <div className="fd-signup-agreements">
        <label className="fd-agree-all">
          <input
            type="checkbox"
            checked={allAgreed}
            onChange={e => {
              const checked = e.target.checked;
              setAgreeTerms(checked);
              setAgreePrivacy(checked);
              setAgreeMarketing(checked);
            }}
          />
          <strong>전체 동의</strong>
          <span>(선택 항목 포함)</span>
        </label>
        <div className="fd-agree-item">
          <label>
            <input
              type="checkbox"
              checked={agreeTerms}
              onChange={e => setAgreeTerms(e.target.checked)}
            />
            <span>[필수] 이용약관에 동의합니다.</span>
          </label>
          <a href="/terms" target="_blank" rel="noreferrer">
            자세히
          </a>
        </div>
        <div className="fd-agree-item">
          <label>
            <input
              type="checkbox"
              checked={agreePrivacy}
              onChange={e => setAgreePrivacy(e.target.checked)}
            />
            <span>[필수] 개인정보 수집 및 이용에 동의합니다.</span>
          </label>
          <a href="/privacy" target="_blank" rel="noreferrer">
            자세히
          </a>
        </div>
        <div className="fd-agree-item">
          <label>
            <input
              type="checkbox"
              checked={agreeMarketing}
              onChange={e => setAgreeMarketing(e.target.checked)}
            />
            <span>[선택] 마케팅 활용 및 광고성 정보 수신에 동의합니다.</span>
          </label>
        </div>
        <input type="hidden" name="marketingAgreed" value={String(agreeMarketing)} />
      </div>
    </div>
  );
}
