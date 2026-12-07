"use client";
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";

export type SidebarNavItem = {
  id: string;
  label: string;
  href?: string;
  icon?: ReactNode;
  badge?: string | number;
  active?: boolean;
  onClick?: () => void;
};

export function PortalSidebarLayout({
  eyebrow,
  title,
  items,
  noteTitle = "좋은 상품에\n좋은 첫인상을.",
  noteBody = "산지록과 함께 판매를 준비하세요.",
  children,
}: {
  eyebrow: string;
  title: string;
  items: SidebarNavItem[];
  noteTitle?: string;
  noteBody?: string;
  children: ReactNode;
}) {
  return (
    <div className="fd-portal-shell">
      <aside className="fd-portal-sidebar" aria-label={title}>
        <span className="fd-eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
        <nav className="fd-portal-nav">
          {items.map(item =>
            item.onClick ? (
              <button
                key={item.id}
                type="button"
                className={item.active ? "active" : ""}
                onClick={item.onClick}
              >
                <span className="fd-portal-nav-label">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge !== "" ? (
                  <small className="fd-portal-nav-badge">{item.badge}</small>
                ) : (
                  <ChevronRight size={14} />
                )}
              </button>
            ) : (
              <a
                key={item.id}
                href={item.href || "#"}
                className={item.active ? "active" : ""}
              >
                <span className="fd-portal-nav-label">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge !== "" ? (
                  <small className="fd-portal-nav-badge">{item.badge}</small>
                ) : (
                  <ChevronRight size={14} />
                )}
              </a>
            )
          )}
        </nav>
        <div className="fd-portal-note">
          <span>✦</span>
          <p>{noteTitle}</p>
          <small>{noteBody}</small>
        </div>
      </aside>
      <main className="fd-portal-main">{children}</main>
    </div>
  );
}
