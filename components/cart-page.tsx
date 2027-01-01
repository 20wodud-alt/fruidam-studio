"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from "react";
import { ArrowRight, Check, ClipboardList, LoaderCircle, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { ServiceHeader } from "@/components/service-header";
import { ServiceFooter } from "@/components/service-footer";
import { OrderSidebarShell } from "@/components/order-sidebar";
import { onCartChange, readCart, removeFromCart, updateCartQuantity, type CartItem } from "@/lib/cart-store";
import { won, type Member } from "@/lib/commerce";
import "@/app/commerce.css";

export function CartPage() {
  const [member, setMember] = useState<Member | null | undefined>(undefined);
  const [items, setItems] = useState<CartItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  useEffect(() => {
    const sync = () => {
      const next = readCart();
      setItems(next);
      setSelectedIds(prev => {
        if (!prev.size && next.length) return new Set(next.map(i => i.id));
        return new Set(next.filter(i => prev.has(i.id)).map(i => i.id));
      });
    };
    sync();
    return onCartChange(sync);
  }, []);

  useEffect(() => {
    void fetch("/api/commerce", { cache: "no-store" })
      .then(r => r.json())
      .then(d => setMember(d.member || null))
      .catch(() => setMember(null));
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  const checkedItems = items.filter(i => selectedIds.has(i.id));
  const totalAmount = checkedItems.reduce((sum, i) => sum + i.unitPrice * i.quantity + i.shippingSurcharge, 0);

  function toggleOne(id: string) {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    if (selectedIds.size === items.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(items.map(i => i.id)));
  }

  async function submitBatch() {
    if (!checkedItems.length || busy) return;
    if (!member) { window.location.assign("/login"); return; }
    setBusy(true); setError("");
    try {
      const rows = checkedItems.map(item => ({
        productId: item.productId,
        optionId: item.optionId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        recipient: item.recipient,
        phone: item.phone,
        address: item.address,
        note: item.note,
        shippingRegion: item.shippingRegion,
      }));
      const res = await fetch("/api/commerce", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "importOrders", rows }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "일괄 주문 등록에 실패했습니다.");
      removeFromCart(checkedItems.map(i => i.id));
      setToast(`${checkedItems.length}건의 주문이 등록되었습니다. 주문·배송 관리에서 확인해주세요.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "일괄 주문 등록에 실패했습니다.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fd-app">
      <ServiceHeader active="/cart" member={member} />
      <OrderSidebarShell activeId="cart" member={member}>
        <div className="fd-between" style={{ marginBottom: 20 }}>
          <div>
            <span className="fd-eyebrow">ORDER QUEUE · SANJIHOOK</span>
            <h1 className="fd-page-title">장바구니 (발주 예정 목록)</h1>
            <p className="fd-lead">담아둔 주문을 확인하고 한 번에 일괄 등록할 수 있습니다.</p>
          </div>
          <a className="fd-button outline" href="/catalog">상품 더 담기 <ArrowRight size={16} /></a>
        </div>

        {error && <div className="fd-alert" role="alert"><span>{error}</span></div>}

        {!items.length ? (
          <div className="fd-empty">
            <span><ShoppingBag size={28} /></span>
            <h2>장바구니가 비어 있습니다.</h2>
            <p>공급상품 둘러보기에서 상품을 선택한 뒤 「장바구니 담기」로 담아보세요.</p>
            <a className="fd-button" href="/catalog">공급상품 둘러보기 <ArrowRight size={16} /></a>
          </div>
        ) : (
          <div className="fd-cart-layout">
            <div className="fd-cart-list">
              <div className="fd-cart-toolbar">
                <label className="fd-order-check">
                  <input type="checkbox" checked={selectedIds.size === items.length} onChange={toggleAll} />
                  <span>전체 선택 ({selectedIds.size}/{items.length})</span>
                </label>
                <button type="button" className="fd-text-link" onClick={() => removeFromCart(Array.from(selectedIds))} disabled={!selectedIds.size}>
                  선택 삭제
                </button>
              </div>
              {items.map(item => (
                <article className="fd-cart-item" key={item.id}>
                  <input type="checkbox" checked={selectedIds.has(item.id)} onChange={() => toggleOne(item.id)} aria-label={`${item.productName} 선택`} />
                  <img src={item.productImage} alt={item.productName} />
                  <div className="fd-cart-info">
                    <strong>{item.productName}</strong>
                    <small>{item.optionLabel} · 개당 {won(item.unitPrice)}</small>
                    <p>{item.recipient} ({item.phone})<br />{item.address}</p>
                    {item.note && <small>메모: {item.note}</small>}
                  </div>
                  <div className="fd-cart-qty">
                    <button type="button" aria-label="수량 감소" onClick={() => updateCartQuantity(item.id, item.quantity - 1)}><Minus size={14} /></button>
                    <span>{item.quantity}</span>
                    <button type="button" aria-label="수량 증가" onClick={() => updateCartQuantity(item.id, item.quantity + 1)}><Plus size={14} /></button>
                  </div>
                  <div className="fd-cart-price">
                    <strong>{won(item.unitPrice * item.quantity + item.shippingSurcharge)}</strong>
                    {item.shippingSurcharge > 0 && <small>추가 배송비 {won(item.shippingSurcharge)} 포함</small>}
                  </div>
                  <button type="button" className="fd-icon" aria-label="항목 삭제" onClick={() => removeFromCart([item.id])}>
                    <Trash2 size={16} />
                  </button>
                </article>
              ))}
            </div>

            <aside className="fd-cart-summary">
              <h3>주문 요약</h3>
              <div className="fd-between"><span>선택 상품 수</span><strong>{checkedItems.length}건</strong></div>
              <div className="fd-between"><span>총 수량</span><strong>{checkedItems.reduce((n, i) => n + i.quantity, 0)}개</strong></div>
              <div className="fd-between fd-total"><span>배송비 포함 합계</span><b>{won(totalAmount)}</b></div>
              <button type="button" className="fd-button" disabled={busy || !checkedItems.length} onClick={() => void submitBatch()} style={{ width: "100%", justifyContent: "center" }}>
                {busy ? <LoaderCircle className="spin" size={16} /> : <ClipboardList size={16} />}
                선택 항목 일괄 주문하기
              </button>
              <a className="fd-text-link" href={member?.role === "admin" ? "/admin?tab=orders" : "/seller?tab=orders"} style={{ justifyContent: "center", marginTop: 8 }}>
                주문·배송 관리로 이동 <ArrowRight size={14} />
              </a>
            </aside>
          </div>
        )}
      </OrderSidebarShell>
      {toast && <div className="fd-toast" role="status"><Check size={17} />{toast}</div>}
      <ServiceFooter />
    </div>
  );
}
