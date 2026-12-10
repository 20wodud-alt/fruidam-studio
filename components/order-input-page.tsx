"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check, ClipboardList, Download, HelpCircle, LoaderCircle, Trash2, Upload } from "lucide-react";
import { ServiceHeader } from "@/components/service-header";
import { ServiceFooter } from "@/components/service-footer";
import { OrderSidebarShell } from "@/components/order-sidebar";
import { won, type Member, type ProductMapping, type SupplyProduct } from "@/lib/commerce";
import {
  CUSTOM_REQUIRED_FIELDS,
  PLATFORM_TEMPLATES,
  deleteColumnMapping,
  downloadBasicOrderExcel,
  matchProductAndOption,
  normalizePhone,
  readSavedMappings,
  saveColumnMapping,
  upsertProductMapping,
  type CustomFieldKey,
  type SavedColumnMapping,
} from "@/lib/order-excel";
import "@/app/commerce.css";

type UploadMode = "basic" | "custom" | "platform";

type ParsedOrderRow = {
  id: string;
  rawProduct: string;
  rawOption: string;
  productId: string;
  optionId: string;
  quantity: number;
  unitPrice: number;
  ordererName: string;
  ordererPhone: string;
  recipient: string;
  phone: string;
  postcode: string;
  address: string;
  note: string;
  shippingRegion: "mainland" | "jeju" | "remote";
  issue: string;
};

export function OrderInputPage() {
  const [member, setMember] = useState<Member | null | undefined>(undefined);
  const [products, setProducts] = useState<SupplyProduct[]>([]);
  const [serverMappings, setServerMappings] = useState<ProductMapping[]>([]);
  const [mode, setMode] = useState<UploadMode>("basic");
  const [platformId, setPlatformId] = useState("");
  const [savedMappings, setSavedMappings] = useState<SavedColumnMapping[]>([]);
  const [pendingCustomFile, setPendingCustomFile] = useState<{ name: string; headers: string[]; rows: Record<string, string>[] } | null>(null);
  const [columnMap, setColumnMap] = useState<Partial<Record<CustomFieldKey, string>>>({});
  const [mappingName, setMappingName] = useState("");
  const [parsedRows, setParsedRows] = useState<ParsedOrderRow[]>([]);
  const [showGuide, setShowGuide] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setSavedMappings(readSavedMappings());
    void fetch("/api/commerce", { cache: "no-store" })
      .then(r => r.json())
      .then(d => {
        setMember(d.member || null);
        const approved = Array.isArray(d.products) ? (d.products as SupplyProduct[]).filter(p => p.status === "approved") : [];
        setProducts(approved);
        if (Array.isArray(d.productMappings)) setServerMappings(d.productMappings);
      })
      .catch(() => setMember(null));
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  function validateRow(row: Omit<ParsedOrderRow, "issue">): string {
    if (row.recipient.trim().length < 2) return "받는분 성명 2자 이상 필요";
    if (!/^01[016789]-\d{3,4}-\d{4}$/.test(row.phone)) return "받는분 전화번호 형식 확인";
    if (row.postcode && !/^\d{5}$/.test(row.postcode)) return "우편번호 5자리 숫자 필요";
    if (row.address.trim().length < 7 || /^\d+$/.test(row.address.trim())) return "주소 7자 이상 필요";
    if (!row.productId || !row.optionId) return "상품·옵션 매칭 필요";
    if (row.quantity < 1) return "수량 1개 이상 필요";
    return "";
  }

  function applyMappingToRows(rawRows: Record<string, string>[], map: Partial<Record<CustomFieldKey, string>>) {
    const built: ParsedOrderRow[] = rawRows.map(raw => {
      const get = (k: CustomFieldKey) => {
        const col = map[k];
        return col ? String(raw[col] ?? "").trim() : "";
      };
      const rawProduct = get("productName");
      const rawOption = get("optionName");
      const match = matchProductAndOption(products, rawProduct, rawOption, serverMappings);
      const postcode = get("postcode").replace(/\D/g, "").slice(0, 5);
      const baseAddr = get("address");
      const fullAddress = postcode ? `[${postcode}] ${baseAddr}` : baseAddr;
      const ordererName = get("ordererName");
      const ordererPhone = get("ordererPhone");
      const noteParts = [get("note"), ordererName ? `주문자:${ordererName}${ordererPhone ? `(${ordererPhone})` : ""}` : ""].filter(Boolean);
      const shippingRegion: "mainland" | "jeju" | "remote" = baseAddr.startsWith("제주") ? "jeju" : "mainland";
      const base: Omit<ParsedOrderRow, "issue"> = {
        id: crypto.randomUUID(),
        rawProduct,
        rawOption,
        productId: match.productId,
        optionId: match.optionId,
        quantity: Math.max(1, Number(get("quantity").replace(/\D/g, "")) || 1),
        unitPrice: match.unitPrice,
        ordererName,
        ordererPhone,
        recipient: get("recipient"),
        phone: normalizePhone(get("phone")),
        postcode,
        address: fullAddress,
        note: noteParts.join(" · ").slice(0, 300),
        shippingRegion,
      };
      return { ...base, issue: validateRow(base) };
    });
    setParsedRows(built);
  }

  async function readExcelFile(file: File) {
    setError("");
    if (file.size > 4_000_000) { setError("엑셀 파일은 4MB 이하로 올려주세요."); return; }
    try {
      const { default: ExcelJS } = await import("exceljs");
      const book = new ExcelJS.Workbook();
      await book.xlsx.load(await file.arrayBuffer());
      const sheet = book.worksheets[0];
      if (!sheet || sheet.rowCount < 2) throw new Error("데이터 행이 있는 엑셀 파일이 필요합니다.");
      const headerRow = sheet.getRow(1);
      const headers: string[] = [];
      headerRow.eachCell((cell, colNumber) => {
        headers[colNumber - 1] = String(cell.value ?? "").trim();
      });
      const cleanHeaders = headers.filter(Boolean);
      const rows: Record<string, string>[] = [];
      sheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1) return;
        const record: Record<string, string> = {};
        let hasValue = false;
        headers.forEach((h, idx) => {
          if (!h) return;
          const val = row.getCell(idx + 1).value;
          const str = val === null || val === undefined ? "" : typeof val === "object" && "text" in val ? String(val.text) : String(val);
          if (str.trim()) hasValue = true;
          record[h] = str.trim();
        });
        if (hasValue) rows.push(record);
      });
      if (!rows.length) throw new Error("등록할 주문 행이 없습니다.");

      if (mode === "basic") {
        const autoMap: Partial<Record<CustomFieldKey, string>> = {};
        for (const f of CUSTOM_REQUIRED_FIELDS) {
          const hit = cleanHeaders.find(h => h.replace(/\s+/g, "") === f.label.replace(/\s+/g, ""));
          if (hit) autoMap[f.key] = hit;
        }
        applyMappingToRows(rows, autoMap);
        setToast(`${rows.length}건의 주문을 불러왔습니다. 매칭 결과를 확인하세요.`);
      } else if (mode === "platform") {
        const template = PLATFORM_TEMPLATES.find(p => p.id === platformId);
        if (!template) throw new Error("먼저 플랫폼을 선택해주세요.");
        const autoMap: Partial<Record<CustomFieldKey, string>> = {};
        for (const f of CUSTOM_REQUIRED_FIELDS) {
          const aliases = template.aliases[f.key] || [f.label];
          const hit = cleanHeaders.find(h => aliases.some(a => h.toLowerCase().includes(a.toLowerCase())));
          if (hit) autoMap[f.key] = hit;
        }
        applyMappingToRows(rows, autoMap);
        setToast(`${template.name} 양식에서 ${rows.length}건을 자동 인식했습니다.`);
      } else {
        const matchedSaved = savedMappings.find(m => m.headers.join("|") === cleanHeaders.join("|"));
        if (matchedSaved) {
          applyMappingToRows(rows, matchedSaved.map);
          setPendingCustomFile(null);
          setToast(`저장된 매핑 '${matchedSaved.name}'으로 ${rows.length}건을 불러왔습니다.`);
        } else {
          const guess: Partial<Record<CustomFieldKey, string>> = {};
          for (const f of CUSTOM_REQUIRED_FIELDS) {
            const hit = cleanHeaders.find(h => h.includes(f.label) || f.label.includes(h));
            if (hit) guess[f.key] = hit;
          }
          setColumnMap(guess);
          setMappingName(file.name.replace(/\.xlsx?$/i, ""));
          setPendingCustomFile({ name: file.name, headers: cleanHeaders, rows });
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "엑셀 파일을 읽지 못했습니다. (.xlsx 파일 권장)");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function confirmCustomMapping() {
    if (!pendingCustomFile) return;
    const missing = CUSTOM_REQUIRED_FIELDS.filter(f => f.required && !columnMap[f.key]);
    if (missing.length) {
      setError(`필수 항목을 연결해주세요: ${missing.map(m => m.label).join(", ")}`);
      return;
    }
    setError("");
    if (mappingName.trim()) {
      setSavedMappings(saveColumnMapping({ name: mappingName.trim(), headers: pendingCustomFile.headers, map: columnMap }));
    }
    applyMappingToRows(pendingCustomFile.rows, columnMap);
    setPendingCustomFile(null);
    setToast("열 매핑을 적용해 주문 목록을 생성했습니다.");
  }

  function updateRowProduct(rowId: string, productId: string) {
    const product = products.find(p => p.id === productId);
    const option = product?.options[0];
    setParsedRows(prev => prev.map(r => {
      if (r.id !== rowId) return r;
      const next = { ...r, productId, optionId: option?.id || "", unitPrice: option?.price || 0 };
      return { ...next, issue: validateRow(next) };
    }));
  }

  function updateRowOption(rowId: string, optionId: string) {
    setParsedRows(prev => prev.map(r => {
      if (r.id !== rowId) return r;
      const product = products.find(p => p.id === r.productId);
      const option = product?.options.find(o => o.id === optionId);
      const next = { ...r, optionId, unitPrice: option?.price || 0 };
      return { ...next, issue: validateRow(next) };
    }));
  }

  async function submitParsedOrders() {
    const valid = parsedRows.filter(r => !r.issue);
    if (!valid.length || busy) return;
    if (!member) { window.location.assign("/login"); return; }
    setBusy(true); setError("");
    try {
      const rows = valid.map(r => ({
        productId: r.productId,
        optionId: r.optionId,
        quantity: r.quantity,
        unitPrice: r.unitPrice,
        recipient: r.recipient,
        phone: r.phone,
        address: r.address,
        note: r.note,
        shippingRegion: r.shippingRegion,
      }));
      const res = await fetch("/api/commerce", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "importOrders", rows }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "주문 등록에 실패했습니다.");
      const mappingItems: { excelName: string; excelOption: string; productId: string; productName: string; optionId: string; optionLabel: string }[] = [];
      for (const r of valid) {
        if (!r.rawProduct) continue;
        const prod = products.find(p => p.id === r.productId);
        const opt = prod?.options.find(o => o.id === r.optionId);
        if (prod && opt) {
          const item = {
            excelName: r.rawProduct,
            excelOption: r.rawOption,
            productId: prod.id,
            productName: prod.name,
            optionId: opt.id,
            optionLabel: opt.label,
          };
          upsertProductMapping(item);
          mappingItems.push(item);
        }
      }
      if (mappingItems.length) {
        await fetch("/api/commerce", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "saveProductMappings", items: mappingItems }),
        }).catch(() => {});
      }
      setParsedRows([]);
      setToast(`${valid.length}건의 주문이 등록되었습니다. 주문·배송 관리에서 확인해주세요.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "주문 등록에 실패했습니다.");
    } finally {
      setBusy(false);
    }
  }

  const validCount = parsedRows.filter(r => !r.issue).length;

  return (
    <div className="fd-app">
      <ServiceHeader active="/orders/input" member={member} />
      <OrderSidebarShell activeId="input" member={member}>
        <div className="fd-order-guide-banner">
          <span>엑셀 발주와 상품 매칭 안내</span>
          <button type="button" className="fd-text-link" onClick={() => setShowGuide(!showGuide)}>
            가이드 보기 <ArrowUpRight size={14} />
          </button>
        </div>

        {showGuide && (
          <div className="fd-info-card" style={{ marginBottom: 18 }}>
            <HelpCircle size={18} />
            <div>
              <strong>엑셀 주문입력 방법</strong>
              <p>① 공통 엑셀 양식을 내려받아 작성하거나, ② 내 쇼핑몰 커스텀 엑셀의 열을 한 번만 매핑해 저장하거나, ③ 쿠팡·스마트스토어 등 플랫폼 원본 엑셀을 그대로 업로드하면 산지록 상품과 자동 매칭됩니다.</p>
            </div>
          </div>
        )}

        <h1 className="fd-page-title" style={{ marginBottom: 18 }}>주문입력</h1>

        {error && <div className="fd-alert" role="alert"><span>{error}</span></div>}

        <section className="fd-order-input-card">
          <div className="fd-upload-mode-row" role="radiogroup" aria-label="업로드 방식">
            <strong>업로드 방식</strong>
            <label><input type="radio" name="uploadMode" checked={mode === "basic"} onChange={() => { setMode("basic"); setPendingCustomFile(null); setError(""); }} /> 공통 엑셀 (기본 양식)</label>
            <label><input type="radio" name="uploadMode" checked={mode === "custom"} onChange={() => { setMode("custom"); setError(""); }} /> 커스텀 엑셀</label>
            <label><input type="radio" name="uploadMode" checked={mode === "platform"} onChange={() => { setMode("platform"); setPendingCustomFile(null); setError(""); }} /> 플랫폼 양식</label>
          </div>

          {mode === "basic" && (
            <div className="fd-order-mode-body">
              <p className="fd-mode-desc">엑셀 양식을 다운로드해서 작성 후 업로드하세요.<small>· 공급단가는 1개당 금액으로 입력해주세요.</small></p>
              <div className="fd-format-notice">
                <strong>주문 데이터 형식 안내</strong>
                <ul>
                  <li>이름: 2자 이상</li>
                  <li>주문자 전화번호: 형식 제한 없음 (20자 이내)</li>
                  <li>받는분 전화번호: 010-XXXX-XXXX 등 표준 형식 (하이픈 자동 보정)</li>
                  <li>우편번호: 5자리 숫자</li>
                  <li>주소: 7자 이상 (숫자만 입력 거부)</li>
                </ul>
              </div>
              <div>
                <button type="button" className="fd-button outline small" onClick={() => void downloadBasicOrderExcel(products)}>
                  <Download size={15} /> 기본 엑셀 양식 다운로드
                </button>
              </div>
            </div>
          )}

          {mode === "custom" && (
            <div className="fd-order-mode-body">
              <div className="fd-custom-required-box">
                <div className="fd-between">
                  <strong>커스텀 엑셀 필수 항목</strong>
                  <HelpCircle size={16} />
                </div>
                <div className="fd-required-chips">
                  {CUSTOM_REQUIRED_FIELDS.filter(f => f.required).map(f => <span key={f.key}>{f.label}</span>)}
                </div>
                <small>위 항목이 커스텀 엑셀에 모두 포함되어 있어야 매칭/주문이 가능합니다.</small>
              </div>

              <div className="fd-tip-strip">옵션이 있는 상품은 <strong>옵션까지 정확하게 기재</strong>해야 엑셀 매칭이 수월합니다.</div>

              <div className="fd-format-notice">
                <strong>주문 데이터 형식 안내</strong>
                <ul>
                  <li>이름: 2자 이상</li>
                  <li>주문자 전화번호: 형식 제한 없음 (20자 이내)</li>
                  <li>받는분 전화번호: 010-XXXX-XXXX 등 표준 형식 (하이픈 자동 보정)</li>
                  <li>우편번호: 5자리 숫자</li>
                  <li>주소: 7자 이상 (숫자만 입력 거부)</li>
                </ul>
              </div>

              <div className="fd-between">
                <div>
                  <strong>저장된 매핑 ({savedMappings.length}/20)</strong>
                  <p className="fd-caption" style={{ margin: "4px 0 0" }}>커스텀 엑셀 양식을 처음 사용할 때는 <strong>열 매핑</strong>을 한 번 설정하면, 이후 같은 양식 업로드 시 자동 변환됩니다.</p>
                </div>
                <small className="fd-caption">매핑은 최대 20개까지 저장 가능합니다.</small>
              </div>

              {savedMappings.length > 0 && (
                <div className="fd-saved-mappings">
                  {savedMappings.map(m => (
                    <div key={m.id} className="fd-saved-mapping-chip">
                      <span>{m.name}</span>
                      <button type="button" aria-label={`${m.name} 매핑 삭제`} onClick={() => setSavedMappings(deleteColumnMapping(m.id))}>
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {mode === "platform" && (
            <div className="fd-order-mode-body">
              <p className="fd-mode-desc">
                판매 중인 플랫폼을 고르고, 그 플랫폼에서 받은 <strong>주문 엑셀 원본</strong>을 그대로 올리면 자동으로 인식합니다.
                <small>· 열 매핑 설정이 필요 없습니다. 상품 매칭만 한 번 해두면 다음부터 자동입니다.</small>
              </p>
              <div className="fd-format-notice">
                <strong>안내</strong>
                <ul>
                  <li>플랫폼에서 받은 파일을 <strong>수정하지 말고</strong> 그대로 올리세요.</li>
                </ul>
              </div>
              <label className="fd-order-field" style={{ maxWidth: 320 }}>
                <span>플랫폼(양식) 선택</span>
                <select value={platformId} onChange={e => setPlatformId(e.target.value)}>
                  <option value="">플랫폼을 선택하세요</option>
                  {PLATFORM_TEMPLATES.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </label>
            </div>
          )}

          <input
            ref={fileRef}
            type="file"
            accept=".xlsx"
            hidden
            onChange={e => { const f = e.target.files?.[0]; if (f) void readExcelFile(f); }}
          />

          <button
            type="button"
            className="fd-excel-dropzone"
            disabled={mode === "platform" && !platformId}
            onDragOver={e => e.preventDefault()}
            onDrop={e => {
              e.preventDefault();
              if (mode === "platform" && !platformId) return;
              const f = e.dataTransfer.files?.[0];
              if (f) void readExcelFile(f);
            }}
            onClick={() => fileRef.current?.click()}
          >
            <Upload size={18} />
            <span>
              {mode === "platform" && !platformId
                ? "먼저 플랫폼을 선택하세요"
                : mode === "custom"
                ? "+ 새 매핑 추가 — 엑셀 파일을 드래그하거나 클릭"
                : "엑셀 파일을 드래그하거나 클릭해서 업로드"}
            </span>
          </button>

          {pendingCustomFile && (
            <div className="fd-mapping-editor">
              <div className="fd-between">
                <h3>열 매핑 설정 · {pendingCustomFile.name}</h3>
                <button type="button" className="fd-text-link" onClick={() => setPendingCustomFile(null)}>취소</button>
              </div>
              <div className="fd-mapping-grid">
                {CUSTOM_REQUIRED_FIELDS.map(f => (
                  <label key={f.key} className="fd-order-field">
                    <span>{f.label} {f.required && <em>*</em>}</span>
                    <select value={columnMap[f.key] || ""} onChange={e => setColumnMap({ ...columnMap, [f.key]: e.target.value })}>
                      <option value="">열 선택</option>
                      {pendingCustomFile.headers.map(h => <option key={h} value={h}>{h}</option>)}
                    </select>
                  </label>
                ))}
              </div>
              <div className="fd-mapping-save-row">
                <input value={mappingName} onChange={e => setMappingName(e.target.value)} placeholder="매핑 이름 (저장 시 다음부터 자동 적용)" maxLength={40} />
                <button type="button" className="fd-button small" onClick={confirmCustomMapping}>매핑 적용 및 미리보기</button>
              </div>
            </div>
          )}
        </section>

        {parsedRows.length > 0 && (
          <section className="fd-panel" style={{ marginTop: 22 }}>
            <div className="fd-between" style={{ marginBottom: 14 }}>
              <div>
                <h3>불러온 주문 ({parsedRows.length}건 · 정상 {validCount}건)</h3>
                <p className="fd-caption" style={{ margin: "4px 0 0" }}>공급상품과 옵션이 맞는지 확인한 뒤 일괄 주문 등록을 눌러주세요.</p>
              </div>
              <button type="button" className="fd-button" disabled={busy || !validCount} onClick={() => void submitParsedOrders()}>
                {busy ? <LoaderCircle className="spin" size={16} /> : <ClipboardList size={16} />}
                {validCount}건 일괄 주문 등록
              </button>
            </div>
            <div className="fd-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>상태</th>
                    <th>받는분 · 연락처</th>
                    <th>배송 주소</th>
                    <th>산지록 상품 매칭</th>
                    <th>옵션</th>
                    <th>수량</th>
                    <th>금액</th>
                  </tr>
                </thead>
                <tbody>
                  {parsedRows.map(row => {
                    const matchedProduct = products.find(p => p.id === row.productId);
                    return (
                      <tr key={row.id}>
                        <td>{row.issue ? <span className="fd-status paused">{row.issue}</span> : <span className="fd-status approved">정상</span>}</td>
                        <td>{row.recipient || "-"}<small>{row.phone}</small></td>
                        <td>{row.address}</td>
                        <td>
                          <select value={row.productId} onChange={e => updateRowProduct(row.id, e.target.value)}>
                            {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                          </select>
                        </td>
                        <td>
                          <select value={row.optionId} onChange={e => updateRowOption(row.id, e.target.value)}>
                            {(matchedProduct?.options || []).map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
                          </select>
                        </td>
                        <td>{row.quantity}개</td>
                        <td>{won(row.unitPrice * row.quantity)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </OrderSidebarShell>
      {toast && <div className="fd-toast" role="status"><Check size={17} />{toast}</div>}
      <ServiceFooter />
    </div>
  );
}
