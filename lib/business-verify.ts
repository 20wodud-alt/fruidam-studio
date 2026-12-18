const BIZ_WEIGHTS = [1, 3, 7, 1, 3, 7, 1, 3, 5];

export function formatBusinessNumber(raw: string) {
  const digits = raw.replace(/\D/g, "").slice(0, 10);
  if (digits.length <= 3) return digits;
  if (digits.length <= 5) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  return `${digits.slice(0, 3)}-${digits.slice(3, 5)}-${digits.slice(5)}`;
}

export function formatPhoneNumber(raw: string) {
  const digits = raw.replace(/\D/g, "").slice(0, 11);
  if (digits.startsWith("02")) {
    if (digits.length <= 2) return digits;
    if (digits.length <= 5) return `${digits.slice(0, 2)}-${digits.slice(2)}`;
    if (digits.length <= 9) return `${digits.slice(0, 2)}-${digits.slice(2, 5)}-${digits.slice(5)}`;
    return `${digits.slice(0, 2)}-${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  if (digits.length <= 3) return digits;
  if (digits.length <= 7) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
}

export function isValidBusinessNumberChecksum(raw: string) {
  const digits = raw.replace(/\D/g, "");
  if (digits.length !== 10) return false;
  const nums = digits.split("").map(Number);
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += nums[i] * BIZ_WEIGHTS[i];
  }
  sum += Math.floor((nums[8] * 5) / 10);
  const check = (10 - (sum % 10)) % 10;
  return check === nums[9];
}

export function isNtsApiConfigured() {
  return Boolean(process.env.DATA_GO_KR_SERVICE_KEY?.trim());
}

export async function verifyBusinessWithNts(input: {
  businessNumber: string;
  representative: string;
  openingDate: string;
  businessName?: string;
}) {
  const bNo = input.businessNumber.replace(/\D/g, "");
  const startDt = input.openingDate.replace(/\D/g, "");
  const pNm = input.representative.trim();

  if (!isValidBusinessNumberChecksum(bNo)) {
    return {
      ok: false,
      verified: false,
      mode: "checksum" as const,
      message: "사업자등록번호 10자리 검증번호가 올바르지 않습니다. 번호를 다시 확인해주세요.",
    };
  }

  const serviceKey = (process.env.DATA_GO_KR_SERVICE_KEY || "").trim();
  if (!serviceKey) {
    return {
      ok: true,
      verified: true,
      mode: "checksum" as const,
      message:
        "사업자등록번호 형식 검증을 통과했습니다. (국세청 실시간 진위확인을 쓰려면 DATA_GO_KR_SERVICE_KEY를 추가해주세요.)",
    };
  }

  if (startDt.length !== 8 || !pNm) {
    return {
      ok: false,
      verified: false,
      mode: "nts" as const,
      message: "국세청 진위확인을 위해 대표자명과 개업일자(8자리)를 입력해주세요.",
    };
  }

  const url = `https://api.odcloud.kr/api/nts-businessman/v1/validate?serviceKey=${encodeURIComponent(
    serviceKey
  )}`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      businesses: [
        {
          b_no: bNo,
          start_dt: startDt,
          p_nm: pNm,
          b_nm: (input.businessName || "").trim(),
        },
      ],
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      typeof data?.msg === "string"
        ? data.msg
        : "국세청 사업자 진위확인 API 호출에 실패했습니다."
    );
  }

  const item = Array.isArray(data?.data) ? data.data[0] : null;
  if (!item) {
    throw new Error("국세청 조회 응답을 확인할 수 없습니다.");
  }

  const isValid = item.valid === "01";
  const statusText = item.status?.b_stt || "";
  const statusCode = item.status?.b_stt_cd || "";

  if (!isValid) {
    return {
      ok: false,
      verified: false,
      mode: "nts" as const,
      message:
        item.valid_msg || "국세청 등록 정보(사업자번호·대표자·개업일자)와 일치하지 않습니다.",
    };
  }

  if (statusCode && statusCode !== "01") {
    return {
      ok: false,
      verified: false,
      mode: "nts" as const,
      message: `현재 '${statusText || "휴·폐업"}' 상태의 사업자입니다. 계속사업자만 등록 가능합니다.`,
    };
  }

  return {
    ok: true,
    verified: true,
    mode: "nts" as const,
    statusText: statusText || "계속사업자",
    taxType: item.status?.tax_type || "",
    message: `국세청 확인 완료 (${statusText || "계속사업자"}${
      item.status?.tax_type ? ` · ${item.status.tax_type}` : ""
    })`,
  };
}
