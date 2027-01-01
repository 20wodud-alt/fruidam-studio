export type SeasonalProduce = {
  id: string;
  name: string;
  category: "과일" | "농산" | "수산" | "김치류";
  months: number[];
  peakNote: string;
  status: "upcoming" | "active" | "ending" | "year_round";
  priceDirection: "up" | "down";
  priceChangePct: number;
  searchQuery: string;
};

export type MarketTrendItem = {
  id: string;
  market: "가락" | "강서" | "구리" | "대구북부" | "부산반여";
  name: string;
  variety: string;
  spec: string;
  date: string;
  priceDirection: "up" | "down";
  priceChangePct: number;
  volumeDirection: "up" | "down";
  volumeChangePct: number;
  yoyPriceText: string;
  yoyVolumeText: string;
  priceSeries: number[];
  volumeSeries: number[];
};

export const seasonalCalendarData: SeasonalProduce[] = [
  { id: "gamhong", name: "문경 감홍사과", category: "과일", months: [10, 11], peakNote: "10~11월 집중 수확 · 고당도 프리미엄", status: "ending", priceDirection: "up", priceChangePct: 8.4, searchQuery: "감홍" },
  { id: "hwanggeum", name: "제주 황금향", category: "과일", months: [11, 12], peakNote: "11~12월 제철 · 얇은 껍질과 풍부한 과즙", status: "active", priceDirection: "up", priceChangePct: 5.2, searchQuery: "황금향" },
  { id: "josaeng", name: "제주 조생감귤", category: "과일", months: [11, 12, 1], peakNote: "11~1월 출하 · 새콤달콤 균형 잡힌 맛", status: "active", priceDirection: "down", priceChangePct: 4.1, searchQuery: "감귤" },
  { id: "busa", name: "부사(후지) 사과", category: "과일", months: [11, 12, 1, 2, 3], peakNote: "겨울~초봄 저장 출하 · 아삭한 식감", status: "active", priceDirection: "up", priceChangePct: 3.6, searchQuery: "사과" },
  { id: "hallabong", name: "제주 한라봉", category: "과일", months: [12, 1, 2, 3], peakNote: "12월 하순 숙성 시작 · 설 선물 주력", status: "upcoming", priceDirection: "up", priceChangePct: 6.8, searchQuery: "한라봉" },
  { id: "redhyang", name: "제주 레드향", category: "과일", months: [1, 2, 3], peakNote: "1~2월 최성기 · 명절 선물 인기 품목", status: "upcoming", priceDirection: "up", priceChangePct: 9.1, searchQuery: "레드향" },
  { id: "strawberry", name: "논산 설향 딸기", category: "과일", months: [12, 1, 2, 3, 4], peakNote: "12~3월 물량 증가 · 겨울철 검색량 1위", status: "active", priceDirection: "down", priceChangePct: 7.3, searchQuery: "딸기" },
  { id: "daebong", name: "영암 대봉감", category: "과일", months: [10, 11, 12], peakNote: "12월 초 출하 마무리 · 홍시용 인기", status: "ending", priceDirection: "up", priceChangePct: 12.5, searchQuery: "대봉" },
  { id: "bae", name: "나주 신고배", category: "과일", months: [9, 10, 11, 12, 1, 2], peakNote: "가을~설 명절 저장 배 · 선물세트 필수", status: "active", priceDirection: "up", priceChangePct: 4.8, searchQuery: "배" },
  { id: "carrot", name: "제주 구좌당근", category: "농산", months: [11, 12, 1, 2, 3], peakNote: "12~2월 월동 당근 수확기", status: "active", priceDirection: "down", priceChangePct: 3.2, searchQuery: "당근" },
  { id: "sweetpotato", name: "해남 꿀고구마", category: "농산", months: [10, 11, 12, 1, 2, 3], peakNote: "겨울 간식 수요 지속 · 숙성 당도 상승", status: "active", priceDirection: "up", priceChangePct: 2.9, searchQuery: "고구마" },
  { id: "kimchi", name: "김장 포기김치 · 절임배추", category: "김치류", months: [11, 12], peakNote: "11~12월 김장철 · 10kg 대용량 수요", status: "active", priceDirection: "up", priceChangePct: 6.1, searchQuery: "김치" },
  { id: "chamoe", name: "성주 꿀참외", category: "과일", months: [3, 4, 5, 6, 7], peakNote: "봄~여름 주력 과일", status: "upcoming", priceDirection: "down", priceChangePct: 2.1, searchQuery: "참외" },
  { id: "peach", name: "복숭아(백도·황도)", category: "과일", months: [7, 8, 9], peakNote: "한여름 제철 · 빠른 출고 필수", status: "upcoming", priceDirection: "up", priceChangePct: 5.0, searchQuery: "복숭아" },
  { id: "shine", name: "샤인머스캣", category: "과일", months: [8, 9, 10, 11, 12], peakNote: "추석~연말까지 저장 출하", status: "ending", priceDirection: "down", priceChangePct: 5.4, searchQuery: "샤인머스캣" },
  { id: "oyster", name: "통영 생굴", category: "수산", months: [11, 12, 1, 2], peakNote: "겨울철 제철 수산 · 김장·구이용", status: "active", priceDirection: "up", priceChangePct: 4.5, searchQuery: "굴" },
];

export function currentKstMonth(now = new Date()): number {
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return kst.getUTCMonth() + 1;
}

export function deriveSeasonalStatus(
  months: number[],
  month: number,
): "upcoming" | "active" | "ending" | null {
  const nextMonth = month === 12 ? 1 : month + 1;
  const inNow = months.includes(month);
  const inNext = months.includes(nextMonth);
  if (inNow && !inNext) return "ending";
  if (inNow) return "active";
  if (inNext) return "upcoming";
  return null;
}

export const yearRoundItems = [
  "사과(저장 부사)", "완숙토마토 · 대추방울토마토", "양파 · 감자", "아삭이고추 · 청양고추",
  "파프리카 · 오이", "배추 · 김치류", "국내산 표고버섯 · 새송이", "고등어 · 갈치(냉동)",
];

export const fallbackMarketTrends: MarketTrendItem[] = [
  {
    id: "garak-mandarin",
    market: "가락",
    name: "감귤",
    variety: "조생감귤(노지)",
    spec: "특 · 5kg 상자",
    date: "12/03 거래",
    priceDirection: "down",
    priceChangePct: 4.2,
    volumeDirection: "up",
    volumeChangePct: 18.4,
    yoyPriceText: "작년보다 6% 낮음",
    yoyVolumeText: "작년보다 물량 12% 많음",
    priceSeries: [64, 63, 62, 61, 59, 60, 58, 57, 56, 57],
    volumeSeries: [35, 42, 48, 52, 50, 61, 68, 72, 75, 84],
  },
  {
    id: "gangseo-apple",
    market: "강서",
    name: "사과",
    variety: "부사(후지)",
    spec: "특 · 10kg 상자",
    date: "12/03 거래",
    priceDirection: "up",
    priceChangePct: 5.8,
    volumeDirection: "up",
    volumeChangePct: 9.2,
    yoyPriceText: "작년보다 4% 높음",
    yoyVolumeText: "작년보다 물량 5% 많음",
    priceSeries: [52, 53, 55, 54, 57, 58, 59, 61, 62, 64],
    volumeSeries: [45, 48, 44, 52, 56, 58, 55, 60, 63, 66],
  },
  {
    id: "busan-persimmon",
    market: "부산반여",
    name: "단감",
    variety: "부유",
    spec: "상 · 10kg 상자",
    date: "12/03 거래",
    priceDirection: "up",
    priceChangePct: 11.4,
    volumeDirection: "down",
    volumeChangePct: 6.3,
    yoyPriceText: "작년보다 9% 높음",
    yoyVolumeText: "작년보다 물량 8% 적음",
    priceSeries: [44, 46, 48, 47, 50, 52, 55, 56, 59, 62],
    volumeSeries: [72, 68, 65, 62, 60, 58, 54, 52, 51, 48],
  },
  {
    id: "guri-strawberry",
    market: "구리",
    name: "딸기",
    variety: "설향",
    spec: "특 · 2kg 상자",
    date: "12/03 거래",
    priceDirection: "down",
    priceChangePct: 7.5,
    volumeDirection: "up",
    volumeChangePct: 24.6,
    yoyPriceText: "작년보다 3% 낮음",
    yoyVolumeText: "작년보다 물량 19% 많음",
    priceSeries: [82, 80, 79, 77, 75, 74, 72, 70, 69, 67],
    volumeSeries: [22, 26, 30, 36, 42, 48, 55, 62, 70, 78],
  },
  {
    id: "daegu-radish",
    market: "대구북부",
    name: "무",
    variety: "월동무",
    spec: "특 · 20kg",
    date: "12/03 거래",
    priceDirection: "down",
    priceChangePct: 8.9,
    volumeDirection: "up",
    volumeChangePct: 15.1,
    yoyPriceText: "작년보다 11% 낮음",
    yoyVolumeText: "작년보다 물량 14% 많음",
    priceSeries: [60, 58, 59, 56, 54, 53, 51, 50, 48, 47],
    volumeSeries: [40, 44, 46, 50, 55, 58, 62, 65, 68, 72],
  },
  {
    id: "garak-pear",
    market: "가락",
    name: "배",
    variety: "신고",
    spec: "특 · 7.5kg 상자",
    date: "12/03 거래",
    priceDirection: "up",
    priceChangePct: 4.3,
    volumeDirection: "down",
    volumeChangePct: 3.8,
    yoyPriceText: "작년보다 5% 높음",
    yoyVolumeText: "작년보다 물량 4% 적음",
    priceSeries: [58, 58, 60, 61, 60, 62, 63, 64, 65, 66],
    volumeSeries: [58, 56, 55, 54, 56, 53, 52, 51, 50, 49],
  },
];
