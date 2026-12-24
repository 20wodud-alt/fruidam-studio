import type { CSSProperties } from "react";
import type { PhotoFormat, Section, TextFormat } from "./studio";
export { fontFamilies } from "./fonts";
import { fontFamilies } from "./fonts";
export const defaultKickers = { hero: "A LITTLE BETTER, EVERY DAY", story: "OUR STORY", benefits: "WHY YOU'LL LOVE IT", detail: "A CLOSER LOOK", options: "CHOOSE YOUR FAVORITE", shipping: "DELIVERY GUIDE", faq: "QUESTIONS & ANSWERS" };
export function textCSS(value?: TextFormat): CSSProperties {
  if (!value) return {};
  return { width:value.widthPx, fontSize: value.fontSize, fontFamily: value.font ? fontFamilies[value.font] : undefined, fontWeight: value.weight, fontStyle: value.italic ? "italic" : undefined, textDecoration: value.underline || value.strike ? [value.underline ? "underline" : "", value.strike ? "line-through" : ""].filter(Boolean).join(" ") : undefined, opacity: value.opacity === undefined ? undefined : value.opacity / 100, WebkitTextStroke: value.strokeWidth ? `${value.strokeWidth}px ${value.strokeColor || "#426c4c"}` : undefined, paintOrder: value.strokeWidth ? "stroke fill" : undefined, textShadow: value.shadow ? `${value.shadowX ?? 2}px ${value.shadowY ?? 3}px ${value.shadowBlur ?? 4}px ${value.shadowColor || "#a2aaa0"}` : undefined, textAlign: value.align, color: value.color, lineHeight: value.lineHeight, letterSpacing: value.letterSpacing, display: value.hidden ? "none" : undefined, position: value.offsetX || value.offsetY || value.zIndex !== undefined ? "relative" : undefined, zIndex: value.zIndex, left: value.offsetX, top: value.offsetY, transform: value.rotation ? `rotate(${value.rotation}deg)` : undefined };
}
export function photoCSS(value?: PhotoFormat): CSSProperties {
  if (!value) return {};
  return { height: value.height, maxHeight: value.height === undefined ? undefined : "none", maxWidth:value.widthPx===undefined?undefined:"none", width: value.widthPx ?? (value.width === undefined ? undefined : `${value.width}%`), borderRadius: value.radius, objectFit: value.fit, objectPosition: value.position, filter: `brightness(${value.brightness ?? 100}%) contrast(${value.contrast ?? 100}%) saturate(${value.saturation ?? 100}%) grayscale(${value.grayscale ? 100 : 0}%)`, opacity: value.opacity === undefined ? undefined : value.opacity / 100, transform: value.flip || value.flipY || value.rotation ? `rotate(${value.rotation || 0}deg) scaleX(${value.flip ? -1 : 1}) scaleY(${value.flipY ? -1 : 1})` : undefined, display: value.hidden ? "none" : undefined, marginLeft: value.widthPx===undefined ? "auto" : `calc(50% - ${value.widthPx/2}px)`, marginRight: value.widthPx===undefined ? "auto" : 0, position: value.offsetX || value.offsetY || value.zIndex !== undefined ? "relative" : undefined, zIndex:value.zIndex, left: value.offsetX, top: value.offsetY };
}
export const defaultNoticeItems = [
  { label: "상품안내", text: "농산물은 중량 기준으로 선별되어 출고됩니다. 생과 특성상 크기·색상·모양에 개체별 차이가 있을 수 있습니다. 상세 이미지는 예시이며 실제 구성은 옵션을 기준으로 합니다." },
  { label: "주문 / 배송", text: "산지 사정 및 기상 상황에 따라 출고 일정이 조정될 수 있습니다. 주소지와 연락처를 정확히 기재해 주시기 바랍니다. 신선 농산물 특성상 단순 변심에 의한 반품은 제한될 수 있습니다." },
  { label: "교환 / 환불", text: "신선식품 수령 후 상품에 이상이 있는 경우 즉시 사진을 첨부해 문의해 주세요. 구매자의 보관 부주의나 단순 기호 차이로 인한 반품은 불가합니다." },
  { label: "고객센터", text: "신선식품 수령 후 이상 시 사진과 함께 문의해 주세요. 농산물 특성상 크기와 색상에 차이가 있을 수 있습니다." },
];
export function bodyItemIndex(target: string): number | null {
  return /^body:\d+$/.test(target) ? Number(target.slice(5)) : null;
}
function splitBodyItems(section: Section): string[] {
  if (section.kind === "faq") {
    const raw = section.body.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const items: string[] = [];
    for (const line of raw) {
      if (/^Q[.\s:]/i.test(line) || items.length === 0) items.push(line);
      else items[items.length - 1] += "\n" + line;
    }
    return items;
  }
  const lines = section.body.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (section.kicker === "고객센터" || /필독/.test(section.title)) {
    return defaultNoticeItems.map((d, i) => (lines.length >= 4 ? lines[i] : undefined) || d.text);
  }
  return lines;
}
export function updateBodyItem(section: Section, index: number, text: string): string {
  const items = splitBodyItems(section);
  while (items.length <= index) items.push("");
  items[index] = section.kind === "faq" ? text.trim() : text.replace(/\r?\n+/g, " ").trim();
  return items.filter(Boolean).join(section.kind === "faq" ? "\n\n" : "\n");
}
export function insertBodyItemAfter(section: Section, index: number, text?: string): string {
  const items = splitBodyItems(section);
  const source = items[index] ?? items.at(-1) ?? "";
  const nextText = (text ?? source).trim();
  if (!nextText) return section.body;
  const insertAt = Math.min(items.length, Math.max(0, index + 1));
  items.splice(insertAt, 0, section.kind === "faq" ? nextText : nextText.replace(/\r?\n+/g, " "));
  return items.filter(Boolean).join(section.kind === "faq" ? "\n\n" : "\n");
}
export function removeBodyItem(section: Section, index: number): { body: string; remaining: number } {
  const items = splitBodyItems(section);
  if (index < 0 || index >= items.length) return { body: section.body, remaining: items.length };
  items.splice(index, 1);
  return { body: items.filter(Boolean).join(section.kind === "faq" ? "\n\n" : "\n"), remaining: items.length };
}
export function elementText(section: Section, target: string) {
  if (target === "title") return section.title;
  if (target === "body") return section.body;
  const idx = bodyItemIndex(target);
  if (idx !== null) return splitBodyItems(section)[idx] ?? "";
  if (target === "kicker") return section.kicker ?? defaultKickers[section.kind];
  return section.elements?.find(e => `extra:${e.id}` === target)?.text || "";
}
export const elementNames: Record<string, string> = { section: "페이지", title: "메인 제목", body: "본문", kicker: "서브 카피", image: "사진" };
