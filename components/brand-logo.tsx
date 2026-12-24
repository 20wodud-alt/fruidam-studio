/* eslint-disable @next/next/no-img-element */
import type { MouseEventHandler } from "react";
import styles from "./brand-logo.module.css";

export function BrandLogo({ className = "", compact = false, onClick }: { className?: string; compact?: boolean; onClick?: MouseEventHandler<HTMLAnchorElement> }) {
  return <a href="/" aria-label="SANJIHOOK 홈" className={`${styles.logo} ${compact ? styles.compact : ""} ${className}`} onClick={onClick}>
    <span className={styles.mark} aria-hidden="true"><img src="/fruitdam-logo.png" alt="" /></span>
    <img className={styles.wordmarkImg} src="/sanjihook-wordmark.png" alt="Sanjihook" width={432} height={101} />
  </a>;
}
