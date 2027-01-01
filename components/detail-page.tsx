import { BrandCover, brandCoverStyles } from "./brand-cover";
import { skinStyles } from "@/lib/design-skins";
import { Fragment } from "react";
import { TextContent } from "./text-content";
import { PageBoundary, PageResizeHandle } from "./page-boundary";
import type { InsertPageKind } from "@/lib/page-operations";
import { copyRhythmStyles } from "@/lib/copy-rhythm";
import { cardLayoutStyles } from "@/lib/card-layout";
import { fruitEditorialStyles } from "@/lib/reference-style-guide";
/* eslint-disable @next/next/no-img-element */
import type { StudioProject, Section } from "@/lib/studio";
import { themes } from "@/lib/studio";
import { defaultKickers, defaultNoticeItems, photoCSS, textCSS } from "@/lib/element-style";
export const detailStyles = `
.product-page{width:860px;background:#fff;color:#292c29;font-family:'Noto Sans KR',sans-serif;--accent:#a35d35;--light:#f5eee5;overflow:hidden;text-align:center;line-height:1.7}
.product-page *{box-sizing:border-box}.product-page .dp-section{position:relative;scroll-margin-top:20px}.product-page .dp-section.selected{outline:3px solid #b48ae3;outline-offset:-3px}.product-page .dp-section h2{font-size:38px;line-height:1.4;letter-spacing:-1.6px;margin:0 0 24px;font-weight:700;white-space:pre-line;word-break:keep-all;overflow-wrap:anywhere}.product-page p{margin:0;white-space:pre-line;overflow-wrap:anywhere}.product-page .dp-kicker{font-size:12px;font-weight:bold;letter-spacing:3px;color:var(--accent);margin-bottom:26px}.product-page .dp-body{font-size:19px;color:#74746c;line-height:1.9;max-width:660px;margin:0 auto;white-space:pre-line}.product-page .dp-hero{padding-top:55px}.product-page .dp-topline{display:flex;justify-content:space-between;margin:0 64px 62px;border-bottom:1px solid #d7d0c5;padding-bottom:12px;font-size:12px;color:var(--accent)}.product-page .dp-hero h2{font-size:65px;line-height:1.2;max-width:690px;margin:20px auto 26px;letter-spacing:-3px}.product-page .dp-hero .dp-body{font-size:18px;color:var(--accent);margin-bottom:42px;padding:0 50px}.product-page .dp-image{width:100%;height:auto;display:block;object-fit:cover}.product-page .dp-hero .dp-image{height:740px}.product-page .dp-hero-foot{padding:17px;background:var(--accent);color:white;font-size:15px;letter-spacing:1px}.product-page .dp-story{padding:86px 64px;background:var(--light)}.product-page .dp-story .dp-image{height:410px;object-fit:cover;margin-top:38px;border-radius:220px 220px 8px 8px}.product-page .dp-benefits{padding:85px 65px}.product-page .dp-points{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:40px;text-align:left}.product-page .dp-point{background:var(--light);padding:30px;border-radius:4px;min-height:150px}.product-page .dp-point b{display:block;color:var(--accent);font-size:13px;letter-spacing:2px;margin-bottom:15px}.product-page .dp-point p{font-size:21px;line-height:1.65}.product-page .dp-detail{padding:70px 0 0}.product-page .dp-detail>.dp-body,.product-page .dp-detail>h2{padding:0 65px}.product-page .dp-detail .dp-image{max-height:800px;margin-top:42px}.product-page .dp-options{padding:85px 65px;background:var(--light)}.product-page .dp-option{background:#fff;border:1px solid #dedbd2;margin-top:12px;padding:24px;text-align:left;font-size:20px;display:flex;gap:20px}.product-page .dp-option>span{font-size:12px;color:var(--accent);padding-top:4px}.product-page .dp-price{font-size:32px;color:var(--accent);font-weight:bold;margin:32px 0 5px}.product-page .dp-shipping,.product-page .dp-faq{padding:75px 70px;text-align:left}.product-page .dp-shipping{border-bottom:1px solid #e4e1da}.product-page .dp-shipping h2,.product-page .dp-faq h2{font-size:30px}.product-page .dp-shipping .dp-body,.product-page .dp-faq .dp-body{font-size:18px;margin:0}.product-page .dp-shipping .dp-kicker,.product-page .dp-faq .dp-kicker{margin-bottom:16px}.product-page .dp-no-image{height:400px;display:flex;align-items:center;justify-content:center;background:var(--light);color:var(--accent);font-size:15px;letter-spacing:2px}.product-page .dp-footer{padding:40px 30px;border-top:1px solid #e9e5df;color:#a6a397;font-size:12px;letter-spacing:2px}.product-page .dp-image+figcaption{font-size:10px;color:#a19a8c;background:var(--light);padding:8px}

.product-page.layout-minimal .dp-story,.product-page.layout-minimal .dp-benefits,.product-page.layout-minimal .dp-options{padding:55px 65px}.product-page.layout-minimal .dp-hero .dp-image{height:560px}.product-page.layout-minimal .dp-hero h2{font-size:54px}.product-page.layout-minimal .dp-story .dp-image{border-radius:4px;height:330px;margin-top:25px}.product-page.layout-minimal .dp-points{grid-template-columns:1fr;gap:0}.product-page.layout-minimal .dp-point{min-height:0;background:#fff;border-bottom:1px solid #e7e7e7;padding:22px 10px;display:flex;gap:25px;align-items:center}.product-page.layout-minimal .dp-point b{margin:0;white-space:nowrap}.product-page.layout-minimal .dp-point p{font-size:19px}.product-page.layout-minimal .dp-shipping,.product-page.layout-minimal .dp-faq{padding:50px 65px}
 .product-page .dp-elements{padding:0 55px;margin:30px auto;max-width:820px}.product-page .dp-extra{font-size:22px;line-height:1.7;white-space:pre-wrap;overflow-wrap:anywhere;margin:18px 0}.product-page .dp-extra-badge{font-size:16px;display:inline-flex;align-items:center;justify-content:center;min-width:110px;min-height:48px;padding:13px 24px;border-radius:40px;color:#fff;white-space:pre-wrap;overflow-wrap:anywhere;max-width:100%;line-height:1.5;margin:14px 8px}.product-page .dp-extra-badge.circle{border-radius:50%;width:125px;height:125px;padding:15px}.product-page .dp-extra-badge.box{border-radius:5px}.product-page .dp-extra-divider{height:1px;background:currentColor;margin:32px 0;width:100%}.product-page .dp-edit-target{cursor:pointer;position:relative}.product-page .dp-edit-target:hover{outline:2px dashed #a6b7a1;outline-offset:5px}.product-page .dp-edit-target.is-element-selected{outline:3px solid #658d6d;outline-offset:6px;box-shadow:0 0 0 7px #fff7}.product-page .dp-edit-target:focus-visible{outline:3px solid #658d6d;outline-offset:6px}.product-page img.dp-edit-target.is-element-selected{outline-offset:-4px;box-shadow:none}
.product-page .dp-canvas-photo>.dp-image,.product-page .dp-canvas-blank>.dp-image{margin-top:0;max-height:none}.product-page .dp-canvas-blank,.product-page .dp-canvas-photo{background:#fff}
${fruitEditorialStyles}
${copyRhythmStyles}
${cardLayoutStyles}
${skinStyles}
${brandCoverStyles}
.product-page .dp-text-list{display:block;text-align:left}
.product-page .dp-text-list>[role=listitem]{display:grid;grid-template-columns:auto minmax(0,1fr);gap:.5em;margin:.2em 0}
.product-page .dp-list-marker{font-variant-numeric:tabular-nums;min-width:1em}
.product-page .dp-curve-row{display:block}
.product-page .dp-curve-line{display:inline-block;white-space:nowrap;line-height:1.3}
.product-page sup{font-size:.7em;line-height:0;vertical-align:super}

/* Coupang high-CTR layout rhythm & mobile readability (scoped to preserve custom skins & canvas modes) */
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo) h2{font-size:44px;line-height:1.32;letter-spacing:-1.6px;font-weight:800;margin:0 0 22px}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo)>.dp-kicker{display:inline-block;font-size:15px;font-weight:700;letter-spacing:1.2px;color:var(--accent);background:var(--light);padding:6px 20px;border-radius:999px;margin-bottom:22px}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo) .dp-body{font-size:21px;color:#3d423c;line-height:1.72;max-width:680px}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-hero{padding-top:48px;background:linear-gradient(180deg,var(--light) 0%,#ffffff 58%)}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-hero .dp-topline{margin:0 56px 40px;border-bottom:2px solid var(--light);padding-bottom:14px;font-size:15px;font-weight:700}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-hero h2{font-size:68px;line-height:1.2;max-width:740px;margin:16px auto 22px;letter-spacing:-2.8px}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-hero .dp-body{font-size:22px;color:#2c312b !important;font-weight:500;margin-bottom:28px;padding:0 48px}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-hero .dp-image{height:700px}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-hero .dp-hero-foot{padding:20px 24px;font-size:18px;font-weight:700;letter-spacing:.5px}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-detail-split-left,
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-detail-split-right,
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-story-note{padding:76px 56px;text-align:left;background:#fff}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-detail-split-right{background:#fff}
.product-page .dp-split-wrap{display:grid;grid-template-columns:1.05fr .95fr;gap:36px;align-items:center}
.product-page .dp-detail-split-right .dp-split-wrap{grid-template-columns:.95fr 1.05fr}
.product-page .dp-detail-split-right .dp-split-media{order:2}
.product-page .dp-split-wrap .dp-image{width:100% !important;height:420px !important;border-radius:16px;margin-top:0 !important}
.product-page .dp-split-text h2,.product-page .dp-split-text .dp-body{padding-inline:0 !important;text-align:left !important;margin:0;max-width:none}.product-page .dp-split-text .dp-kicker{margin-left:0 !important}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-detail-compare{padding:84px 56px;background:var(--light)}
.product-page .dp-compare-grid{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:32px;text-align:left}
.product-page .dp-compare-col{border-radius:16px;padding:28px;background:#fff;border:1.5px solid #e2dfd7}
.product-page .dp-compare-col.is-best{border:2.5px solid var(--accent);box-shadow:0 10px 28px rgba(0,0,0,.06)}
.product-page .dp-compare-head{font-size:20px;font-weight:800;padding-bottom:14px;margin-bottom:16px;border-bottom:1.5px solid #eee;color:#6f736d}
.product-page .dp-compare-col.is-best .dp-compare-head{color:var(--accent);border-bottom-color:var(--light)}
.product-page .dp-compare-col ul{margin:0;padding-left:20px}
.product-page .dp-compare-col li{font-size:19px;line-height:1.65;margin-bottom:10px;color:#292c29}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-detail-macro{padding:84px 0 0;background:var(--light);color:#20251f}
.product-page .dp-detail-macro h2{color:#20251f !important;padding:0 56px}
.product-page .dp-detail-macro .dp-body{color:#3d423c !important;padding:0 56px}
.product-page .dp-detail-macro .dp-image{height:640px;margin-top:40px}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-story-timeline{padding:84px 56px;background:#fff;text-align:left}
.product-page .dp-timeline-list{display:flex;flex-direction:column;gap:16px;margin-top:32px}
.product-page .dp-step-item{display:grid;grid-template-columns:120px 1fr;gap:20px;align-items:center;background:var(--light);padding:24px 28px;border-radius:14px;border-left:5px solid var(--accent)}
.product-page .dp-step-num{font-size:18px;font-weight:800;color:var(--accent);font-variant-numeric:tabular-nums}
.product-page .dp-step-item p{font-size:21px;line-height:1.6;color:#292c29;font-weight:500}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-options{padding:88px 56px;background:var(--light)}
.product-page .dp-option-grid{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:32px}
.product-page .dp-option-grid .dp-option{flex-direction:column;align-items:flex-start;gap:12px;margin:0;padding:30px;border-radius:16px;border:2px solid #e2dfd7;background:#fff}
.product-page .dp-option-grid .dp-option:nth-child(2){border-color:var(--accent)}
.product-page .dp-option-grid .dp-option>span{flex:0 0 auto !important;width:auto;height:auto;display:inline-block;background:var(--accent);color:#fff;font-size:13px;font-weight:800;letter-spacing:.5px;padding:6px 14px;border-radius:8px;margin-bottom:4px}
.product-page .dp-price-banner{margin-top:28px;padding:24px 32px;border-radius:16px;background:var(--accent);color:#fff;display:flex;justify-content:space-between;align-items:center}
.product-page .dp-price-banner span{font-size:18px;font-weight:700}
.product-page .dp-price-banner .dp-price{color:#fff;font-size:36px;margin:0}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-shipping{padding:80px 56px;background:#f7f8f6;text-align:left}
.product-page .dp-shipping-steps{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:28px}
.product-page .dp-shipping-steps .dp-step-item{grid-template-columns:1fr;gap:8px;background:#fff;border:1.5px solid #e2dfd7;border-left:5px solid var(--accent)}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-faq{padding:80px 56px;background:#fff;text-align:left}
.product-page .dp-faq-list{display:flex;flex-direction:column;gap:18px;margin-top:28px}
.product-page .dp-faq-card{border-radius:16px;overflow:hidden;border:1.5px solid #e5e3dc}
.product-page .dp-faq-q{display:flex;align-items:center;gap:14px;padding:22px 26px;background:var(--light);font-size:21px;font-weight:700;color:#20251f}
.product-page .dp-faq-a{display:flex;align-items:flex-start;gap:14px;padding:22px 26px;background:#fff;font-size:20px;line-height:1.65;color:#3d423c}
.product-page .dp-qa-badge{flex:0 0 36px;height:36px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-weight:800;font-size:17px}
.product-page .dp-qa-badge.is-q{background:var(--accent);color:#fff}
.product-page .dp-qa-badge.is-a{background:#e8ebe6;color:#292c29}
.product-page .dp-guarantee-bar{margin-top:28px;padding:20px 28px;border-radius:12px;border:2px dashed var(--accent);background:var(--light);color:var(--accent);font-size:19px;font-weight:800;text-align:center}
.product-page .dp-hero-badges{display:flex;justify-content:center;gap:14px;margin:0 auto 34px;padding:0 40px;flex-wrap:wrap}
.product-page .dp-hero-badge{display:inline-flex;align-items:center;gap:8px;border-radius:999px;border:1.5px solid var(--accent);background:#fff;color:#20251f;font-weight:700;font-size:16px;padding:10px 22px;box-shadow:0 4px 12px rgba(0,0,0,.05)}
.product-page .dp-hero-badge small{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;background:var(--accent);color:#fff;font-size:11px;font-weight:800}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-benefits{padding:84px 56px;background:var(--accent);color:#fff}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-benefits>.dp-kicker{background:rgba(255,255,255,.18);color:#fff}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-benefits h2{color:#fff !important}.product-page .dp-benefits .dp-heading-emphasis,.product-page .dp-detail-macro .dp-heading-emphasis,.product-page .dp-detail-notice .dp-heading-emphasis,.product-page .dp-return-guide .dp-heading-emphasis{background:none !important;padding:0 !important}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-benefits .dp-points{grid-template-columns:1fr;gap:16px;margin-top:34px}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-benefits .dp-point{background:#fff;color:#20251f;border-radius:14px;padding:26px 30px;min-height:0;display:grid;grid-template-columns:110px 1fr;gap:20px;align-items:center;border:0;box-shadow:0 8px 24px rgba(0,0,0,.12)}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-benefits .dp-point b{margin:0;background:var(--light);color:var(--accent);padding:10px 12px;border-radius:10px;text-align:center;font-size:14px;letter-spacing:1px}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-benefits .dp-point p{font-size:20px;line-height:1.55;font-weight:600;color:#20251f}
.product-page .dp-policy-box{margin-top:28px;border-radius:16px;background:#f9f6f3;border:1.5px solid #e6dfd8;padding:34px 36px;text-align:left}
.product-page .dp-policy-pill{display:inline-block;background:var(--accent);color:#fff;font-size:16px;font-weight:800;padding:8px 24px;border-radius:999px;margin-bottom:22px}
.product-page .dp-policy-group{margin-top:16px}
.product-page .dp-policy-group strong{display:block;font-size:19px;color:#20251f;margin-bottom:8px}
.product-page .dp-policy-group ul{margin:0;padding-left:18px;color:#4a4e48;font-size:16px;line-height:1.75}
.product-page .dp-point-thumb{width:144px;height:104px;border-radius:10px;object-fit:cover;display:block}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-benefits .dp-point.has-thumb{grid-template-columns:144px 1fr;gap:22px;padding:18px 24px}
.product-page .dp-point-copy{display:flex;flex-direction:column;align-items:flex-start;gap:8px;text-align:left}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-story-banner{padding:84px 56px;background:linear-gradient(180deg,#fff 0%,var(--light) 100%)}
.product-page .dp-story-checks{display:flex;flex-direction:column;gap:12px;max-width:640px;margin:28px auto 0;text-align:left}
.product-page .dp-story-check{display:flex;align-items:center;gap:14px;background:#fff;border:1.5px solid #e6dfd8;border-radius:12px;padding:16px 22px;font-size:20px;font-weight:600;color:#20251f}
.product-page .dp-story-check i{flex:0 0 28px;height:28px;border-radius:50%;background:var(--accent);color:#fff;font-style:normal;font-size:14px;font-weight:800;display:inline-flex;align-items:center;justify-content:center}
.product-page .dp-story-callout{max-width:640px;margin:22px auto 34px;padding:18px 26px;border-radius:12px;background:var(--accent);color:#fff;font-size:20px;font-weight:800;line-height:1.5}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-story-note{padding:84px 56px;background:var(--light)}
.product-page .dp-story-note .dp-split-wrap{background:#fff;padding:34px;border-radius:20px;box-shadow:0 14px 36px rgba(0,0,0,.07)}
.product-page .dp-spec-table{margin-top:26px;border-radius:14px;overflow:hidden;border:1.5px solid #e2dfd7;background:#fff;text-align:left}
.product-page .dp-spec-row{display:grid;grid-template-columns:180px 1fr;border-bottom:1px solid #eee;font-size:17px;line-height:1.6}
.product-page .dp-spec-row:last-child{border-bottom:0}
.product-page .dp-spec-row b{background:#f7f5f2;padding:14px 20px;color:#20251f;font-weight:700}
.product-page .dp-spec-row span{padding:14px 20px;color:#444b41}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-detail-notice{padding:92px 60px;background:#0d1912;color:#f2f5f2;text-align:center}
.product-page .dp-notice-lead{font-size:19px;color:#b8c7bc;margin:0 auto 42px;max-width:600px;line-height:1.65;letter-spacing:.2px}
.product-page .dp-notice-stack{display:grid;grid-template-columns:1fr;gap:14px;max-width:720px;margin:0 auto;text-align:left}
.product-page .dp-notice-item{display:grid;grid-template-columns:172px 1fr;gap:22px;align-items:start;background:rgba(255,255,255,.035);border:1px solid rgba(230,201,140,.18);border-left:3px solid #d4b475;border-radius:12px;padding:24px 28px}
.product-page .dp-notice-pill{display:inline-flex;align-items:center;gap:8px;padding:6px 14px;border-radius:6px;background:rgba(212,180,117,.12);border:1px solid rgba(212,180,117,.4);color:#ebd29c;font-size:14px;font-weight:800;letter-spacing:.4px;white-space:nowrap}
.product-page .dp-notice-item p{font-size:17px;line-height:1.75;color:#e4ebe6;margin:0;word-break:keep-all}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-return-guide{padding:88px 60px;background:#0d1912;color:#f2f5f2;text-align:center}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-return-guide h2{color:#e6c98c !important;margin-bottom:16px}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-return-guide>.dp-kicker{background:rgba(255,255,255,.12);color:#e6c98c;border:1px solid rgba(230,201,140,.35)}
.product-page .dp-return-sub{font-size:20px;line-height:1.65;color:#dce4f0;max-width:580px;margin:0 auto 24px;font-weight:500;word-break:keep-all}
.product-page .dp-return-pill{display:inline-block;background:rgba(230,201,140,.16);border:1px solid rgba(230,201,140,.5);color:#f0d8a4;font-size:16px;font-weight:800;padding:8px 24px;border-radius:999px;margin-bottom:14px}
.product-page .dp-return-phone{font-size:40px;font-weight:800;letter-spacing:.8px;color:#ffffff;margin:0 0 36px;font-variant-numeric:tabular-nums}
.product-page .dp-return-steps{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;max-width:748px;margin:0 auto}
.product-page .dp-return-card{background:rgba(255,255,255,.06);border-radius:16px;padding:22px 16px;border:1px solid rgba(255,255,255,.14);display:flex;flex-direction:column;align-items:center;gap:14px}
.product-page .dp-return-card strong{font-size:18px;color:#ffffff;font-weight:800}
.product-page .dp-return-art{width:100%;height:140px;border-radius:12px;background:rgba(255,255,255,.94);display:flex;align-items:center;justify-content:center;overflow:hidden}
.product-page .dp-return-policy{display:grid;grid-template-columns:1fr;gap:16px;max-width:720px;margin:0 auto 36px;text-align:left}
.product-page .dp-return-policy-col{background:rgba(255,255,255,.035);border:1px solid rgba(230,201,140,.2);border-left:3px solid #d4b475;border-radius:12px;padding:24px 28px}
.product-page .dp-return-policy-col:first-child{border-left-color:#7fb88e;background:rgba(127,184,142,.05)}
.product-page .dp-return-policy-col strong{display:inline-block;font-size:17px;color:#ebd29c;font-weight:800;margin-bottom:12px;letter-spacing:.3px}
.product-page .dp-return-policy-col:first-child strong{color:#a8dcb5}
.product-page .dp-return-policy-col ul{margin:0;padding-left:18px;font-size:16px;line-height:1.75;color:#dce5df}
.product-page .dp-return-policy-col li+li{margin-top:6px}
.product-page .dp-option-grid.is-hook-list{grid-template-columns:1fr;gap:14px}
.product-page .dp-option-grid.is-hook-list .dp-option{flex-direction:row;align-items:center;justify-content:space-between;padding:22px 28px}
.product-page .dp-option-main{display:flex;flex-direction:column;align-items:flex-start;gap:8px;text-align:left}
.product-page .dp-option-thumb{width:84px;height:84px;border-radius:50%;object-fit:cover;flex:0 0 84px;border:2px solid var(--light)}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-benefits.is-summary{background:var(--light);color:#20251f}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-benefits.is-summary>.dp-kicker{background:var(--accent);color:#fff}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-benefits.is-summary h2{color:#20251f !important}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-benefits.is-summary .dp-points{grid-template-columns:1fr 1fr !important;gap:20px}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-benefits.is-summary .dp-point{display:flex;flex-direction:column;align-items:stretch;text-align:center;padding:0;gap:0;overflow:hidden}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-benefits.is-summary .dp-point-thumb{width:100%;height:220px;border-radius:0;border:0;object-fit:cover;display:block}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-benefits.is-summary .dp-point-copy{align-items:center;text-align:center;padding:18px 20px 22px;gap:10px}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-benefits.is-review-cards{padding:84px 56px;background:var(--light);color:#20251f}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-benefits.is-review-cards h2{color:var(--accent) !important;margin-bottom:10px}
.product-page .dp-review-sub{font-size:20px;color:#3d423c;margin:0 auto 30px;font-weight:600}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-benefits.is-review-cards .dp-point.has-thumb{grid-template-columns:190px 1fr;gap:24px;padding:20px 26px;border-radius:16px;border:1px solid #e4ded4;box-shadow:0 6px 20px rgba(0,0,0,.05)}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-benefits.is-review-cards .dp-point-thumb{width:190px;height:165px;border-radius:12px}
.product-page .dp-review-meta{display:flex;align-items:center;gap:10px;font-size:14px;color:#5f655d;font-weight:600}
.product-page .dp-review-stars{color:#f2b01e;font-size:17px;letter-spacing:1.5px}
.product-page .dp-review-headline{font-size:21px;font-weight:800;color:var(--accent);margin:2px 0 4px;line-height:1.35}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-benefits.is-review-cards .dp-point p{font-size:17px;line-height:1.65;font-weight:400;color:#4a4f48}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-detail-notice h2{color:#e6c98c !important;margin-bottom:14px}
.product-page .dp-section:not([data-skin]):not(.dp-canvas-blank):not(.dp-canvas-photo).dp-detail-notice>.dp-kicker{background:rgba(255,255,255,.12);color:#e6c98c;border:1px solid rgba(230,201,140,.35)}
.product-page .dp-compare-photo{width:100%;height:240px;object-fit:cover;border-radius:10px;margin-bottom:16px;display:block}
.product-page .dp-compare-col.is-normal .dp-compare-photo{filter:grayscale(100%) contrast(1.12) brightness(.94);opacity:.9}
.product-page .dp-compare-col.is-normal{background:#f5f5f3;border-color:#ddddda}

`;
export function DetailPage({ includeBrandCover = true, project, selected, onSelect, selectedElement, selectedElements, onSelectElement, onEditText, onInsertPage, onResizePage, onDeletePage }: { includeBrandCover?: boolean; project: StudioProject; selected?: string; onSelect?: (id: string) => void; selectedElement?: string; selectedElements?: string[]; onDeletePage?:(id:string)=>void; onInsertPage?:(afterId:string,kind:InsertPageKind)=>void; onResizePage?:(id:string,height:number)=>void; onEditText?: (sectionId:string,target:string)=>void; onSelectElement?: (sectionId: string, elementId: string) => void }) {
  const { product, sections } = project; const theme = themes[product.theme];
  function target(section: Section, key: string) {
    if (!onSelectElement) return {};
    return { "data-element": key, className: `dp-edit-target ${selected === section.id && (selectedElement === key || selectedElements?.includes(key)) ? "is-element-selected" : ""}`, role: "button", tabIndex: 0, onDoubleClick:(e:React.MouseEvent<HTMLElement>)=>{if(key==="image" || section.elements?.find(x=>`extra:${x.id}`===key)?.type==="image" || section.elements?.find(x=>`extra:${x.id}`===key)?.type==="divider")return;e.stopPropagation();onEditText?.(section.id,key);}, "aria-label": `${({ title: "제목", body: "본문", kicker: "서브 카피", image: "사진" } as Record<string, string>)[key] || "추가 요소"} 선택`, onClick: (e: React.MouseEvent<HTMLElement>) => { e.stopPropagation(); onSelectElement(section.id, key); }, onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); onSelectElement(section.id, key); } } };
  }
  function image(section: Section) {
    const attributes = target(section, "image");
    const resolvedImage = section.image || (product.images.length && (section.kind === "story" || section.kind === "detail" || section.kind === "shipping") ? product.images[sections.indexOf(section) % product.images.length] : ""); return resolvedImage ? <><img {...attributes} className={`dp-image ${attributes.className || ""}`} style={photoCSS(section.format?.image)} src={resolvedImage} alt={section.title || product.name} />{project.supplyProductId && section.imageMeta && !section.format?.image?.hidden && <figcaption>AI 연출 이미지 · 실제 상품 사진을 함께 확인해주세요</figcaption>}{!section.imageMeta && (section.image.startsWith("/sample-") || section.image.startsWith("/fruit-") || section.image.startsWith("/photos/fruit-")) && !section.format?.image?.hidden && <figcaption>샘플 과일 사진 · 판매 상품 사진으로 교체해주세요</figcaption>}</> : <div {...attributes} className={`dp-no-image ${attributes.className || ""}`} style={photoCSS(section.format?.image)}>상품 사진을 추가해주세요</div>;
  }
  function extras(section: Section) {
    if (!section.elements?.length) return null;
    return <div className="dp-elements" style={section.elements.every(e => e.absolute) ? {margin:0,padding:0} : undefined}>{section.elements.map(element => {
      const attributes = target(section, `extra:${element.id}`);
      const format = element.type === "image" ? element.photoFormat : element.format;
      const position: React.CSSProperties = element.absolute ? { position: "absolute", left: (element.x || 0) + (format?.offsetX || 0), top: (element.y || 0) + (format?.offsetY || 0), width: element.widthPx || 200, maxWidth: "none", margin: 0, zIndex: element.type === "image" ? element.photoFormat?.zIndex ?? 5 : element.format?.zIndex ?? 5 } : {};

      if (element.type === "image") return element.image ? <img key={element.id} {...attributes} className={`dp-extra-photo ${attributes.className || ""}`} src={element.image} alt={element.text || "추가한 상품 사진"} style={{ display: "block", width: "100%", height: 400, objectFit: "cover", margin: "22px auto", ...photoCSS(element.photoFormat), ...position }} /> : <div key={element.id} {...attributes} className={`dp-no-image ${attributes.className || ""}`} style={{...photoCSS(element.photoFormat), ...position}}>사진을 선택해주세요</div>;
      return <div key={element.id} {...attributes} className={`${element.type === "badge" ? `dp-extra-badge ${element.shape || "pill"}` : element.type === "divider" ? "dp-extra-divider" : "dp-extra"} ${attributes.className || ""}`} style={{ ...(element.type === "badge" ? { background: element.background || theme.accent } : {}), ...textCSS(element.format), ...position }}>{element.type === "divider" ? null : <TextContent text={element.text} format={element.format}/>}</div>;
    })}</div>;
  }
  return <div className={`product-page layout-${product.design?.layout || "editorial"}`} style={{ "--accent": theme.accent, "--light": theme.light } as React.CSSProperties}>
    {includeBrandCover && project.supplyProductId && <BrandCover/>}
      {onInsertPage && <PageBoundary afterId="" index={0} disabled={sections.length>=30} onInsert={onInsertPage}/>}
    {(() => {
      let detailIdx = 0;
      let storyIdx = 0;
      let benefitIdx = 0;
      return sections.filter(s => s.visible).map(section => {
        const titleAttributes = target(section, "title"), bodyAttributes = target(section, "body"), kickerAttributes = target(section, "kicker");
        const useCoupangRhythm = !section.canvasMode && !section.format?.skin;
        let variantClass = "";
        if (useCoupangRhythm) {
          if (section.kind === "shipping" && (section.kicker === "교환 및 반품 안내" || section.kicker === "품질" || /교환|반품|이상 시/.test(section.title))) variantClass = "dp-return-guide";
          else if (section.kind === "detail") { if (section.kicker === "비교") variantClass = "dp-detail-compare"; else if (section.kicker === "고객센터" || /필독/.test(section.title)) variantClass = "dp-detail-notice"; else variantClass = ["dp-detail-split-left", "dp-detail-split-right", "dp-detail-macro", "dp-detail-split-left"][detailIdx++ % 4]; }
          else if (section.kind === "benefits") { const bIdx = benefitIdx++; if (section.kicker === "고객 후기" || /후기/.test(section.title)) variantClass = "is-review-cards"; else if (bIdx % 2 === 1) variantClass = "is-summary"; }
          else if (section.kind === "story") variantClass = ["dp-story-banner", "dp-story-timeline", "dp-story-note"][storyIdx++ % 3];
        }
        const heading = <h2 {...titleAttributes} style={textCSS(section.format?.title)}>{section.presentation === "fruit-editorial" && section.kind !== "hero" ? section.title.split("\n").map((line,i,lines)=><span className="dp-heading-line" key={i}>{i===lines.length-1 ? <span className="dp-heading-emphasis"><TextContent text={line} format={section.format?.title}/></span> : <TextContent text={line} format={section.format?.title}/>}</span>) : <TextContent text={section.title} format={section.format?.title}/>}</h2>;
        const kicker = useCoupangRhythm ? null : <p {...kickerAttributes} className={`dp-kicker ${kickerAttributes.className || ""}`} style={textCSS(section.format?.kicker)}>{<TextContent text={section.kicker ?? defaultKickers[section.kind]} format={section.format?.kicker}/>}</p>;
        const body = <p {...bodyAttributes} className={`dp-body ${bodyAttributes.className || ""}`} style={textCSS(section.format?.body)}><TextContent text={section.body} format={section.format?.body}/></p>;
        const renderStepList = (stepClass: string, prefix = "STEP") => {
          const lines = section.body.split("\n").map(l => l.trim()).filter(Boolean);
          return <div {...bodyAttributes} className={`${stepClass} ${bodyAttributes.className || ""}`} style={{ ...textCSS(section.format?.body), display: section.format?.body?.hidden ? "none" : undefined }}>
            {(lines.length ? lines : [section.body]).map((line, i) => { const itemAttrs = target(section, `body:${i}`); return <div {...itemAttrs} className={`dp-step-item ${itemAttrs.className || ""}`} key={i}><span className="dp-step-num">{prefix} {String(i + 1).padStart(2, "0")}</span><p><TextContent text={line} format={{ ...section.format?.body, listStyle: "none", offsetX: undefined, offsetY: undefined, widthPx: undefined, rotation: undefined, opacity: undefined, zIndex: undefined }} /></p></div>; })}
          </div>;
        };
        const renderCompareCards = () => {
          const lines = section.body.split("\n").map(l => l.trim()).filter(Boolean);
          const normalLines = ["유통 단계가 길어 신선도가 떨어지기 쉬움", "개체별 크기·상태 선별 기준이 일정하지 않음"];
          const bestLines = lines.length ? lines : [`${product.name || "산지 직송"} 정품 선별`];
          const cmpImg = section.image || product.images[0] || "";
          const staleImg = "/compare-stale-fruit.png";
          return <div {...bodyAttributes} className={`dp-compare-grid ${bodyAttributes.className || ""}`} style={{ ...textCSS(section.format?.body), display: section.format?.body?.hidden ? "none" : undefined }}>
            <div className="dp-compare-col is-normal"><img className="dp-compare-photo" src={staleImg} alt="일반 유통 과일 비교" /><div className="dp-compare-head">일반 유통 과일</div><ul>{normalLines.map((t, i) => <li key={i}>{t}</li>)}</ul></div>
            <div className="dp-compare-col is-best">{cmpImg && <img className="dp-compare-photo" src={cmpImg} alt={product.name || "산지 직송 선별"} />}<div className="dp-compare-head">{product.name || "산지 직송 선별"}</div><ul>{bestLines.map((t, i) => { const itemAttrs = target(section, `body:${i}`); return <li {...itemAttrs} key={i}>{t}</li>; })}</ul></div>
          </div>;
        };
        const renderFaqCards = () => {
          const rawLines = section.body.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
          const qaItems: { q: string; a: string[] }[] = [];
          for (const line of rawLines) {
            if (/^Q[.\s:]/i.test(line) || qaItems.length === 0) {
              const clean = line.replace(/^Q[.\s:]*/i, "");
              const qMark = clean.indexOf("?");
              if (qMark !== -1 && qMark < clean.length - 1) {
                qaItems.push({ q: clean.slice(0, qMark + 1).trim(), a: [clean.slice(qMark + 1).replace(/^A[.\s:]*/i, "").trim()] });
              } else {
                qaItems.push({ q: clean, a: [] });
              }
            } else {
              qaItems[qaItems.length - 1].a.push(line.replace(/^A[.\s:]*/i, ""));
            }
          }
          return <div {...bodyAttributes} className={`dp-faq-list ${bodyAttributes.className || ""}`} style={{ ...textCSS(section.format?.body), display: section.format?.body?.hidden ? "none" : undefined }}>
            {qaItems.map((item, i) => { const itemAttrs = target(section, `body:${i}`); return <div {...itemAttrs} className={`dp-faq-card ${itemAttrs.className || ""}`} key={i}><div className="dp-faq-q"><span className="dp-qa-badge is-q">Q</span><p>{item.q}</p></div>{item.a.length > 0 && <div className="dp-faq-a"><span className="dp-qa-badge is-a">A</span><p>{item.a.join("\n")}</p></div>}</div>; })}
          </div>;
        };
        const isSplit = variantClass === "dp-detail-split-left" || variantClass === "dp-detail-split-right" || variantClass === "dp-story-note";
        return <Fragment key={section.id}><section data-section={section.id} data-skin={section.format?.skin} className={`dp-section dp-${section.kind} ${variantClass} ${section.canvasMode ? `dp-canvas-${section.canvasMode}` : ""} ${section.presentation || ""} ${selected === section.id && (!onSelectElement || !selectedElement || selectedElement === "section") ? "selected" : ""}`} style={{ minHeight:section.format?.minHeight, background: useCoupangRhythm && section.format?.background === "#ffffff" ? undefined : section.format?.background, paddingTop: section.format?.padding, paddingBottom: section.format?.padding }} role={onSelect && !onSelectElement ? "button" : undefined} tabIndex={onSelect && !onSelectElement ? 0 : undefined} aria-label={onSelect && !onSelectElement ? `${section.title} 섹션 선택` : undefined} onKeyDown={onSelect && !onSelectElement ? e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(section.id); } } : undefined} onClick={() => onSelectElement ? onSelectElement(section.id, "section") : onSelect?.(section.id)}>
          {section.canvasMode ? <>{section.kicker?.trim() && kicker}{section.title.trim() && heading}{section.body.trim() && body}{extras(section)}{(section.image || section.canvasMode==="photo") && image(section)}</>
          : section.kind === "hero" ? <><div className="dp-topline"><span>{product.category}</span><span>산지 직송 · 꼼꼼한 선별</span></div>{kicker}{heading}{body}<div className="dp-hero-badges"><div className="dp-hero-badge"><small>01</small>산지 직송</div><div className="dp-hero-badge"><small>02</small>엄격 선별</div><div className="dp-hero-badge"><small>03</small>안전 포장</div></div>{extras(section)}{image(section)}<div className="dp-hero-foot">{product.name} · 지금 가장 신선한 구성</div></>
          : isSplit ? <div className="dp-split-wrap"><div className="dp-split-media">{image(section)}</div><div className="dp-split-text">{kicker}{heading}{body}{extras(section)}</div></div>
          : <>{kicker}{heading}
            {section.kind === "benefits" ? (() => { const rawPts = section.body.split("\n").map(line => line.trim()).filter(Boolean); const extraPts = [`${product.name}의 신선한 원물 컨디션을 확인하세요.`, "하나씩 살펴 고른 꼼꼼한 선별 기준", "가정용부터 선물용까지 알맞은 구성 선택", "안전한 완충 포장으로 문 앞까지 배송"]; const pts = rawPts.length >= 4 ? (variantClass === "is-summary" ? rawPts.slice(0, 4) : rawPts) : [...rawPts, ...extraPts.slice(rawPts.length, 4)]; return <>{variantClass === "is-review-cards" && <p className="dp-review-sub">고객님들의 솔직한 리얼 후기</p>}<div {...bodyAttributes} data-count={pts.length} className={`dp-points ${bodyAttributes.className || ""}`} style={{...textCSS(section.format?.body), display: section.format?.body?.hidden ? "none" : undefined }}>{pts.map((line, i) => { const thumb = useCoupangRhythm && product.images.length ? product.images[i % product.images.length] : ""; const itemAttrs = target(section, `body:${i}`); const reviewers = ["김*진 님", "이*영 님", "박*현 님", "최*수 님"]; const optList = product.options.split(/\r?\n/).map(o=>o.trim()).filter(Boolean); const optTag = optList.length ? ` (구매옵션: ${optList[i % optList.length]})` : ""; const reviewHeads = ["한 입 베어 물면 느껴지는 신선함!", "산지에서 갓 수확한 듯 싱싱해요", "온 가족 간식으로 매일 찾게 돼요", "선물용으로도 손색없는 구성이에요"]; const splitIdx = line.search(/[|—]/); const rHead = splitIdx !== -1 ? line.slice(0, splitIdx).trim() : reviewHeads[i % reviewHeads.length]; const rBody = splitIdx !== -1 ? line.slice(splitIdx + 1).trim() : line; if (variantClass === "is-review-cards") { return <div {...itemAttrs} className={`dp-point ${thumb ? "has-thumb" : ""} ${itemAttrs.className || ""}`} key={i}>{thumb && <img className="dp-point-thumb" src={thumb} alt="" />}<div className="dp-point-copy"><div className="dp-review-meta"><span className="dp-review-stars">★★★★★</span><span>{reviewers[i % reviewers.length]}{optTag}</span></div><strong className="dp-review-headline">{rHead}</strong><p style={textCSS({...section.format?.body,offsetX:undefined,offsetY:undefined,widthPx:undefined,rotation:undefined,opacity:undefined,zIndex:undefined})}><TextContent text={rBody} format={{...section.format?.body,listStyle:"none",superscript:section.format?.body?.superscript}}/></p></div></div>; } return <div {...itemAttrs} className={`dp-point ${thumb ? "has-thumb" : ""} ${itemAttrs.className || ""}`} key={i}>{thumb ? <img className="dp-point-thumb" src={thumb} alt="" /> : <b>POINT {String(i + 1).padStart(2, "0")}</b>}<div className="dp-point-copy">{thumb && <b>POINT {String(i + 1).padStart(2, "0")}</b>}<p style={textCSS({...section.format?.body,offsetX:undefined,offsetY:undefined,widthPx:undefined,rotation:undefined,opacity:undefined,zIndex:undefined})}><TextContent text={line} format={{...section.format?.body,listStyle:"none",superscript:section.format?.body?.superscript}}/></p></div></div>; })}</div></>; })()
            : section.kind === "options" ? <><div {...bodyAttributes} className={`${useCoupangRhythm ? "dp-option-grid is-hook-list" : ""} ${bodyAttributes.className || ""}`} style={{...textCSS(section.format?.body), display: section.format?.body?.hidden ? "none" : undefined }}>{section.body.split("\n").map(line => line.trim()).filter(Boolean).map((line, i) => { const optThumb = useCoupangRhythm && product.images.length ? product.images[i % product.images.length] : ""; const itemAttrs = target(section, `body:${i}`); return <div {...itemAttrs} key={i} className={`dp-option ${itemAttrs.className || ""}`}><div className="dp-option-main"><span>OPTION {String(i + 1).padStart(2, "0")}</span><p style={textCSS({...section.format?.body,offsetX:undefined,offsetY:undefined,widthPx:undefined,rotation:undefined,opacity:undefined,zIndex:undefined})}><TextContent text={line} format={{...section.format?.body,listStyle:"none",superscript:section.format?.body?.superscript}}/></p></div>{optThumb && <img className="dp-option-thumb" src={optThumb} alt="" />}</div>; })}</div>{product.price && (useCoupangRhythm ? <div className="dp-price-banner"><span>선택 가능 기준가</span><p className="dp-price">{product.price}</p></div> : <p className="dp-price">{product.price}</p>)}{useCoupangRhythm && <div className="dp-spec-table"><div className="dp-spec-row"><b>상품명</b><span>{product.name}</span></div><div className="dp-spec-row"><b>카테고리</b><span>{product.category}</span></div><div className="dp-spec-row"><b>구성 옵션</b><span>{product.options.split("\n").filter(Boolean).join(" / ") || "기본 구성"}</span></div><div className="dp-spec-row"><b>보관 방법</b><span>수령 후 서늘한 곳 또는 냉장 보관</span></div></div>}</>
            : variantClass === "dp-detail-compare" ? renderCompareCards()
            : variantClass === "dp-detail-notice" ? <><p className="dp-notice-lead">신선한 상품과 안전한 배송을 위해 주문 전 확인해 주세요.</p><div {...bodyAttributes} className={`dp-notice-stack ${bodyAttributes.className || ""}`} style={{...textCSS(section.format?.body), display: section.format?.body?.hidden ? "none" : undefined }}>{(() => { const lines = section.body.split(/\r?\n/).map(l => l.trim()).filter(Boolean); return defaultNoticeItems.map((d, i) => { const itemAttrs = target(section, `body:${i}`); const txt = (lines.length >= 4 ? lines[i] : undefined) || d.text; return <div {...itemAttrs} className={`dp-notice-item ${itemAttrs.className || ""}`} key={i}><span className="dp-notice-pill">{String(i + 1).padStart(2, "0")} · {d.label}</span><p>{txt}</p></div>; }); })()}</div></>
            : variantClass === "dp-story-banner" ? (() => { const rawChecks = section.body.split("\n").map(l => l.trim()).filter(Boolean); const fallbackChecks = ["겉만 보고 골랐다가 마른 속살에 아쉬우셨나요.", `${product.name || "산지 과일"} 본연의 진한 과즙만 담았습니다.`, "산지 직송으로 수확 직후의 신선함을 그대로 전합니다.", "크기·표면·선별 기준을 꼼꼼히 확인해 담아냅니다."]; const checks = rawChecks.length >= 4 ? rawChecks : [...rawChecks, ...fallbackChecks.slice(rawChecks.length, 4)]; return <><div {...bodyAttributes} className={`dp-story-checks ${bodyAttributes.className || ""}`} style={{...textCSS(section.format?.body), display: section.format?.body?.hidden ? "none" : undefined }}>{checks.map((line, i) => { const itemAttrs = target(section, `body:${i}`); return <div {...itemAttrs} className={`dp-story-check ${itemAttrs.className || ""}`} key={i}><i>✓</i><span>{line}</span></div>; })}</div><div className="dp-story-callout">{product.name} · 산지 선별 기준을 직접 확인하세요</div></>; })()
            : variantClass === "dp-story-timeline" ? renderStepList("dp-timeline-list", "STEP")
            : variantClass === "dp-return-guide" ? <div {...bodyAttributes} className={bodyAttributes.className || ""} style={{...textCSS(section.format?.body), display: "block" }}>
              <div className="dp-return-policy">
                <div className="dp-return-policy-col"><strong>교환 / 반품이 가능한 경우</strong><ul><li>상품의 불량, 파손, 오배송이 확인된 경우 수령 후 사진 촬영과 함께 고객센터로 접수해 주세요.</li><li>임의로 폐기하여 사진 확인이 불가할 경우 처리가 어려울 수 있습니다.</li></ul></div>
                <div className="dp-return-policy-col"><strong>교환 / 반품이 어려운 경우</strong><ul><li>신선식품 특성상 고객의 단순 변심 또는 주관적 기호(크기·색상·개당 편차 등)에 의한 경우</li><li>수취인 정보 오기재, 장기 부재, 보관 방법 미준수로 상품 가치가 훼손된 경우</li></ul></div>
              </div>
              <p {...target(section, "body:0")} className={`dp-return-sub ${target(section, "body:0").className || ""}`}>{(section.body.split(/\r?\n/)[0]?.trim() && /수령|24시간|사진|접수/.test(section.body.split(/\r?\n/)[0])) ? section.body.split(/\r?\n/)[0].trim() : "수령하신 상품에 이상이 있는 경우 수령일 기준 24시간 이내 아래 사진 3장과 함께 문자로 접수해 주세요 (통화 연결 불가)"}</p>
              <span className="dp-return-pill">고객센터 : 문자전용</span>
              <p {...target(section, "body:1")} className={`dp-return-phone ${target(section, "body:1").className || ""}`}>{(section.body.match(/01\d[-\s]?\d{3,4}[-\s]?\d{4}/)?.[0]) || "010-0000-0000"}</p>
              <div className="dp-return-steps">
                <div className="dp-return-card"><strong>① 운송장</strong><div className="dp-return-art"><svg viewBox="0 0 120 90" width="110" height="82" fill="none"><rect x="14" y="12" width="92" height="66" rx="6" fill="#fff" stroke="#426c4c" strokeWidth="2"/><rect x="24" y="22" width="44" height="8" rx="2" fill="#426c4c"/><path d="M24 40h72M24 50h52M24 60h38" stroke="#9aa69b" strokeWidth="3" strokeLinecap="round"/><rect x="78" y="42" width="18" height="22" rx="2" fill="#dfe7df"/></svg></div></div>
                <div className="dp-return-card"><strong>② 박스 내부 전체</strong><div className="dp-return-art"><svg viewBox="0 0 120 90" width="110" height="82" fill="none"><rect x="16" y="12" width="88" height="66" rx="6" fill="#d9c3a3" stroke="#8a6f4d" strokeWidth="2"/><rect x="24" y="20" width="72" height="50" rx="4" fill="#fff"/><circle cx="38" cy="34" r="8" fill="#c94b3b"/><circle cx="60" cy="34" r="8" fill="#c94b3b"/><circle cx="82" cy="34" r="8" fill="#c94b3b"/><circle cx="38" cy="56" r="8" fill="#c94b3b"/><circle cx="60" cy="56" r="8" fill="#c94b3b"/><circle cx="82" cy="56" r="8" fill="#c94b3b"/></svg></div></div>
                <div className="dp-return-card"><strong>③ 파손 / 불량 부위 1~3장</strong><div className="dp-return-art"><svg viewBox="0 0 120 90" width="110" height="82" fill="none"><circle cx="60" cy="45" r="28" fill="#c94b3b"/><path d="M58 17c2-6 7-9 12-9" stroke="#426c4c" strokeWidth="3" strokeLinecap="round"/><circle cx="52" cy="48" r="8" fill="#5e3a28" opacity=".65"/><path d="M44 26l32 32M76 26L44 58" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity=".8"/></svg></div></div>
              </div>
            </div>
            : useCoupangRhythm && section.kind === "shipping" ? renderStepList("dp-shipping-steps", "CHECK")
            : useCoupangRhythm && section.kind === "faq" ? <>{renderFaqCards()}<div className="dp-guarantee-bar">수령 직후 상품 상태를 확인하시고, 이상 시 사진과 함께 문의해주세요</div></>
            : body}
            {extras(section)}{variantClass !== "dp-detail-compare" && variantClass !== "dp-detail-notice" && variantClass !== "dp-return-guide" && (section.image || (product.images.length && (section.kind === "story" || section.kind === "detail" || section.kind === "shipping"))) && image(section)}
          </>}
          {onResizePage && selected===section.id && <PageResizeHandle id={section.id} onResize={onResizePage}/>}
        </section>{onInsertPage && <PageBoundary afterId={section.id} index={sections.indexOf(section)+1} onDelete={onDeletePage} canDelete={sections.filter(s=>s.visible).length>1} disabled={sections.length>=30} onInsert={onInsertPage}/>}</Fragment>;
      });
    })()}<div className="dp-footer">{product.name} · THANK YOU FOR YOUR CHOICE</div>
  </div>;
}
