"use client";
import { useEffect, useState } from "react";
import { Check, ExternalLink, Leaf, LoaderCircle, X } from "lucide-react";
type Status = { configured: boolean; fromEnvironment: boolean; serviceName: string; endpointPath: string; notes: string; stage: "prepared" | "connected" };
export function NongsaroSettings({ onClose }: { onClose: () => void }) {
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<Status>({ configured: false, fromEnvironment: false, serviceName: "", endpointPath: "", notes: "", stage: "prepared" });
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    void fetch("/api/nongsaro-settings")
      .then(async r => { const data = await r.json(); if (!r.ok) throw new Error(data.error); setStatus(data); })
      .catch(() => setError("농사로 설정을 불러오지 못했어요."))
      .finally(() => setLoading(false));
  }, []);
  async function save(clearKey = false) {
    setBusy(true); setError(""); setMessage("");
    try {
      const r = await fetch("/api/nongsaro-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...status, apiKey: key || undefined, clearKey }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error);
      setStatus(data); setKey("");
      setMessage(clearKey ? "농사로 인증키를 제거했어요." : "농사로 설정을 저장했어요. 문구 생성 시 품종·원물 특성을 자연스럽게 반영합니다.");
    } catch (e) { setError(e instanceof Error ? e.message : "설정을 저장하지 못했어요."); }
    finally { setBusy(false); }
  }
  async function testConnection() {
    setTesting(true); setError(""); setMessage("");
    try {
      const r = await fetch("/api/nongsaro?q=" + encodeURIComponent("사과"), { cache: "no-store" });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "조회 테스트에 실패했어요.");
      setMessage(data.message || "농사로 OpenAPI 연결을 확인했어요.");
    } catch (e) { setError(e instanceof Error ? e.message : "농사로 연결 확인에 실패했어요."); }
    finally { setTesting(false); }
  }
  const pending = busy || testing;
  return <fieldset className="integration-fieldset ai-settings-content" disabled={loading || pending} role="tabpanel" aria-label="농사로 설정">
    <div className="ai-settings-status"><Leaf size={20} /><span>농사로 공공데이터 연동<small>{status.configured ? "인증키 등록됨 · 문구 생성 시 품종·원물 특성을 자연스럽게 반영합니다." : "농사로 OpenAPI 인증키를 등록하면 품종 정보를 함께 참고합니다."}</small></span></div>
    <p className="integration-hint">등록된 인증키로 농촌진흥청 농사로 OpenAPI를 조회해 품종·원물 특성을 가져오고, Gemini가 딱딱한 백과사전 문체가 아닌 자연스러운 판매 카피로 녹여냅니다.</p>
    <a className="integration-docs" href="https://www.nongsaro.go.kr/portal/ps/psn/psnj/openApiLst.ps" target="_blank" rel="noreferrer">농사로 OpenAPI 목록·신청·매뉴얼<ExternalLink size={12} /></a>
    <label className="ep-field"><span>농사로 API 인증키</span><input type="password" aria-label="농사로 API 인증키" autoComplete="off" value={key} onChange={e => setKey(e.target.value)} placeholder={status.configured ? "새 키로 변경할 때만 입력" : "농사로에서 발급받은 인증키"} /><small className="integration-field-note">{status.fromEnvironment ? "NONGSARO_API_KEY 환경변수를 사용합니다." : "Gemini 키와 별도로 안전하게 저장합니다."}</small></label>
    <label className="ep-field"><span>사용할 공공데이터 서비스명</span><input aria-label="농사로 서비스명" maxLength={100} value={status.serviceName} onChange={e => setStatus({ ...status, serviceName: e.target.value })} placeholder="예: 품종정보 (varietyInfo)" /></label>
    <label className="ep-field"><span>서비스 경로 · 선택</span><input aria-label="농사로 서비스 경로" maxLength={200} value={status.endpointPath} onChange={e => setStatus({ ...status, endpointPath: e.target.value })} placeholder="/service/varietyInfo/varietyList" /><small className="integration-field-note">비워두면 기본 품종정보 경로(/service/varietyInfo/varietyList)를 사용합니다. 인증키와 쿼리는 넣지 마세요.</small></label>
    <label className="ep-field"><span>연결 후 참고할 정보</span><textarea aria-label="농사로 활용 메모" rows={3} maxLength={1000} value={status.notes} onChange={e => setStatus({ ...status, notes: e.target.value })} placeholder="예: 품종 특성, 과육 식감, 보관 방법 등 어떤 정보를 문구 작성에 참고할지 적어주세요." /></label>
    {status.configured && <button type="button" className="light-button integration-test" disabled={pending} onClick={() => void testConnection()}>{testing ? <LoaderCircle size={14} className="spin" /> : <Check size={14} />}농사로 API 연결 테스트</button>}
    <div className="integration-prepared"><span>현재 상태</span><strong>{status.configured ? "연동 활성화 · 카피 작성에 자동 반영" : "인증키 미등록"}</strong></div>
    {error && <p className="brief-error" role="alert">{error}</p>}{message && <p className="brief-status" role="status"><Check size={13} />{message}</p>}
    <div className="ai-settings-actions">{status.configured && !status.fromEnvironment && <button className="text-button" disabled={pending} onClick={() => void save(true)}><X size={12} />인증키 제거</button>}<button className="light-button" onClick={onClose}>닫기</button><button className="dark-button" disabled={pending} onClick={() => void save()}>{busy ? <LoaderCircle size={14} className="spin" /> : <Check size={14} />}설정 저장</button></div>
  </fieldset>;
}
