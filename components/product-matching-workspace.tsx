"use client";

import { useCallback, useMemo, useState } from "react";
import { Check, RefreshCw, Search } from "lucide-react";
import { optionName, won, type ProductMapping, type SupplyProduct } from "@/lib/commerce";
import type { ProductMappingEntry } from "@/lib/order-excel";

type ChannelTabName = "전체" | "쿠팡" | "스마트스토어" | "토스쇼핑" | "11번가";

type MarketOption = {
  key: string;
  channel: "coupang" | "smartstore" | "toss" | "11st";
  productId: string;
  productName: string;
  optionId: string;
  optionName: string;
};

const CHANNEL_BADGE: Record<MarketOption["channel"], { label: string; bg: string; fg: string; border: string }> = {
  coupang: { label: "쿠팡", bg: "#fff1f0", fg: "#b42318", border: "#f5c2be" },
  smartstore: { label: "스마트스토어", bg: "#edf7f0", fg: "#1b6e3c", border: "#b9dfc4" },
  toss: { label: "토스쇼핑", bg: "#eef4ff", fg: "#1d4ed8", border: "#c3d5fc" },
  "11st": { label: "11번가", bg: "#fff4ec", fg: "#c2410c", border: "#f7cfa8" },
};

type Props = {
  activeChannel: ChannelTabName;
  channelIntegrations: { channel: string; enabled: boolean; configured: boolean }[];
  products: SupplyProduct[];
  mappings: (ProductMappingEntry & Partial<ProductMapping>)[];
  onMappingsUpdated: (next: (ProductMappingEntry & Partial<ProductMapping>)[]) => void;
  onToast: (message: string) => void;
};

type PickerCandidate = {
  productId: string;
  productName: string;
  supplier: string;
  optionId: string;
  optionLabel: string;
  price: number;
};

export function ProductMatchingWorkspace({
  activeChannel,
  channelIntegrations,
  products,
  mappings,
  onMappingsUpdated,
  onToast,
}: Props) {
  const coupangConfigured = channelIntegrations.some(c => c.channel === "coupang" && c.configured && c.enabled);
  const channelIdMap: Record<Exclude<ChannelTabName, "전체">, MarketOption["channel"]> = {
    쿠팡: "coupang",
    스마트스토어: "smartstore",
    토스쇼핑: "toss",
    "11번가": "11st",
  };
  const selectedChannelConfigured =
    activeChannel === "전체"
      ? channelIntegrations.some(c => c.configured && c.enabled)
      : channelIntegrations.some(c => c.channel === channelIdMap[activeChannel] && c.configured && c.enabled);
  const canFetchProducts = activeChannel === "전체" || activeChannel === "쿠팡";
  const [marketOptions, setMarketOptions] = useState<MarketOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [onlyUnlinked, setOnlyUnlinked] = useState(false);
  const [selectedKey, setSelectedKey] = useState("");

  // Form state for currently selected option
  const [directFulfill, setDirectFulfill] = useState(false);
  const [primaryQuery, setPrimaryQuery] = useState("");
  const [selectedPrimary, setSelectedPrimary] = useState<PickerCandidate | null>(null);
  const [multiplier, setMultiplier] = useState(1);
  const [backupQuery, setBackupQuery] = useState("");
  const [selectedBackup, setSelectedBackup] = useState<PickerCandidate | null>(null);
  const [enabled, setEnabled] = useState(true);
  const [saving, setSaving] = useState(false);

  const flatCandidates = useMemo<PickerCandidate[]>(() => {
    const list: PickerCandidate[] = [];
    for (const p of products) {
      if (p.demo) continue;
      for (const o of p.options) {
        list.push({
          productId: p.id,
          productName: p.name,
          supplier: p.supplier,
          optionId: o.id,
          optionLabel: optionName(o),
          price: o.price,
        });
      }
    }
    return list;
  }, [products]);

  const findMapping = useCallback(
    (name: string, opt: string) => {
      const n = name.trim().toLowerCase();
      const o = opt.trim().toLowerCase();
      return (
        mappings.find(m => m.excelName.toLowerCase() === n && m.excelOption.toLowerCase() === o) ||
        mappings.find(m => m.excelName.toLowerCase() === n && !m.excelOption)
      );
    },
    [mappings],
  );

  function loadFormFor(opt: MarketOption) {
    setSelectedKey(opt.key);
    const saved = findMapping(opt.productName, opt.optionName);
    setDirectFulfill(Boolean(saved?.directFulfill));
    setMultiplier(saved?.quantityMultiplier && saved.quantityMultiplier >= 1 ? saved.quantityMultiplier : 1);
    setEnabled(saved?.enabled !== false);
    if (saved && !saved.directFulfill && saved.productId) {
      const found = flatCandidates.find(c => c.productId === saved.productId && c.optionId === saved.optionId);
      setSelectedPrimary(
        found || {
          productId: saved.productId,
          productName: saved.productName,
          supplier: "연결 상품",
          optionId: saved.optionId,
          optionLabel: saved.optionLabel,
          price: 0,
        },
      );
    } else {
      setSelectedPrimary(null);
    }
    if (saved?.backupProductId && saved.backupOptionId) {
      const foundB = flatCandidates.find(
        c => c.productId === saved.backupProductId && c.optionId === saved.backupOptionId,
      );
      setSelectedBackup(
        foundB || {
          productId: saved.backupProductId,
          productName: saved.backupProductName || "",
          supplier: "예비 상품",
          optionId: saved.backupOptionId,
          optionLabel: saved.backupOptionLabel || "",
          price: 0,
        },
      );
    } else {
      setSelectedBackup(null);
    }
    setPrimaryQuery("");
    setBackupQuery("");
  }

  async function fetchMarketOptions() {
    if (!canFetchProducts) {
      if (!selectedChannelConfigured) {
        onToast(`${activeChannel} API 키를 마이페이지 > 연동 관리에서 먼저 등록해주세요.`);
      } else {
        onToast(`${activeChannel} 상품 목록 불러오기 기능은 준비 중입니다.`);
      }
      return;
    }
    if (!coupangConfigured) {
      onToast(`${activeChannel === "전체" ? "판매 채널" : activeChannel} API 키를 마이페이지 > 연동 관리에서 먼저 등록해주세요.`);
      return;
    }
    setLoading(true);
    setLoadError("");
    try {
      const r = await fetch("/api/channels/coupang/products", { cache: "no-store" });
      const d = await r.json();
      if (!r.ok) {
        setLoadError(d.error || "상품을 불러오지 못했습니다.");
        return;
      }
      const rows: MarketOption[] = [];
      for (const p of Array.isArray(d.products) ? d.products : []) {
        const items = Array.isArray(p.items) ? p.items : [];
        if (items.length) {
          for (const it of items) {
            rows.push({
              key: `coupang-${p.sellerProductId}-${it.vendorItemId}`,
              channel: "coupang",
              productId: String(p.sellerProductId),
              productName: String(p.sellerProductName || ""),
              optionId: String(it.vendorItemId),
              optionName: String(it.itemName || "기본 옵션"),
            });
          }
        } else {
          rows.push({
            key: `coupang-${p.sellerProductId}-default`,
            channel: "coupang",
            productId: String(p.sellerProductId),
            productName: String(p.sellerProductName || ""),
            optionId: String(p.sellerProductId),
            optionName: "상세 옵션 미로드",
          });
        }
      }
      setMarketOptions(rows);
      if (rows.length) loadFormFor(rows[0]);
      onToast(`옵션 ${rows.length}개를 불러왔습니다.`);
    } catch {
      setLoadError("상품 조회 중 네트워크 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  }

  const channelScopedOptions = useMemo(() => {
    if (activeChannel === "전체") return marketOptions;
    const targetId =
      activeChannel === "쿠팡"
        ? "coupang"
        : activeChannel === "스마트스토어"
          ? "smartstore"
          : activeChannel === "토스쇼핑"
            ? "toss"
            : "11st";
    return marketOptions.filter(o => o.channel === targetId);
  }, [marketOptions, activeChannel]);

  const linkedCount = useMemo(
    () => channelScopedOptions.filter(o => Boolean(findMapping(o.productName, o.optionName))).length,
    [channelScopedOptions, findMapping],
  );
  const unlinkedCount = channelScopedOptions.length - linkedCount;

  const visibleOptions = useMemo(
    () => (onlyUnlinked ? channelScopedOptions.filter(o => !findMapping(o.productName, o.optionName)) : channelScopedOptions),
    [channelScopedOptions, onlyUnlinked, findMapping],
  );

  const selectedOption = channelScopedOptions.find(o => o.key === selectedKey) || null;
  const currentSaved = selectedOption ? findMapping(selectedOption.productName, selectedOption.optionName) : undefined;

  const primaryMatches = useMemo(() => {
    const q = primaryQuery.trim().toLowerCase();
    if (!q) return flatCandidates.slice(0, 8);
    return flatCandidates
      .filter(c => `${c.supplier} ${c.productName} ${c.optionLabel}`.toLowerCase().includes(q))
      .slice(0, 12);
  }, [flatCandidates, primaryQuery]);

  const backupMatches = useMemo(() => {
    const q = backupQuery.trim().toLowerCase();
    if (!q) return [];
    return flatCandidates
      .filter(c => `${c.supplier} ${c.productName} ${c.optionLabel}`.toLowerCase().includes(q))
      .slice(0, 8);
  }, [flatCandidates, backupQuery]);

  async function handleSave() {
    if (!selectedOption) return;
    if (!directFulfill && !selectedPrimary) {
      onToast("연결할 거래처 상품을 선택하거나 [직접 발주]를 눌러주세요.");
      return;
    }
    setSaving(true);
    try {
      const r = await fetch("/api/commerce", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "saveProductMappings",
          items: [
            {
              excelName: selectedOption.productName,
              excelOption: selectedOption.optionName,
              channel: selectedOption.channel,
              directFulfill,
              productId: directFulfill ? "" : selectedPrimary?.productId || "",
              productName: directFulfill ? "직접 발주" : selectedPrimary?.productName || "",
              optionId: directFulfill ? "" : selectedPrimary?.optionId || "",
              optionLabel: directFulfill ? "" : selectedPrimary?.optionLabel || "",
              quantityMultiplier: multiplier,
              backupProductId: selectedBackup?.productId || "",
              backupProductName: selectedBackup?.productName || "",
              backupOptionId: selectedBackup?.optionId || "",
              backupOptionLabel: selectedBackup?.optionLabel || "",
              enabled,
            },
          ],
        }),
      });
      const d = await r.json();
      if (!r.ok) {
        onToast(d.error || "매칭 저장에 실패했습니다.");
        return;
      }
      if (Array.isArray(d.productMappings)) onMappingsUpdated(d.productMappings);
      onToast("상품 연결을 저장했습니다.");
    } catch {
      onToast("매칭 저장 중 네트워크 오류가 발생했습니다.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!currentSaved) return;
    if (!window.confirm("이 상품 연결을 해제할까요?")) return;
    setSaving(true);
    try {
      const r = await fetch("/api/commerce", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "deleteProductMappings", ids: [currentSaved.id] }),
      });
      const d = await r.json();
      if (!r.ok) {
        onToast(d.error || "연결 해제에 실패했습니다.");
        return;
      }
      if (Array.isArray(d.productMappings)) onMappingsUpdated(d.productMappings);
      setSelectedPrimary(null);
      setSelectedBackup(null);
      setDirectFulfill(false);
      setMultiplier(1);
      onToast("상품 연결을 해제했습니다.");
    } catch {
      onToast("연결 해제 중 네트워크 오류가 발생했습니다.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {/* Top action bar */}
      <div className="fd-between" style={{ gap: 12, flexWrap: "wrap", alignItems: "center" }}>
        <div className="fd-caption" style={{ fontSize: 13 }}>
          {channelScopedOptions.length > 0 ? (
            <>
              {activeChannel === "전체" ? "전체" : activeChannel} 옵션 <b>{channelScopedOptions.length}개</b> · 연결 <b>{linkedCount}개</b> ·{" "}
              <span style={{ color: unlinkedCount > 0 ? "#b42318" : "#203f30", fontWeight: 700 }}>
                연결 필요 {unlinkedCount}개
              </span>
            </>
          ) : (
            `${activeChannel === "전체" ? "연동된 판매 채널" : activeChannel}의 상품·옵션을 불러와 주문이 오기 전에 미리 거래처 상품과 연결해 두세요.`
          )}
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, color: "#3b4940", cursor: "pointer" }}>
            <input type="checkbox" checked={onlyUnlinked} onChange={e => setOnlyUnlinked(e.target.checked)} />
            연결 필요만
          </label>
          <button type="button" className="fd-button small" disabled={loading} onClick={fetchMarketOptions}>
            <RefreshCw size={13} /> {loading ? "불러오는 중..." : "불러오기"}
          </button>
        </div>
      </div>

      {loadError && canFetchProducts && (
        <div style={{ padding: "10px 14px", borderRadius: 8, background: "#fff5f3", border: "1px solid #f0c9c0", color: "#8c3020", fontSize: 13 }}>
          {loadError}
        </div>
      )}

      {channelScopedOptions.length === 0 ? (
        <div className="fd-panel" style={{ padding: "52px 20px", textAlign: "center" }}>
          <p style={{ margin: "0 0 10px", fontSize: 15, fontWeight: 650, color: "#2c3d32" }}>
            {!selectedChannelConfigured
              ? `${activeChannel === "전체" ? "판매 채널" : activeChannel} 연동이 아직 등록되지 않았습니다.`
              : !canFetchProducts
                ? `${activeChannel} 상품 목록 불러오기 기능은 준비 중입니다.`
                : "상단 [불러오기] 버튼을 눌러 옵션 목록을 가져오세요."}
          </p>
          {!selectedChannelConfigured && (
            <a className="fd-text-link" href="/mypage?tab=integrations" style={{ justifyContent: "center" }}>
              마이페이지 &gt; 연동 관리에서 API 키 등록하기
            </a>
          )}
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "minmax(260px, 380px) 1fr", gap: 16, alignItems: "start" }}>
          {/* Left: market option list */}
          <div
            style={{
              background: "#fff",
              border: "1px solid #dfe5dd",
              borderRadius: 12,
              maxHeight: 580,
              overflowY: "auto",
              padding: 10,
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            {visibleOptions.length === 0 ? (
              <p className="fd-caption" style={{ padding: 16, textAlign: "center", margin: 0 }}>
                표시할 옵션이 없습니다.
              </p>
            ) : (
              visibleOptions.map(opt => {
                const saved = findMapping(opt.productName, opt.optionName);
                const active = opt.key === selectedKey;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => loadFormFor(opt)}
                    style={{
                      textAlign: "left",
                      padding: "10px 12px",
                      borderRadius: 9,
                      border: active ? "1.5px solid #203f30" : "1px solid #e7ece5",
                      background: active ? "#f2f7f1" : "#fff",
                      cursor: "pointer",
                      display: "flex",
                      flexDirection: "column",
                      gap: 4,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "#5c6b61" }}>
                      <span
                        style={{
                          padding: "1px 5px",
                          borderRadius: 4,
                          fontSize: 10,
                          fontWeight: 700,
                          background: CHANNEL_BADGE[opt.channel].bg,
                          color: CHANNEL_BADGE[opt.channel].fg,
                          border: `1px solid ${CHANNEL_BADGE[opt.channel].border}`,
                          flexShrink: 0,
                        }}
                      >
                        {CHANNEL_BADGE[opt.channel].label}
                      </span>
                      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{opt.productName}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                      <strong style={{ fontSize: 13, color: "#1f2e25" }}>{opt.optionName}</strong>
                      {saved ? (
                        <span className="fd-status approved" style={{ fontSize: 10 }}>
                          {saved.directFulfill ? "직접 발주" : "연결됨"}
                        </span>
                      ) : (
                        <span style={{ fontSize: 10, fontWeight: 700, padding: "2px 6px", borderRadius: 4, background: "#fff1f0", color: "#b42318", border: "1px solid #f5c2be" }}>
                          연결 필요
                        </span>
                      )}
                    </div>
                    {saved && !saved.directFulfill && (
                      <div className="fd-caption" style={{ fontSize: 11, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {saved.productName} · {saved.optionLabel} ×{saved.quantityMultiplier || 1}
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>

          {/* Right: detail editor */}
          <div
            style={{
              background: "#fff",
              border: "1px solid #dfe5dd",
              borderRadius: 12,
              padding: 20,
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
          >
            {!selectedOption ? (
              <p className="fd-caption" style={{ margin: 0 }}>왼쪽에서 연결할 옵션을 선택해주세요.</p>
            ) : (
              <>
                <div>
                  <strong style={{ fontSize: 15, color: "#1f2e25" }}>{selectedOption.productName}</strong>
                  <div className="fd-caption" style={{ marginTop: 3 }}>
                    {selectedOption.optionName} · 옵션 {selectedOption.optionId}
                  </div>
                </div>

                {/* Direct fulfill toggle */}
                <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 9, background: "#f7faf6", border: "1px solid #e1e8df", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className={`fd-button small ${directFulfill ? "" : "outline"}`}
                    onClick={() => setDirectFulfill(v => !v)}
                  >
                    {directFulfill ? "✓ 직접 발주 중" : "직접 발주 (자동 발주 안 함)"}
                  </button>
                  <span className="fd-caption">거래처로 발주하지 않고 직접 처리할 옵션이면 켜 두세요.</span>
                </div>

                {!directFulfill && (
                  <>
                    {/* Primary supplier product picker */}
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      <span style={{ fontSize: 13, fontWeight: 700, color: "#203f30" }}>거래처 상품 (산지훅 공급상품)</span>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, border: "1px solid #cfd8cd", borderRadius: 7, padding: "0 10px", height: 38, background: "#fff" }}>
                        <Search size={15} color="#6d7b72" />
                        <input
                          value={primaryQuery}
                          onChange={e => setPrimaryQuery(e.target.value)}
                          placeholder="거래처 상품 검색 (예: 감귤 5kg, 사과)"
                          style={{ border: 0, outline: "none", width: "100%", fontSize: 13 }}
                        />
                      </div>

                      {selectedPrimary && (
                        <div className="fd-between" style={{ padding: "10px 12px", borderRadius: 8, background: "#f2f7f1", border: "1.5px solid #203f30", gap: 8, flexWrap: "wrap" }}>
                          <div style={{ fontSize: 13, color: "#1f2e25" }}>
                            <b>{selectedPrimary.supplier}</b> · {selectedPrimary.productName} ({selectedPrimary.optionLabel})
                            {selectedPrimary.price > 0 ? ` · ${won(selectedPrimary.price)}` : ""}
                          </div>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11, fontWeight: 700, color: "#203f30" }}>
                            <Check size={13} /> 선택됨
                          </span>
                        </div>
                      )}

                      <div style={{ maxHeight: 150, overflowY: "auto", border: "1px solid #e7ece5", borderRadius: 8 }}>
                        {primaryMatches.length === 0 ? (
                          <div className="fd-caption" style={{ padding: 10 }}>검색 결과가 없습니다.</div>
                        ) : (
                          primaryMatches.map(c => (
                            <button
                              key={`${c.productId}-${c.optionId}`}
                              type="button"
                              onClick={() => setSelectedPrimary(c)}
                              style={{
                                width: "100%",
                                textAlign: "left",
                                padding: "8px 10px",
                                border: 0,
                                borderBottom: "1px solid #f0f3ef",
                                background:
                                  selectedPrimary?.productId === c.productId && selectedPrimary?.optionId === c.optionId
                                    ? "#eef4ed"
                                    : "#fff",
                                cursor: "pointer",
                                fontSize: 12,
                                display: "flex",
                                justifyContent: "space-between",
                                gap: 8,
                              }}
                            >
                              <span><b>{c.supplier}</b> · {c.productName} ({c.optionLabel})</span>
                              <span style={{ color: "#4e5e54", whiteSpace: "nowrap" }}>{won(c.price)}</span>
                            </button>
                          ))
                        )}
                      </div>
                    </div>

                    {/* Quantity multiplier */}
                    <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13, fontWeight: 700, color: "#203f30" }}>
                      <span>수량 배수 <small style={{ fontWeight: 400, color: "#617066" }}>(마켓 1개 주문 = 거래처 몇 개, 1~100)</small></span>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={multiplier}
                        onChange={e => setMultiplier(Math.min(100, Math.max(1, Number(e.target.value) || 1)))}
                        style={{ width: 120, height: 36, padding: "0 10px", borderRadius: 7, border: "1px solid #cfd8cd", fontSize: 13 }}
                      />
                    </label>

                    {/* Backup supplier product picker */}
                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                      <span style={{ fontSize: 13, fontWeight: 700, color: "#203f30" }}>
                        예비 거래처 (선택) <small style={{ fontWeight: 400, color: "#617066" }}>기본 거래처 품절 시 대체</small>
                      </span>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, border: "1px solid #cfd8cd", borderRadius: 7, padding: "0 10px", height: 36, background: "#fff" }}>
                        <Search size={14} color="#6d7b72" />
                        <input
                          value={backupQuery}
                          onChange={e => setBackupQuery(e.target.value)}
                          placeholder="예비 거래처 상품 검색"
                          style={{ border: 0, outline: "none", width: "100%", fontSize: 13 }}
                        />
                      </div>
                      {selectedBackup ? (
                        <div className="fd-between" style={{ padding: "7px 10px", borderRadius: 7, background: "#f7faf6", border: "1px solid #dce3da", fontSize: 12 }}>
                          <span>예비: <b>{selectedBackup.productName}</b> ({selectedBackup.optionLabel})</span>
                          <button type="button" className="fd-text-link" style={{ fontSize: 11 }} onClick={() => setSelectedBackup(null)}>지우기</button>
                        </div>
                      ) : (
                        <span className="fd-caption">예비: 지정 안 함 (고르지 않아도 저장됩니다)</span>
                      )}
                      {backupMatches.length > 0 && (
                        <div style={{ maxHeight: 110, overflowY: "auto", border: "1px solid #e7ece5", borderRadius: 7 }}>
                          {backupMatches.map(c => (
                            <button
                              key={`b-${c.productId}-${c.optionId}`}
                              type="button"
                              onClick={() => {
                                setSelectedBackup(c);
                                setBackupQuery("");
                              }}
                              style={{ width: "100%", textAlign: "left", padding: "6px 10px", border: 0, borderBottom: "1px solid #f0f3ef", background: "#fff", cursor: "pointer", fontSize: 12 }}
                            >
                              {c.supplier} · {c.productName} ({c.optionLabel})
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}

                <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, color: "#2c3d32", cursor: "pointer" }}>
                  <input type="checkbox" checked={enabled} onChange={e => setEnabled(e.target.checked)} />
                  이 연결 사용
                </label>

                <div className="fd-between" style={{ gap: 10, paddingTop: 10, borderTop: "1px solid #edf1eb", flexWrap: "wrap" }}>
                  <div>
                    {currentSaved && (
                      <button type="button" className="fd-button outline small" disabled={saving} onClick={handleDelete}>
                        연결 해제
                      </button>
                    )}
                  </div>
                  <button type="button" className="fd-button small" disabled={saving} onClick={handleSave}>
                    {saving ? "저장 중..." : "연결 저장"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
