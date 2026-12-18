import type { SupplyProduct } from "@/lib/commerce";

export const CUSTOM_REQUIRED_FIELDS = [
  { key: "productName", label: "품목명", required: true },
  { key: "optionName", label: "옵션명", required: false },
  { key: "quantity", label: "수량", required: true },
  { key: "ordererName", label: "주문자성명", required: true },
  { key: "ordererPhone", label: "주문자전화번호", required: true },
  { key: "recipient", label: "받는분성명", required: true },
  { key: "phone", label: "받는분전화번호", required: true },
  { key: "address", label: "받는분주소", required: true },
  { key: "postcode", label: "받는분우편번호", required: true },
  { key: "note", label: "배송메모", required: false },
] as const;

export type CustomFieldKey = (typeof CUSTOM_REQUIRED_FIELDS)[number]["key"];

export type SavedColumnMapping = {
  id: string;
  name: string;
  headers: string[];
  map: Partial<Record<CustomFieldKey, string>>;
  createdAt: string;
};

export const PLATFORM_TEMPLATES: { id: string; name: string; aliases: Partial<Record<CustomFieldKey, string[]>> }[] = [
  { id: "coupang", name: "쿠팡", aliases: { productName: ["등록상품명", "노출상품명", "상품명"], optionName: ["등록옵션명", "옵션명"], quantity: ["구매수(수량)", "수량"], ordererName: ["구매자", "주문자"], ordererPhone: ["구매자전화번호", "구매자연락처"], recipient: ["수취인이름", "수취인명", "받는분"], phone: ["수취인전화번호", "수취인연락처"], address: ["수취인 주소", "배송지", "주소"], postcode: ["우편번호"], note: ["배송메세지", "배송메모"] } },
  { id: "smartstore", name: "스마트스토어", aliases: { productName: ["상품명"], optionName: ["옵션정보", "옵션명"], quantity: ["수량"], ordererName: ["구매자명"], ordererPhone: ["구매자연락처"], recipient: ["수취인명"], phone: ["수취인연락처1", "수취인연락처"], address: ["통합배송지", "기본배송지"], postcode: ["우편번호"], note: ["배송메세지"] } },
  { id: "toss", name: "토스", aliases: { productName: ["상품명"], optionName: ["옵션명", "옵션"], quantity: ["수량"], ordererName: ["주문자명", "구매자명"], ordererPhone: ["주문자연락처"], recipient: ["수령인명", "수취인명"], phone: ["수령인연락처", "수취인연락처"], address: ["주소", "배송지"], postcode: ["우편번호"], note: ["배송요청사항", "배송메모"] } },
  { id: "baemin", name: "배민", aliases: { productName: ["상품명"], optionName: ["옵션"], quantity: ["수량"], ordererName: ["주문자"], ordererPhone: ["주문자연락처"], recipient: ["수령인"], phone: ["수령인연락처"], address: ["주소"], postcode: ["우편번호"], note: ["요청사항"] } },
  { id: "paldogam", name: "팔도감", aliases: { productName: ["상품명"], optionName: ["옵션명"], quantity: ["수량"], ordererName: ["주문자명"], ordererPhone: ["주문자연락처"], recipient: ["수령인명"], phone: ["수령인연락처"], address: ["배송지주소", "주소"], postcode: ["우편번호"], note: ["배송메모"] } },
  { id: "talkstore", name: "톡스토어", aliases: { productName: ["상품명"], optionName: ["옵션", "옵션명"], quantity: ["수량"], ordererName: ["주문자명"], ordererPhone: ["주문자연락처"], recipient: ["수령인명"], phone: ["수령인연락처1", "수령인연락처"], address: ["배송지주소", "주소"], postcode: ["우편번호"], note: ["배송메모"] } },
  { id: "ebay", name: "이베이(지마켓·옥션)", aliases: { productName: ["상품명"], optionName: ["옵션", "선택사항"], quantity: ["수량"], ordererName: ["구매자명"], ordererPhone: ["구매자휴대폰"], recipient: ["수령인명"], phone: ["수령인휴대폰"], address: ["주소"], postcode: ["우편번호"], note: ["배송시요구사항"] } },
  { id: "temu", name: "테무", aliases: { productName: ["product name", "상품명"], optionName: ["variation", "옵션"], quantity: ["quantity", "수량"], ordererName: ["buyer", "주문자"], ordererPhone: ["buyer phone", "주문자연락처"], recipient: ["recipient", "수령인"], phone: ["phone", "수령인연락처"], address: ["address", "주소"], postcode: ["postal code", "우편번호"], note: ["note", "배송메모"] } },
  { id: "gsshop", name: "GS샵", aliases: { productName: ["상품명"], optionName: ["단품명", "옵션"], quantity: ["수량"], ordererName: ["주문자명"], ordererPhone: ["주문자전화"], recipient: ["수취인명"], phone: ["수취인전화"], address: ["주소"], postcode: ["우편번호"], note: ["배송메모"] } },
  { id: "nshome", name: "NS홈쇼핑", aliases: { productName: ["상품명"], optionName: ["옵션"], quantity: ["수량"], ordererName: ["주문자"], ordererPhone: ["주문자연락처"], recipient: ["수취인"], phone: ["수취인연락처"], address: ["주소"], postcode: ["우편번호"], note: ["배송메모"] } },
  { id: "cjonstyle", name: "CJ온스타일", aliases: { productName: ["상품명"], optionName: ["단품명", "옵션"], quantity: ["수량"], ordererName: ["주문자"], ordererPhone: ["주문자연락처"], recipient: ["수취인"], phone: ["수취인연락처"], address: ["배송지"], postcode: ["우편번호"], note: ["배송메세지"] } },
  { id: "gongyoung", name: "공영홈쇼핑", aliases: { productName: ["상품명"], optionName: ["옵션"], quantity: ["수량"], ordererName: ["주문자"], ordererPhone: ["주문자연락처"], recipient: ["수취인"], phone: ["수취인연락처"], address: ["주소"], postcode: ["우편번호"], note: ["배송메모"] } },
  { id: "lottehome", name: "롯데홈쇼핑", aliases: { productName: ["상품명"], optionName: ["옵션"], quantity: ["수량"], ordererName: ["주문자"], ordererPhone: ["주문자연락처"], recipient: ["수취인"], phone: ["수취인연락처"], address: ["주소"], postcode: ["우편번호"], note: ["배송메모"] } },
  { id: "lottebroadcast", name: "롯데홈쇼핑(방송)", aliases: { productName: ["상품명"], optionName: ["옵션"], quantity: ["수량"], ordererName: ["주문자"], ordererPhone: ["주문자연락처"], recipient: ["수취인"], phone: ["수취인연락처"], address: ["주소"], postcode: ["우편번호"], note: ["배송메모"] } },
  { id: "hyundaihome", name: "현대홈쇼핑", aliases: { productName: ["상품명"], optionName: ["옵션"], quantity: ["수량"], ordererName: ["주문자"], ordererPhone: ["주문자연락처"], recipient: ["수취인"], phone: ["수취인연락처"], address: ["주소"], postcode: ["우편번호"], note: ["배송메모"] } },
  { id: "wshopping", name: "W쇼핑", aliases: { productName: ["상품명"], optionName: ["옵션"], quantity: ["수량"], ordererName: ["주문자"], ordererPhone: ["주문자연락처"], recipient: ["수취인"], phone: ["수취인연락처"], address: ["주소"], postcode: ["우편번호"], note: ["배송메모"] } },
];

const MAPPING_STORAGE_KEY = "sanjirok-custom-excel-mappings-v1";

export function readSavedMappings(): SavedColumnMapping[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(MAPPING_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 20) : [];
  } catch {
    return [];
  }
}

export function saveColumnMapping(entry: Omit<SavedColumnMapping, "id" | "createdAt">): SavedColumnMapping[] {
  const current = readSavedMappings();
  const next: SavedColumnMapping[] = [
    { ...entry, id: crypto.randomUUID(), createdAt: new Date().toISOString() },
    ...current,
  ].slice(0, 20);
  if (typeof window !== "undefined") {
    try { window.localStorage.setItem(MAPPING_STORAGE_KEY, JSON.stringify(next)); } catch {}
  }
  return next;
}

export function deleteColumnMapping(id: string): SavedColumnMapping[] {
  const next = readSavedMappings().filter(m => m.id !== id);
  if (typeof window !== "undefined") {
    try { window.localStorage.setItem(MAPPING_STORAGE_KEY, JSON.stringify(next)); } catch {}
  }
  return next;
}

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 11) return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
  if (digits.length === 10) return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  return raw.trim();
}

export function matchProductAndOption(
  products: SupplyProduct[],
  rawName: string,
  rawOption = "",
  serverMappings?: { excelName: string; excelOption: string; productId: string; optionId: string }[]
) {
  const qName = rawName.trim().toLowerCase();
  const qOpt = rawOption.trim().toLowerCase();
  const pool = serverMappings?.length ? serverMappings : readProductMappings();
  const saved = pool.find(
    m => m.excelName.trim().toLowerCase() === qName && (!m.excelOption || m.excelOption.trim().toLowerCase() === qOpt)
  );
  if (saved) {
    const savedProd = products.find(p => p.id === saved.productId);
    const savedOpt = savedProd?.options.find(o => o.id === saved.optionId) || savedProd?.options[0];
    if (savedProd && savedOpt) {
      return { productId: savedProd.id, optionId: savedOpt.id, unitPrice: savedOpt.price };
    }
  }
  const matched =
    products.find(p => p.name.toLowerCase() === qName) ||
    products.find(p => qName && (p.name.toLowerCase().includes(qName) || qName.includes(p.name.toLowerCase()))) ||
    products[0];
  const option =
    matched?.options.find(o => o.label.toLowerCase() === qOpt) ||
    matched?.options.find(o => qOpt && o.label.toLowerCase().includes(qOpt)) ||
    matched?.options[0];
  return { productId: matched?.id || "", optionId: option?.id || "", unitPrice: option?.price || 0 };
}

export async function downloadBasicOrderExcel(products: SupplyProduct[]) {
  const { default: ExcelJS } = await import("exceljs");
  const book = new ExcelJS.Workbook();
  const sheet = book.addWorksheet("발주등록");
  sheet.columns = [
    { header: "품목명", key: "productName", width: 28 },
    { header: "옵션명", key: "optionName", width: 24 },
    { header: "수량", key: "quantity", width: 10 },
    { header: "주문자성명", key: "ordererName", width: 15 },
    { header: "주문자전화번호", key: "ordererPhone", width: 18 },
    { header: "받는분성명", key: "recipient", width: 15 },
    { header: "받는분전화번호", key: "phone", width: 18 },
    { header: "받는분우편번호", key: "postcode", width: 14 },
    { header: "받는분주소", key: "address", width: 48 },
    { header: "배송메모", key: "note", width: 32 },
  ];
  const sample = products[0];
  sheet.addRow({
    productName: sample?.name || "제주 황금향",
    optionName: sample?.options[0]?.label || "상 10kg / 중대과",
    quantity: 1,
    ordererName: "홍길동",
    ordererPhone: "010-1234-5678",
    recipient: "김철수",
    phone: "010-1111-2222",
    postcode: "10113",
    address: "경기도 김포시 유현로 200 120동 1101호",
    note: "문 앞에 놓아주세요",
  });
  sheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  sheet.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF315B42" } };
  sheet.views = [{ state: "frozen", ySplit: 1 }];
  const buffer = await book.xlsx.writeBuffer();
  const blob = new Blob([new Uint8Array(buffer)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "산지록-기본-주문양식.xlsx";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export type ProductMappingEntry = {
  id: string;
  excelName: string;
  excelOption: string;
  productId: string;
  productName: string;
  optionId: string;
  optionLabel: string;
  updatedAt: string;
};

const PRODUCT_MAPPING_KEY = "sanjirok-product-mappings-v1";

export function readProductMappings(): ProductMappingEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(PRODUCT_MAPPING_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function upsertProductMapping(entry: Omit<ProductMappingEntry, "id" | "updatedAt">): ProductMappingEntry[] {
  const current = readProductMappings();
  const key = `${entry.excelName.trim().toLowerCase()}::${entry.excelOption.trim().toLowerCase()}`;
  const filtered = current.filter(m => `${m.excelName.trim().toLowerCase()}::${m.excelOption.trim().toLowerCase()}` !== key);
  const next: ProductMappingEntry[] = [
    { ...entry, id: crypto.randomUUID(), updatedAt: new Date().toISOString() },
    ...filtered,
  ].slice(0, 200);
  if (typeof window !== "undefined") {
    try { window.localStorage.setItem(PRODUCT_MAPPING_KEY, JSON.stringify(next)); } catch {}
  }
  return next;
}

export function deleteProductMappings(ids: string[]): ProductMappingEntry[] {
  const removeSet = new Set(ids);
  const next = readProductMappings().filter(m => !removeSet.has(m.id));
  if (typeof window !== "undefined") {
    try { window.localStorage.setItem(PRODUCT_MAPPING_KEY, JSON.stringify(next)); } catch {}
  }
  return next;
}
