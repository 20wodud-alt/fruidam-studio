"use client";
/* eslint-disable @next/next/no-img-element */
import { useRef, useState, type FormEvent } from "react";
import { ChevronDown, ChevronUp, ClipboardList, Download, Search, ShoppingBag } from "lucide-react";
import { addToCart } from "@/lib/cart-store";
import { optionName, supplyImages, won, type Member, type SupplyProduct } from "@/lib/commerce";

declare global {
  interface Window {
    kakao?: {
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

let postcodeScriptPromise: Promise<void> | null = null;
function loadPostcodeScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("브라우저 환경이 아닙니다."));
  if (window.kakao?.Postcode || window.daum?.Postcode) return Promise.resolve();
  if (!postcodeScriptPromise) {
    postcodeScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js";
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        postcodeScriptPromise = null;
        reject(new Error("주소 검색 스크립트를 불러오지 못했습니다. 직접 입력해주세요."));
      };
      document.head.appendChild(script);
    });
  }
  return postcodeScriptPromise;
}

export function OrderFormModal({
  product,
  member,
  busy,
  onClose,
  onDownloadTemplate,
  onAddToCart,
  onSubmit,
}: {
  product: SupplyProduct;
  member: Member;
  busy: boolean;
  onClose: () => void;
  onDownloadTemplate: (product: SupplyProduct) => Promise<void>;
  onAddToCart?: () => void;
  onSubmit: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const images = supplyImages(product);
  const [optionId, setOptionId] = useState(product.options[0]?.id || "");
  const [quantity, setQuantity] = useState(1);
  const [sameAsMember, setSameAsMember] = useState(false);
  const [sameAsOrderer, setSameAsOrderer] = useState(false);
  const [ordererName, setOrdererName] = useState("");
  const [ordererPhone, setOrdererPhone] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [postcode, setPostcode] = useState("");
  const [baseAddress, setBaseAddress] = useState("");
  const [detailAddress, setDetailAddress] = useState("");
  const [note, setNote] = useState("");
  const [shippingRegion, setShippingRegion] = useState<"mainland" | "jeju" | "remote">("mainland");
  const [showOptional, setShowOptional] = useState(false);
  const [addressError, setAddressError] = useState("");

  const option = product.options.find(o => o.id === optionId) || product.options[0];
  const unitPrice = option?.price || 0;
  const stock = option?.stock || 0;
  const productTotal = unitPrice * quantity;
  const surcharge = shippingRegion === "jeju" ? (product.jejuSurcharge || 0) : shippingRegion === "remote" ? (product.remoteSurcharge || 0) : 0;
  const grandTotal = productTotal + surcharge;
  const hasAddress = baseAddress.trim().length > 0;
  const displayMemberName = member.name === "열매담" ? "산지록" : member.name;

  function toggleSameAsMember(checked: boolean) {
    setSameAsMember(checked);
    if (checked) {
      setOrdererName(displayMemberName);
      if (sameAsOrderer) setRecipientName(displayMemberName);
    }
  }

  function toggleSameAsOrderer(checked: boolean) {
    setSameAsOrderer(checked);
    if (checked) {
      setRecipientName(ordererName);
      setRecipientPhone(ordererPhone);
    }
  }

  function updateOrdererName(value: string) {
    setOrdererName(value);
    if (sameAsOrderer) setRecipientName(value);
  }

  function updateOrdererPhone(value: string) {
    setOrdererPhone(value);
    if (sameAsOrderer) setRecipientPhone(value);
  }

  async function searchAddress() {
    setAddressError("");
    try {
      await loadPostcodeScript();
      const PostcodeCtor = window.kakao?.Postcode || window.daum?.Postcode;
      if (!PostcodeCtor) throw new Error("주소 검색 창을 열 수 없습니다.");
      new PostcodeCtor({
        oncomplete: (data) => {
          const road = data.roadAddress || data.jibunAddress || "";
          const fullBase = data.buildingName ? `${road} (${data.buildingName})` : road;
          setPostcode(data.zonecode || "");
          setBaseAddress(fullBase);
          if ((data.sido && data.sido.includes("제주")) || road.startsWith("제주")) {
            setShippingRegion("jeju");
          } else {
            setShippingRegion("mainland");
          }
        },
      }).open();
    } catch (e) {
      setAddressError(e instanceof Error ? e.message : "주소 검색을 열지 못했습니다. 기본 주소를 직접 입력해주세요.");
    }
  }

  function buildPayload() {
    const fullAddress = [postcode ? `[${postcode}]` : "", baseAddress.trim(), detailAddress.trim()].filter(Boolean).join(" ");
    const combinedNote = [note.trim(), ordererName.trim() ? `주문자:${ordererName.trim()}${ordererPhone.trim() ? `(${ordererPhone.trim()})` : ""}` : ""].filter(Boolean).join(" · ");
    return {
      productId: product.id,
      optionId: option?.id || "",
      quantity,
      shippingRegion,
      unitPrice,
      recipient: recipientName.trim(),
      phone: recipientPhone.trim(),
      address: fullAddress,
      note: combinedNote.slice(0, 300),
    };
  }

  function handleAddToCart() {
    if (member.role !== "seller" && member.role !== "admin") return;
    if (formRef.current && !formRef.current.reportValidity()) return;
    const payload = buildPayload();
    addToCart({
      productId: payload.productId,
      productName: product.name,
      productImage: images[0] || "/photos/fruit-apple.webp",
      optionId: payload.optionId,
      optionLabel: option ? optionName(option) : "",
      quantity: payload.quantity,
      unitPrice: payload.unitPrice,
      shippingRegion: payload.shippingRegion,
      shippingSurcharge: surcharge,
      recipient: payload.recipient,
      phone: payload.phone,
      address: payload.address,
      note: payload.note,
    });
    onAddToCart?.();
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (member.role !== "seller" && member.role !== "admin") return;
    void onSubmit(buildPayload());
  }

  return (
    <form ref={formRef} className="fd-order-modal" onSubmit={handleSubmit}>
      <div className="fd-order-product-card">
        <img src={images[0] || "/photos/fruit-apple.webp"} alt={product.name} />
        <div>
          <strong>{product.name}</strong>
          <small>{option ? `${optionName(option)} · ${won(unitPrice)}` : "옵션 선택 후 가격 표시"}</small>
        </div>
        <button type="button" className="fd-text-link" onClick={() => void onDownloadTemplate(product)}>
          엑셀 양식 <Download size={13} />
        </button>
      </div>

      <label className="fd-order-field">
        <span>옵션 <em>*</em></span>
        <select value={optionId} onChange={e => setOptionId(e.target.value)} required>
          {product.options.map(o => (
            <option key={o.id} value={o.id}>
              {optionName(o)} ({won(o.price)} · 재고 {o.stock}개)
            </option>
          ))}
        </select>
      </label>

      <div className="fd-order-two">
        <label className="fd-order-field">
          <span>수량 <em>*</em></span>
          <input
            type="number"
            min={1}
            max={Math.max(1, stock)}
            value={quantity}
            onChange={e => setQuantity(Math.max(1, Number(e.target.value) || 1))}
            required
          />
        </label>
        <div className="fd-order-field">
          <span>예상 상품금액</span>
          <div className="fd-order-readonly">{won(productTotal)}</div>
        </div>
      </div>

      <div className="fd-order-section-head">
        <h3>주문자 정보</h3>
        <label className="fd-order-check">
          <input type="checkbox" checked={sameAsMember} onChange={e => toggleSameAsMember(e.target.checked)} />
          <span>회원정보와 동일</span>
        </label>
      </div>

      <label className="fd-order-field">
        <span>주문자 성명 <em>*</em></span>
        <input
          value={ordererName}
          onChange={e => updateOrdererName(e.target.value)}
          maxLength={60}
          placeholder="주문자 성함을 입력하세요"
          required
        />
      </label>

      <label className="fd-order-field">
        <span>주문자 전화번호 <em>*</em></span>
        <input
          type="tel"
          value={ordererPhone}
          onChange={e => updateOrdererPhone(e.target.value)}
          maxLength={30}
          placeholder="010-1111-2222"
          required
        />
      </label>

      <div className="fd-order-section-head">
        <h3>받는분 정보</h3>
        <label className="fd-order-check">
          <input type="checkbox" checked={sameAsOrderer} onChange={e => toggleSameAsOrderer(e.target.checked)} />
          <span>주문자와 동일</span>
        </label>
      </div>

      <label className="fd-order-field">
        <span>받는분 성명 <em>*</em></span>
        <input
          value={recipientName}
          onChange={e => setRecipientName(e.target.value)}
          maxLength={60}
          placeholder="받는분 성함을 입력하세요"
          required
        />
      </label>

      <label className="fd-order-field">
        <span>받는분 전화번호 <em>*</em></span>
        <input
          type="tel"
          value={recipientPhone}
          onChange={e => setRecipientPhone(e.target.value)}
          maxLength={30}
          placeholder="010-1111-2222"
          required
        />
      </label>

      <div className="fd-order-field">
        <span>우편번호 <em>*</em></span>
        <div className="fd-order-postcode">
          <input
            value={postcode}
            onChange={e => setPostcode(e.target.value)}
            maxLength={10}
            placeholder="우편번호 검색"
            required
          />
          <button type="button" className="fd-order-search-btn" onClick={() => void searchAddress()}>
            <Search size={14} /> 주소 검색
          </button>
        </div>
        {addressError && <small className="fd-order-error">{addressError}</small>}
      </div>

      <label className="fd-order-field">
        <span>기본 주소 <em>*</em></span>
        <input
          value={baseAddress}
          onChange={e => setBaseAddress(e.target.value)}
          maxLength={180}
          placeholder="주소 검색으로 입력 (직접 입력 가능)"
          required
        />
      </label>

      <label className="fd-order-field">
        <span>상세 주소 (선택)</span>
        <input
          value={detailAddress}
          onChange={e => setDetailAddress(e.target.value)}
          maxLength={100}
          placeholder="동/호수 등"
        />
      </label>

      <label className="fd-order-field">
        <span>배송 메모 (선택)</span>
        <input
          value={note}
          onChange={e => setNote(e.target.value)}
          maxLength={180}
          placeholder="문 앞에 놔주세요 / 부재 시 경비실 등"
        />
      </label>

      <div className="fd-order-optional">
        <button type="button" className="fd-order-optional-toggle" onClick={() => setShowOptional(!showOptional)}>
          <span>선택 정보 (배송지역 · 추가 배송비)</span>
          {showOptional ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
        {showOptional && (
          <div className="fd-order-optional-body">
            <label className="fd-order-field">
              <span>배송지역 구분</span>
              <select value={shippingRegion} onChange={e => setShippingRegion(e.target.value as "mainland" | "jeju" | "remote")}>
                <option value="mainland">일반 지역 · 추가 배송비 없음</option>
                <option value="jeju">제주 · +{won(product.jejuSurcharge || 0)}</option>
                <option value="remote">도서산간 · +{won(product.remoteSurcharge || 0)}</option>
              </select>
              <small>제주·도서산간 지역은 주문 1건당 추가 배송비가 합산됩니다.</small>
            </label>
          </div>
        )}
      </div>

      <div className="fd-order-summary-bar">
        {hasAddress ? (
          <div className="fd-between">
            <span>배송비 포함 총 결제금액{surcharge > 0 ? ` (추가 배송비 ${won(surcharge)} 포함)` : ""}</span>
            <strong>{won(grandTotal)}</strong>
          </div>
        ) : (
          <p>받는분 주소를 입력하면 배송비를 포함한 총 결제금액이 표시됩니다.</p>
        )}
      </div>

      {member.role !== "seller" && member.role !== "admin" && (
        <p className="fd-caption">현재 {member.role === "supplier" ? "공급처" : "회원"} 계정입니다. 실제 위탁 발주 등록은 셀러 또는 운영자 계정에서 이용할 수 있습니다.</p>
      )}

      <div className="fd-order-actions-row">
        <button type="button" className="fd-button outline" onClick={onClose}>취소</button>
        <button type="button" className="fd-button outline" disabled={busy || !stock || (member.role !== "seller" && member.role !== "admin")} onClick={handleAddToCart}>
          <ShoppingBag size={16} /> 장바구니 담기
        </button>
        <button type="submit" className="fd-button" disabled={busy || !stock || (member.role !== "seller" && member.role !== "admin")}>
          <ClipboardList size={16} /> 주문하기
        </button>
      </div>
    </form>
  );
}
