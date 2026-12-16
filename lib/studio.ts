import type { SkinId } from "./design-skins";
import { applyFruitEditorialStyle } from "./reference-style-guide";
import { fruitReferenceContext } from "./fruit-reference";
import type { FontId } from "./fonts";
import { writeLocalCopy } from "./copywriter";
export type SectionKind = "hero" | "story" | "benefits" | "detail" | "options" | "shipping" | "faq";
export type PhotoDirection = { mode: "original" | "mixed"; people: boolean; instructions: string };
export type DesignBrief = { coupangReferences?: string[]; photoDirection?: PhotoDirection; brief: string; briefFileName: string; reviews: string; reviewFileName: string; reviewImage: string; references: string[]; layout: "editorial" | "minimal" };
export const emptyDesignBrief: DesignBrief = { brief: "", briefFileName: "", reviews: "", reviewFileName: "", reviewImage: "", references: [], layout: "editorial" };
export type Product = {
  name: string; category: string; features: string;
  price: string; options: string; images: string[];
  theme: "orchard" | "lavender" | "charcoal" | "forest" | "rose" | "ocean"; length: "15" | "25";
  design?: DesignBrief;
};
export type TextFormat = { opacity?: number; zIndex?: number; strike?: boolean; superscript?: boolean; highlight?: string; strokeWidth?: number; strokeColor?: string; shadow?: boolean; shadowX?: number; shadowY?: number; shadowBlur?: number; shadowColor?: string; curve?: number; listStyle?: "none" | "bullet" | "number"; widthPx?:number; fontSize?: number; font?: FontId; weight?: number; italic?: boolean; underline?: boolean; align?: "left" | "center" | "right"; color?: string; lineHeight?: number; letterSpacing?: number; hidden?: boolean; offsetX?: number; offsetY?: number; rotation?: number; locked?: boolean; groupId?: string };
export type PhotoFormat = { widthPx?:number; height?: number; width?: number; radius?: number; fit?: "cover" | "contain"; position?: "top" | "center" | "bottom"; brightness?: number; contrast?: number; saturation?: number; opacity?: number; flipY?: boolean; grayscale?: boolean; zIndex?: number; flip?: boolean; hidden?: boolean; offsetX?: number; offsetY?: number; rotation?: number; locked?: boolean; groupId?: string };
export type SectionFormat = { skin?: SkinId; minHeight?:number; title?: TextFormat; body?: TextFormat; kicker?: TextFormat; image?: PhotoFormat; background?: string; padding?: number };
export type DesignElement = { id: string; type: "text" | "badge" | "divider" | "image"; text: string; format?: TextFormat; background?: string; shape?: "pill" | "circle" | "box"; image?: string; photoFormat?: PhotoFormat; absolute?: boolean; x?: number; y?: number; widthPx?: number };
export type GeneratedImage = {source:"ai";scene:"farm"|"harvest"|"sorting"|"lifestyle"|"detail"|"packaging";model:string;createdAt:string;originalImage:string};
export type Section = { canvasMode?:"blank"|"photo"; presentation?: "fruit-editorial"; imageDirection?: string; imageMeta?: GeneratedImage; id: string; kind: SectionKind; title: string; body: string; image: string; visible: boolean; reviewed?: boolean; kicker?: string; format?: SectionFormat; elements?: DesignElement[] };
export type CopyReport = { mode: "local" | "openai" | "gemini"; searchEntryPoint?: string; summary: string; reviewInsights: string[]; sources: { title: string; url: string }[]; generatedAt: string };
export type StudioProject = { id: string; product: Product; sections: Section[]; starred: boolean; createdAt: string; updatedAt: string; copyReport?: CopyReport; copyAudit?: import("./copy-audit").CopyAudit; supplyProductId?:string };
export const sectionNames: Record<SectionKind, string> = { hero: "히어로", story: "브랜드 스토리", benefits: "핵심 포인트", detail: "상품 디테일", options: "옵션 안내", shipping: "배송 안내", faq: "자주 묻는 질문" };
export const themes = { orchard: { name: "내추럴 오렌지", accent: "#a35d35", light: "#f5eee5" }, lavender: { name: "소프트 라벤더", accent: "#74608d", light: "#eeeaf5" }, charcoal: { name: "모던 차콜", accent: "#333936", light: "#eceeea" }, forest: {name:"프레시 그린",accent:"#426c4c",light:"#eff5ef"}, rose: {name:"로지 핑크",accent:"#b55468",light:"#fbf0f3"}, ocean: {name:"클리어 블루",accent:"#397c9b",light:"#eef6fa"} };
export const emptyProduct: Product = { name: "", category: "식품 · 농수산물", features: "", price: "", options: "", images: [], theme: "orchard", length: "15" };
export const demoProduct: Product = { name: "제주 햇살 한라봉", category: "식품 · 농수산물", features: "제주에서 자란 제철 한라봉\n손으로 하나씩 살펴 선별한 과일\n산뜻한 향과 풍부한 과즙\n선물하기 좋은 정성스러운 포장", price: "29,800원", options: "가정용 3kg\n선물용 5kg", images: ["/sample-product.svg", "/sample-detail.svg"], theme: "orchard", length: "15" };

export function normalizeSectionLength(value: unknown): Product["length"] { return value === "25" ? "25" : "15"; }

export function generateSections(product: Product): Section[] {
  const lines = product.features.split(/\n/).map(t => t.replace(/^\s*[-•\d.)]+\s*/, "").trim()).filter(Boolean);
  const photo = (index: number) => product.images.length ? product.images[index % product.images.length] : "";
  const feature = (index: number) => lines[index] || "이 부분에 소개할 상품의 특징을 추가해주세요.";
  const specs: Omit<Section, "id" | "visible">[] = [
    { kind: "hero", kicker: "히어로", title: product.name, body: lines[0] || `${product.name}, 지금 가장 신선한 구성으로 만나보세요.`, image: product.images[0] || "" },
    { kind: "story", kicker: "컨셉", title: "엄선된 품질의 한 입,\n산지의 신선함 그대로", body: ["겉만 보고 골랐다가 마른 속살에 아쉬우셨나요.", feature(0) !== "이 부분에 소개할 상품의 특징을 추가해주세요." ? feature(0) : `${product.name} 본연의 진한 과즙만 담았습니다.`, "산지 직송으로 수확 직후의 신선함을 그대로 전합니다.", "크기·표면·선별 기준을 꼼꼼히 확인해 담아냅니다."].join("\n"), image: photo(1) },
    { kind: "benefits", kicker: "고객 후기", title: "실제 구매로 이어지는\n만족 포인트 확인", body: lines.slice(0, 4).join("\n") || "상품의 주요 특징을 입력해주세요.", image: "" },
    { kind: "detail", kicker: "품질", title: "아삭한 과육과\n입안 가득 풍부한 과즙", body: feature(0), image: photo(0) },
    { kind: "detail", kicker: "비교", title: "일반 유통 과일과\n선별 기준이 다릅니다", body: `${feature(1)}\n산지 직송의 신선함으로 차이를 직접 확인해보세요.`, image: photo(1) },
    { kind: "detail", kicker: "크기 비교", title: "과실 크기 및 규격을\n한눈에 비교하세요", body: feature(2) || "소과·중과·대과 크기와 용도를 미리 확인하고 선택하세요.", image: photo(2), imageDirection: "과일 1개를 일반 종이컵 또는 성인 손과 나란히 놓아 크기를 직관적으로 비교할 수 있는 밝은 화이트 배경 스튜디오 컷." },
    { kind: "options", kicker: "옵션", title: "용도와 인원에 맞게\n딱 맞는 구성을 고르세요", body: product.options || "기본 구성\n상세 옵션은 구매 선택창을 확인해주세요.", image: "" },
    { kind: "benefits", kicker: "포인트 요약", title: "한눈에 보는\n핵심 포인트 요약", body: lines.slice(0, 4).join("\n") || "핵심 포인트를 확인해주세요.", image: "" },
    { kind: "story", kicker: "원산지 포인트", title: "100% 국내 산지에서\n유통 단계를 줄여 직송", body: "국내 산지에서 정성껏 재배한 원물을\n불필요한 유통 과정 없이 산지에서 바로 전해드립니다.", image: photo(3), imageDirection: "맑은 햇살 아래 나무에 과일이 탐스럽게 열린 밝은 과수원 산지 풍경 컷." },
    { kind: "detail", kicker: "농부 포인트", title: "하나하나 살피는\n엄격한 선별 기준", body: feature(1) || "원물의 상처와 형태를 꼼꼼히 확인해 정품만 담아냅니다.", image: photo(1), imageDirection: "깨끗한 작업대 위에서 과일의 표면과 상태를 꼼꼼히 살펴 선별하는 밝은 자연광 컷." },
    { kind: "detail", kicker: "환기", title: "아삭한 과즙 가득,\n지금 가장 맛있는 순간", body: feature(3) || `${product.name} 본연의 산뜻한 풍미를 지금 바로 만나보세요.`, image: photo(2), imageDirection: "깨끗한 성인 손에 쥔 탐스러운 과일 클로즈업 컷." },
    { kind: "shipping", kicker: "배송 방법", title: "신선도를 지키는\n안전 완충 포장 배송", body: "충격에 민감한 과일이 다치지 않도록 완충 포장으로 발송합니다.\n수령 직후 박스를 열어 상품 상태를 먼저 확인해주세요.", image: photo(2), imageDirection: "과일이 완충재(난좌)가 깔린 택배 박스 안에 정갈하게 담긴 상단 탑뷰 안전 포장 컷." },
    { kind: "faq", kicker: "FAQ", title: "자주 묻는 질문 안내", body: "Q. 보관은 어떻게 하는 것이 좋나요?\nA. 수령 후 직사광선을 피해 서늘한 곳에 두시거나 냉장 보관해 주세요.\n\nQ. 받아볼 때 크기나 모양이 다 똑같나요?\nA. 농산물은 생물 특성상 개당 크기와 모양에 약간의 차이가 있을 수 있습니다.\n\nQ. 어떤 옵션과 구성이 있나요?\nA. 용도와 인원에 맞춰 가정용/선물용 등 선택 가능한 옵션을 비교해보세요.\n\nQ. 배송 중 파손이나 이상이 있으면 어떻게 하나요?\nA. 수령 직후 상품 상태를 사진으로 찍어 고객센터로 문의해 주시면 빠르게 안내해 드립니다.", image: "" },
    { kind: "detail", kicker: "고객센터", title: "구매 전 필독 안내사항", body: "농산물은 중량 기준으로 선별 출고되며 생과 특성상 크기·색상·모양에 차이가 있을 수 있습니다.\n수령 후 이상 시 즉시 사진을 첨부해 고객센터로 문의해 주세요.", image: "" },
    { kind: "shipping", kicker: "교환 및 반품 안내", title: "교환 및 반품 안내", body: "수령하신 상품에 이상이 있는 경우 수령일 기준 24시간 이내 사진 3장(운송장, 박스 내부 전체, 파손 부위)과 함께 문자로 접수해 주세요.\n010-0000-0000", image: "" },
  ];
  if (product.length === "25") {
    const extra: Omit<Section, "id" | "visible">[] = [
      { kind: "story", title: "상품을 만든 이야기", body: "브랜드의 시작과 상품을 소개하게 된 배경을 추가해주세요.", image: photo(1) },
      { kind: "detail", title: "소재와 원재료를 살펴보세요", body: "소재·원재료·성분 등 확인된 상품 정보를 추가해주세요.", image: photo(2) },
      { kind: "detail", title: "크기와 형태를 한눈에", body: "실제 크기·용량·중량 등 구매에 필요한 정보를 추가해주세요.", image: photo(0) },
      { kind: "story", title: "이렇게 활용해보세요", body: "상품에 맞는 실제 활용 방법이나 사용 장면을 추가해주세요.", image: photo(1) },
      { kind: "detail", title: "나만의 방식으로 즐기는 시간", body: "사용 순서나 함께 활용할 수 있는 아이디어를 추가해주세요.", image: photo(2) },
      { kind: "detail", title: "사진 속 디테일을 확인하세요", body: "상품 사진에 보이는 특징을 구체적으로 설명해주세요.", image: photo(3) },
      { kind: "options", title: "옵션별 구성을 비교해보세요", body: product.options || "선택 가능한 옵션별 차이를 추가해주세요.", image: "" },
      { kind: "story", title: "사용 전 알아두면 좋은 점", body: "상품에 필요한 사용 조건이나 주의사항을 추가해주세요.", image: "" },
      { kind: "faq", title: "자주 궁금해하는 상품 정보", body: "Q. 상품에 대해 더 자세히 알고 싶어요.\n상품별로 자주 받는 질문과 확인된 답변을 추가해주세요.", image: "" },
      { kind: "benefits", title: "기억하고 싶은 상품의 매력", body: lines.join("\n") || "고객에게 전하고 싶은 상품의 매력을 추가해주세요.", image: "" },
    ];
    specs.splice(10, 0, ...extra);
  }
  const localSections = writeLocalCopy(product, specs.map(s => ({ ...s, id: crypto.randomUUID(), visible: true, reviewed: false })));
  const completed = fruitReferenceContext(product) ? applyFruitEditorialStyle(localSections) : localSections;
  const headline = product.design?.brief.match(/^(?:메인\s*문구|헤드라인)\s*[:：]\s*(.+)$/m)?.[1]?.trim();
  const subline = product.design?.brief.match(/^(?:서브\s*문구|서브\s*카피)\s*[:：]\s*(.+)$/m)?.[1]?.trim();
  if (headline) completed[0].title = headline.slice(0, 150);
  if (subline) completed[0].body = subline;
  return completed;
}
