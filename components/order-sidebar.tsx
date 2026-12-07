"use client";
import { useEffect, useState, type ReactNode } from "react";
import { ClipboardList, FileSpreadsheet, GitCompare, Package, ShoppingBag, Store } from "lucide-react";
import { PortalSidebarLayout, type SidebarNavItem } from "@/components/portal-sidebar-layout";
import { onCartChange, readCart } from "@/lib/cart-store";
import type { Member } from "@/lib/commerce";

export function OrderSidebarShell({
  activeId,
  member,
  onSelectTab,
  children,
}: {
  activeId: "input" | "cart" | "history" | "matching" | "channels";
  member?: Member | null;
  onSelectTab?: (tab: "history" | "matching" | "channels") => void;
  children: ReactNode;
}) {
  const [cartCount, setCartCount] = useState(0);
  useEffect(() => {
    const sync = () => setCartCount(readCart().length);
    sync();
    return onCartChange(sync);
  }, []);

  const ordersUrl = member?.role === "admin" ? "/admin?tab=orders" : member?.role === "supplier" ? "/supplier?tab=orders" : "/seller?tab=orders";
  const items: SidebarNavItem[] = [
    { id: "input", label: "주문입력", href: "/orders/input", icon: <FileSpreadsheet size={16} />, active: activeId === "input" },
    { id: "cart", label: "발주 예정 목록 (장바구니)", href: "/cart", icon: <ShoppingBag size={16} />, badge: cartCount > 0 ? cartCount : undefined, active: activeId === "cart" },
    onSelectTab
      ? { id: "history", label: "주문내역", icon: <ClipboardList size={16} />, active: activeId === "history", onClick: () => onSelectTab("history") }
      : { id: "history", label: "주문내역", href: "/orders?tab=history", icon: <ClipboardList size={16} />, active: activeId === "history" },
    onSelectTab
      ? { id: "matching", label: "매칭내역", icon: <GitCompare size={16} />, active: activeId === "matching", onClick: () => onSelectTab("matching") }
      : { id: "matching", label: "매칭내역", href: "/orders?tab=matching", icon: <GitCompare size={16} />, active: activeId === "matching" },
    onSelectTab
      ? { id: "channels", label: "채널 주문", icon: <Store size={16} />, active: activeId === "channels", onClick: () => onSelectTab("channels") }
      : { id: "channels", label: "채널 주문", href: "/orders?tab=channels", icon: <Store size={16} />, active: activeId === "channels" },
    { id: "portal", label: "나의 주문·배송 관리", href: ordersUrl, icon: <Package size={16} /> },
  ];

  return (
    <PortalSidebarLayout
      eyebrow="ORDER CENTER"
      title="주문관리"
      items={items}
      noteTitle={"빠르고 정확한\n산지 발주 관리."}
      noteBody="엑셀 입력부터 상품 매칭, 배송 현황까지 한곳에서."
    >
      {children}
    </PortalSidebarLayout>
  );
}
