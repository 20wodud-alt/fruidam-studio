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
  section?: string;
  onClick?: () => void;
};

export function PortalSidebarLayout({
  eyebrow,
  title,
  items,
  noteTitle = "좋은 상품에\n좋은 첫인상을.",
  noteBody = "산지훅과 함께 판매를 준비하세요.",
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
          {items.map((item, idx) => {
            const showSection =
              item.section && item.section !== items[idx - 1]?.section;
            const entry = item.onClick ? (
              <button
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
            );
            return (
              <div key={item.id}>
                {showSection && (
                  <div
                    style={{
                      margin: idx === 0 ? "0 0 6px" : "14px 0 6px",
                      padding: idx === 0 ? "0 10px" : "10px 10px 0",
                      borderTop: idx === 0 ? "none" : "1px solid #e4eae0",
                      fontSize: 11,
                      fontWeight: 700,
                      letterSpacing: "0.04em",
                      color: "#6c7b72",
                    }}
                  >
                    {item.section}
                  </div>
                )}
                {entry}
              </div>
            );
          })}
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
