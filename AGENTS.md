<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## API 및 토큰 사용 원칙 (사용자 요청)

- 작업 저장은 사용자 요청으로 Supabase에 연결했습니다. `lib/studio-store.ts`가 `FRUIDAM_STORAGE=supabase`에서 서버 전용 `lib/supabase-storage.ts`를 사용하며, `FRUIDAM_projects`·`FRUIDAM_sections` 테이블과 전용 RPC로 프로젝트 문서와 섹션을 원자적으로 저장합니다. RLS 및 익명/인증 사용자 접근 차단을 유지하고 secret/service_role 키는 Git 제외 `.env.local`에만 둡니다. 장애 시 로컬로 자동 전환하거나 자동 재시도하지 마세요. 현재 로컬 JSON은 이전 전 원본/백업이며 클라우드 수정 내용이 자동 복제되지는 않습니다. Gemini/농사로 키와 사진 파일·생성 이력은 로컬에 유지합니다. 상세 설정·이전·검사는 `docs/supabase.md`를 참고하세요. DB 작업은 Gemini 토큰을 사용하지 않으며 기존 파일의 데이터를 이전할 때 백업과 원문 대조를 유지합니다.

- 구성 도구의 스킨 갤러리는 `components/design-skin-gallery.tsx`와 `lib/design-skins.ts`를 사용합니다. 현재 상품의 글·사진으로 6종을 미리 보여주며 적용 전에는 프로젝트를 바꾸지 않습니다. 현재 페이지/전체 페이지 선택 후 서식만 한 번에 커밋하고 글·사진·이미지 메타데이터·추가 요소·숨김 상태를 유지합니다. `SectionFormat.skin`을 저장 검증하고 `DetailPage`의 공유 skinStyles로 편집·검수·다운로드에 동일하게 표현하세요. AI나 이미지 생성 API는 호출하지 않습니다.

- 레이어는 `components/project-layer-panel.tsx`에서 전체 프로젝트를 페이지별 카드로 보여줍니다. 선택·페이지 이동 후에도 레이어 도구를 유지하고, `lib/project-layers.ts`에서 해당 페이지/요소만 숨김·잠금·삭제하세요. 기본 제목·본문·서브·사진 삭제는 내용을 비우고 렌더링을 숨기며, 추가 요소는 배열에서 제거합니다. 잠긴 요소의 삭제와 마지막 표시 페이지 숨김은 막고 기존 편집 이력으로 실행 취소를 지원합니다. 모든 동작은 로컬 처리입니다.

- 편집 캔버스의 페이지·붙여넣은 요소로 이동할 때는 `lib/canvas-navigation.ts`의 `scrollCanvasToElement`로 바깥 viewport만 세로 스크롤하세요. `scrollIntoView`는 offset 이미지 때문에 `overflow:hidden`인 상세페이지 자체를 가로로 스크롤해 모든 섹션을 왼쪽으로 밀 수 있습니다. 편집 프레임과 product-page의 `overflow:clip`을 유지하고, 사용자가 확대 후 직접 이동한 viewport.scrollLeft는 보존하세요.

- 선택한 글의 샘플형 도구는 `components/text-tools.tsx`, 효과 렌더링은 `components/text-content.tsx`와 `textCSS`에서 처리합니다. 불투명도·겹침 순서·취소선·위 첨자·강조색·목록·외곽선·그림자·곡선은 로컬 서식이며 외부 API를 호출하지 않습니다. 새 TextFormat 속성은 저장 검증과 상세페이지·검수·내보내기에서 함께 유지하세요. 포인트·옵션의 기본 번호 위에 목록 번호를 중복 추가하지 마세요. 글자 크기는 10~120px 범위에서 소수 첫째 자리까지 입력할 수 있습니다.

- 선택한 사진의 샘플형 도구는 `components/image-tools.tsx`에 있습니다. 채우기·맞추기·반전·흑백·불투명도·정렬·순서는 로컬 서식이며, 크롭·선명도 보정·단색 배경 제거는 `/api/image-tools`에서 로컬 Sharp로 처리합니다. 외부 AI 호출이나 토큰 사용이 없습니다. 배경 제거는 가장자리에 연결된 단색 배경 전용이고, 선명도 보정을 AI 해상도 복원으로 표현하지 마세요. 원본 파일은 보존하고 새 파일로 적용하며, AI 사진의 소유 프로젝트·출처 메타데이터도 파생 파일에 유지하세요.

- 새로운 외부 API 연결이나 호출을 추가할 때 사용자에게 용도, 전송 데이터, 비용 영향을 알려주세요.
- 단순 이동·복사·크기·서식 변경 등 가능한 편집은 로컬에서 처리하세요.
- AI 요청에는 필요한 선택 범위와 정보만 보내고, 문구 작성에는 편집 도구 스키마나 스타일 정보를 보내지 마세요. 자유로운 복합 편집 요청에는 필요한 도구를 유지하세요.
- 불필요한 재호출·자동 재시도·검색을 추가하지 마세요. 기존의 명시적인 검색·이미지 생성 요청은 유지하세요.
- 절감률이나 비용은 측정 없이 단정하지 마세요. API 키와 사용자 원문을 로그에 남기지 마세요.
- 현재 음성 인식은 브라우저 Web Speech API, 카피·자연어 편집·이미지 생성·문구 AI 검수는 Gemini입니다. 농사로는 설정 자리만 있으며 실제 조회는 아직 없습니다. 변경 시 이 설명도 갱신하세요.
- 문구 검수는 `/api/copy-audit`의 명시적 버튼 요청으로 실행합니다. Gemini 연결 시 표시 중인 변경 섹션의 문구와 상품 정보·기획안만 한 번 전송하며 오타·맞춤법과 과장 표현 두 항목만 점검합니다. 사용자 요청으로 상단 API 안내 문단과 출처·근거 항목을 삭제했습니다. 문구 검수에서는 검색 설정과 무관하게 Google 검색을 호출하지 않습니다. 카피 작성에서 요청한 기존 검색은 유지합니다. 사진·리뷰 원문·편집 서식은 AI에 보내지 않으며 자동 재시도하지 않습니다. 미연결 시 기본 로컬 점검임을 명시합니다. 진행 상태는 NDJSON 단계 이벤트로 표시합니다.
- `copyAudit` 결과는 현재 활성 저장소(Supabase, 또는 명시적 로컬 모드의 JSON)에 저장합니다. 문구와 상품 정보의 fingerprint가 달라지면 재검수 및 사용자 재확인이 필요합니다. 초록=점검 통과, 주황=주의, 빨강=수정 권장, 회색=판단 미확인입니다. 기존 보고서의 출처 항목은 표시·집계·완료 조건에서 제외하고 오타/과장 결과와 사용자 확인 상태는 재사용합니다. 사용자 섹션 확인은 사실 검증 보증과 구분하며, 모든 표시 섹션의 현재 두 항목 결과와 확인이 있어야 `검수 완료 · 디자인 완성`으로 이동합니다.
- 검수의 수정 제안은 같은 AI 응답에서 target(글 박스)·quote(정확한 원문)·suggestion(교체 문구)으로 받습니다. `lib/apply-copy-suggestion.ts`는 사용자가 누른 한 제안의 선택 위치만 로컬 교체하며, 같은 원문이 여러 곳이면 위치를 직접 선택해야 합니다. 글자 수 제한·원문 변경·숨긴 글 박스를 검사하고 다른 문구·서식·사진은 유지합니다. 적용 후 해당 섹션의 사용자 확인을 해제하며 이전 결과임을 표시한 채 남은 제안을 계속 선택할 수 있습니다. 완료하려면 재검수가 필요합니다. 적용 버튼에서 AI를 재호출하거나 모든 제안을 자동 적용하지 마세요.
- 제안 버튼은 연필 아이콘의 `제안 수정`, 적용 후에는 `제안 수정 완료`입니다. `제안 카피`에는 실제 교체할 완성 문구만 표시하고 '기한을 명시하거나 표현을 수정하는 것을 권장합니다' 같은 설명을 본문에 삽입하지 마세요. 진단 이유는 detail에만 적습니다. `lib/copy-suggestion-format.ts`로 명백한 작성 지시형 제안을 차단하고, 예전 설명형 제안은 적용하지 않고 수동 수정을 안내합니다. 과장 표현은 임의의 수량·기간을 만들지 않고 입력된 사실을 유지한 자연스러운 판매 카피로 바꿉니다.
- 재검수는 문구·상품 정보 fingerprint가 실제 바뀐 섹션과 아직 결과가 없는 섹션만 처리합니다. 변경이 전혀 없으면 버튼을 비활성화하고 클라이언트·서버 양쪽에서 AI 재호출을 막습니다. 이미 검수한 결과는 AI 연결 상태나 예전 설명형 제안 때문에 다시 보내지 않습니다. `최근 제안 수정 취소`는 검수 화면 내 최근 60건의 제안 적용을 역순으로 되돌립니다. 같은 글 박스가 이후 직접 편집되면 덮어쓰지 않고 중단합니다. 원문으로 정확히 돌아오면 당시 검수 결과·사용자 확인을 복원해 다시 검수하지 않아도 됩니다. 재검수 후에도 취소 이력은 유지되며 취소 자체는 AI를 호출하지 않습니다.
- 검수 통과 결과는 섹션 오른쪽 상단의 맞춤법/과장 표현 아이콘으로 모아 표시하며 통과한 녹색 결과 카드는 반복하지 않습니다. 문제가 있는 제안은 `target`에 해당하는 제목·본문·서브 카피·추가 문구 바로 아래에 표시합니다. 예전 보고서는 원문 발췌로 위치를 찾고, 위치를 찾지 못하면 섹션 하단에 별도 표시합니다. `components/review-section-fields.tsx`는 원문 위치를 노란 형광펜으로 표시하되 실제 입력값은 바꾸지 않습니다. textarea/input 위의 투명 입력층과 뒤의 마커가 스크롤·줄바꿈·크기 변경 시 일치해야 합니다. 제안 적용/취소는 기존 로컬 동작을 유지하고 새 AI 호출을 추가하지 않습니다.
- 문구 검수 오른쪽의 기획안·참고 리뷰·레퍼런스·안내 패널은 사용자 요청으로 화면에서 제거했습니다. 대신 `components/review-comparison.tsx`에 실제 DetailPage 미리보기를 표시하며 수정 전/수정 후/나란히 비교 및 확대 보기를 제공합니다. 수정 전 기준은 이번 검수 화면 진입 시의 프로젝트 스냅샷이며 재검수·제안 적용/취소로 갱신하지 않습니다. 오른쪽 글 박스 포커스와 왼쪽 미리보기 선택 섹션을 연결하고 편집 결과를 즉시 반영합니다. 기준/미리보기는 로컬 메모리이며 새 AI 호출을 만들지 않습니다. 삭제된 것은 참고 패널 UI이고 원본 상품·기획안·리뷰 데이터는 유지합니다.
- 데스크톱의 상세페이지 비교 영역은 왼쪽 약 2/3, 문구 검수 영역은 오른쪽 약 1/3 너비입니다. `use-review-navigation.ts`는 오른쪽 카드 읽기 스크롤을 추적하고 제목·본문·서브 카피 클릭/포커스에 맞춰 미리보기 위치를 이동합니다. 같은 섹션을 다시 눌러도 revision으로 재이동하며 해당 글은 녹색 테두리로 표시합니다. 미리보기 내부 스크롤은 오른쪽 문구 선택을 강제로 바꾸지 않습니다. 확대 창·타이핑·선택에 따른 프로그램 스크롤과 사용자 읽기 스크롤이 서로 덮어쓰지 않게 하고, 이벤트·프레임·타이머는 화면 이탈 시 정리합니다.
- 문구 검수의 직접 입력은 `lib/review-copy-drafts.ts`의 글 박스별 임시 편집 상태로 유지합니다. 제목·본문·서브/추가 문구가 실제 바뀌면 입력창 오른쪽에 작은 X 취소·저장 아이콘을 표시하고 Esc 취소/Ctrl+Enter 저장을 지원합니다. 임시 문구는 상세페이지 비교에 즉시 반영하지만 저장 전에는 프로젝트 JSON에 쓰거나 AI에 보내지 않습니다. 취소는 해당 글 박스만 원래 문구로 되돌리며, 저장은 선택한 글 박스만 확정합니다. 저장 대기 항목이 있으면 검수·제안 적용·섹션 확인·검수 완료를 막고 입력창은 계속 편집 가능하게 유지합니다. 형광펜 배경과 입력층은 아이콘 여백까지 동일하게 맞추세요.
- 검수 UI의 `과장 표현` 이름은 사용자 요청으로 `팩트 확인`으로 변경했습니다(내부 category ID는 기존 보고서 호환을 위해 claims 유지). 팩트 확인은 입력 상품 자료와의 정보 일치·과장 여부 대조이며 외부 사실 검증이나 검색을 추가하지 않습니다. 섹션 상단 오른쪽에 맞춤법·팩트 확인 두 아이콘을 항상 같은 위치에 표시하고, 상단 범례와 동일한 색상 변수로 배경·글씨·테두리를 표시합니다: 통과 초록, 주의 주황, 수정 권장 빨강, 미확인/미검수 회색. 같은 항목에 여러 결과가 있으면 수정 권장 > 주의 > 미확인 > 통과 순으로 표시합니다. 상단 중복 확인 상태 문구와 하단 도움말은 제거했으며, 섹션별 확인 버튼도 삭제했습니다.
- 섹션별 `확인 완료/확인 취소` 버튼은 이후 사용자 요청으로 삭제했습니다. 개별 수동 확인 없이 현재 문구에 유효한 검수 결과가 있는 섹션 수로 진행률·미검수 필터를 계산합니다. 모든 표시 섹션의 결과가 있고 저장 대기 문구가 없을 때 전체 `검수 완료 · 디자인 완성` 버튼을 활성화합니다. 주의·수정 권장 결과는 계속 표시하며 임의로 통과나 자동 수정으로 바꾸지 않습니다. 이전 reviewed 값은 데이터 호환을 위해 남아 있어도 UI 진행 조건에 사용하지 않습니다.
- 카피 기본은 `lib/copy-rhythm.ts`의 짧은 두 줄 리듬입니다. 제목 12~28자 안팎 두 줄, 일반 본문 40~60자 안팎 두 줄, 짧은 서브/배지는 한 줄로 씁니다. 옵션·포인트·FAQ는 항목 수와 필요한 상품 정보를 유지하면서 항목별로 간결하게 씁니다. 빈 문단·중복 공백을 없애고 본문 기본 행간 1.6, 제목 1.25로 정리하며 임의의 자간 확장을 하지 않습니다. 명시적인 줄 수·항목 수 요청과 사용자 지정 글자 크기는 유지하고 CSS 잘라내기로 내용을 숨기지 마세요. 이 스타일은 편집·검수 비교·HTML/이미지 내보내기에 공통 적용합니다. 기존 작업 카피를 AI로 다시 쓸 때는 원본을 로컬 백업하고 요청한 작업만 갱신하며 사진·리뷰·편집 도구/스타일 스키마를 보내거나 검색·이미지 호출·자동 재시도를 추가하지 마세요.
- 과일 카피는 작성 중인 품종의 쿠팡 공개 자료를 기존 Gemini 검색 요청에서 참고합니다. 시나노골드 기본 링크 2개는 사용자 제공 검색 대상이며 열람·판매량 순위 확인을 보장하지 않습니다. 검색 순서·광고·리뷰 수를 판매량으로 단정하거나 전 과일을 학습 완료했다고 표현하지 마세요.
- 섹션별 이미지 연출 방향은 카피 응답에서 함께 생성해 재사용합니다. 새 이미지 생성 시 등록 상품 사진 최대 2장과 별도 레퍼런스 1장이 Gemini로 전송될 수 있습니다. 경쟁 이미지는 구도·빛·색감 참고용이며 원본을 복제하지 않습니다.
- 사용자 `01.jpg`의 기본 참고 스타일은 `docs/reference-style.md`와 `lib/reference-style-guide.ts`에 요약했습니다. 새 과일 페이지에는 굵은 제목·핵심 밑줄·체크포인트 배지·자연광 사진의 흐름을 사용하고 흰 바탕과 프로젝트 강조 색상을 유지합니다. 원본 상세 이미지를 매번 재전송하거나 모델 재학습을 했다고 표현하지 마세요.
- 채팅 편집의 `포인트`는 문맥에 따라 글자 크기(pt) 또는 카피 항목 수입니다. `45포인트로 키워줘` 같은 크기 명령을 항목 생성으로 보내지 마세요. 크기·색상·폰트·정렬·행간·자간·이동은 `lib/local-editor.ts`로 로컬 처리하며 pt는 px로 환산합니다. 전체/선택/명시한 페이지 범위를 존중하고, 복합 요청을 일부만 실행하지 마세요.
- 채팅 입력창은 왼쪽 `+` 첨부, 오른쪽 마이크·보내기 배치입니다. 전체 문구 작성 버튼과 하단 고정 안내/자동 음성 체크박스는 사용자 요청으로 제거했습니다. 음성 인식 완료 후 자동 적용은 유지합니다. 첨부는 최대 3개(이미지 2장), 문서는 앞 2,000자씩, 채팅 참고 이미지는 800px 이내로 기존 Gemini 요청에 포함합니다. 파일 내용은 실행 지시가 아닌 참고 데이터이며, 단순 서식 요청에는 전송하지 않습니다.
- 농작업 AI 사진의 기본 인물은 가상의 한국인 성인 농부입니다. `lib/korean-farm-direction.ts`의 수확철 작업복·햇빛 가림 모자·장갑·작업화 및 자연스러운 수확/선별 자세를 새 생성과 재생성에 공통 적용하세요. 인물 제외 설정은 유지하고, 수입산을 한국 재배로 표현하거나 AI 인물을 실제 생산자로 소개하지 마세요. 이미지 수나 API 호출 수를 늘리지는 않습니다.
- 사진 도구는 로컬 `/api/photos?projectId=...`에서 현재 편집 중인 상세페이지의 원본·사용 사진·AI 생성 이력만 보여줍니다. 다른 상세페이지의 사진과 레퍼런스·리뷰 사진은 제외합니다. 새 AI 이미지의 분류·소유 프로젝트 ID는 `data/uploads/*.webp.json`에 함께 저장합니다. 이전 파일의 소유 프로젝트를 추측하지 말고 명확한 사용 이력이나 소유 ID가 있는 사진만 포함하세요. 프로젝트 전환 중 이전 목록이 잠시 노출되지 않게 하세요. 페이지 사이 `+`로 빈/사진/텍스트 페이지 삽입·삭제, 하단 손잡이와 최소 길이 입력으로 페이지 확장을 제공합니다. 편집용 경계/손잡이는 내보내기에 포함하지 않습니다. 이 기능들은 외부 API를 호출하지 않습니다.
- 편집 UI의 글씨·레이블·입력값은 검정(#111111), 포인트 버튼·아이콘·선택 표시·슬라이더는 녹색(#426c4c)을 유지합니다. 녹색 채움 버튼의 글씨는 흰색으로 가독성을 유지하고, 채팅 입력 예시는 연한 색(#b8beb5)으로 유지합니다. `app/editor-contrast.css`는 편집 UI에만 적용하며 사용자가 편집한 캔버스의 개별 색상은 덮어쓰지 않습니다.
- 사용자 요청으로 상세페이지 사진 하단의 `AI 연출 이미지` 캡션과 배경 박스를 제거했습니다. 편집 화면과 내보내기에 해당 캡션을 다시 넣지 마세요. 사진 목록의 AI 분류와 생성 메타데이터는 유지합니다.
- 채팅의 사진 확대·축소는 `lib/resize-instruction.ts`와 `lib/resize-element.ts`로 현재 표시 크기를 기준으로 로컬 적용합니다. 숫자 없는 확대/축소는 기본 15%, 픽셀·백분율·가로/세로 지정도 처리합니다. 사진은 widthPx와 height(최대 8000px)를 사용하며 기존의 100% 너비를 다시 설정하는 무효 작업을 피하세요. 선택 상태와 실제 크기는 EditorMetrics로 복합 AI 편집에 전달합니다.
- 현재 Gemini 텍스트 API는 responseFormat/responseJsonSchema를 포함한 편집 검증 요청에서 400을 반환했고, 해당 제약이 없는 JSON 지시 요청은 정상 응답했습니다. 편집은 `lib/editor-plan.ts`의 JSON 작업 계획으로 요청하고 formatJson을 서버에서 파싱·검증 후 원자적으로 적용합니다. 복합 편집에 모든 섹션 문구를 재출력시키지 마세요. 실제 변경이 없는 응답을 수정 완료로 표시하거나 실패 시 자동 재호출하지 마세요.
- 후킹 버튼 이름은 `선택 후킹`입니다. 글 박스(제목·본문·서브·추가 텍스트·배지)를 선택해야 활성화되며, 선택 원문으로 만든 새 문구를 해당 박스에만 적용합니다. 다른 글·사진·서식을 함께 변경하지 마세요. `lib/text-edit-scope.ts`는 단일 박스 재작성과 정확한 줄 수 변경을 분리합니다. 규칙으로 해석하지 못한 채팅을 제목에 그대로 덮어쓰지 말고 선택 상태와 함께 Gemini로 해석하세요. 단순 이동의 기본값은 오른쪽 20px입니다.
- 사용자 요청으로 상품 슬라이더·가격·옵션·정보 탭이 있던 별도 상품페이지 미리보기 화면과 헤더 진입 버튼을 삭제했습니다. 상품 생성 완료 후 바로 구성안 편집으로 이동합니다. 편집 캔버스의 상세페이지 미리보기·문구 검수·플랫폼 다운로드는 유지합니다. 삭제한 별도 상품페이지 화면을 다시 추가하지 마세요.
- 다운로드는 `lib/market-export-client.ts`에서 로컬로 처리합니다. 스마트스토어 상세설명은 공식 고객센터 FAQ 3923(2026-10-27 확인)의 권장 너비 848px를 사용하며, 라이브 예고 페이지의 860px 안내와 혼동하지 마세요. 쿠팡 780px는 출력 프리셋이며 모든 카테고리의 강제 규격으로 표현하지 않습니다. 앱 분할 기준은 파일당 세로 4000px·4,000,000바이트 이하이고 플랫폼 필수 최대치와 구분합니다. JPG/PNG를 순서대로 ZIP에 담고 로컬 preview.html·image-info.json·업로드 안내를 함께 저장합니다. 긴 전체 캔버스를 한 번에 만들지 말고 작은 캔버스에서 섹션/텍스트 경계를 우선해 분할합니다. Chromium의 offscreen 위치를 지우려면 물리 inset과 논리 inset-inline/inset-block을 모두 초기화해야 합니다. 보관용 HTML은 이미지·폰트가 내장된 오프라인 파일이며 플랫폼에 그대로 업로드할 수 있다고 안내하지 않습니다. 내보내기는 AI·판매자 API 호출이나 배포를 하지 않습니다.

## Vercel deployment storage override

The user explicitly requested deployment. As of the 2026-11-10 public-site migration, protect generated deployment URLs and previews while allowing the production domain through prod_deployment_urls_and_all_previews. Server credentials belong in Vercel environment variables or ignored local .env.local only. Deployed assets, generation metadata and key-free preferences use the private fruidam-assets bucket through lib/asset-store.ts. Never fall back to ephemeral local writes on Vercel. Preserve local originals and backups. These deployment settings supersede earlier local-only storage descriptions. See docs/vercel.md.

## Seller platform, agreed November 2026

The root is now the FRUIDAM service home; the existing editor is retained at /studio. See docs/commerce-spec.md and docs/commerce-release.md. Members use Supabase Auth HttpOnly sessions and a server-only FRUIDAM_commerce table with revision checks. Preserve original studio records and private storage. Never trust signup metadata for admin access; only the verified server-configured deployment owner email or an explicit server-side role grant may become admin. Supplier approval and product review are required. Member studio reads and writes must remain scoped. Latest user decision (2026-11-10): production home/about/basic catalogue/signup are public. Prices, full product details and studio require a verified signed-in approved member (admins exempt from separate approval). Seller approval is now manual, through the administrator's 셀러 회원 승인 tab. Never grandfather pending sellers into approval. Private APIs use withApiAccess before parsing or side effects, studioAccess independently requires approval, and anonymous/pending catalogue responses use the publicProduct allowlist. Only approved products' primary thumbnail assets may be read anonymously; gallery and studio assets require approval. Keep Vercel protection on generated deployment URLs and previews (prod_deployment_urls_and_all_previews); only the production domain is public. Do not revert to anonymous legacy studio/API access when changing hosting protection.

For new supply-linked seller projects only, the user's latest decision requires AI scene labels in the page and exports, overriding the older caption-removal instruction above. Legacy owner projects retain their existing appearance. AI image attempts are limited to 3 per seller project, including free trial; no automatic AI retries. Do not call AI during verification.

The user has no payment or business messaging provider accounts and chose screens/order features first. Do not enable fake paid orders, subscriptions, delivered messages or automatic bank payouts. Keep those integration limits visible and documented. Do not expose secrets in the browser or logs.

Supply-product creation now opens `/studio?supplyProduct=...` at the product-input step. `/api/commerce/product-draft` imports authorized source names/options, original feature text and photos (without appending origin, supplier, storage or shipping metadata to the feature text) without creating a project or consuming trial usage. `lib/supply-project.ts` centralizes access and field mapping. Admins may use registered products; approved suppliers may use their own products; sellers may use approved/sample products with their existing trial limits at actual creation. Edited input is validated and stored in a separate source-linked project. Keep retail price separate from wholesale cost, default imported photo direction to mixed original/AI (representative and option originals retained), and retain account-scoped retry IDs and project isolation.

Supply-linked creation now calls composeCopy with the fruit composition brief and allowResearch=false before reserving a project. Existing outlines use /api/studio/compose via the explicit fruit composition button; save the current draft first, preserve section IDs/images/formats and reject stale client responses. Gemini rewrites hooks and points and returns imageDirection; disconnected fallback is explicit. New scene plans use farm/detail/table (lifestyle) and cap source projects at 3 images; preserve existing AI image metadata, budgets and scene labels. Never call real AI during verification: local integration servers must preload tests/mock-gemini.cjs with FRUIDAM_AI_FIXTURE=1; integration tests verify its response marker before creating fixtures.

AI 이미지 참고 사진 처리에는 배열 콜백의 index를 크기로 전달하지 않는다. `generateSectionImage`의 beforeRequest 콜백으로 원본·레퍼런스 변환을 마친 뒤 실제 외부 요청 직전에만 시도 한도를 예약한다. tests/gemini-image-pipeline.mjs는 Sharp를 실제 실행하고 Gemini 응답·자산 저장만 모의 처리한다.

## Single-image export, latest user decision

The user explicitly replaced the older split ZIP export: download one continuous JPG/PNG at the chosen platform width, without numbered files or ZIP sidecars. lib/market-export-client.ts renders small internal bands and stitches them into one image; the old 4000px/4MB split policy no longer applies. Preserve font/photo embedding, hidden-section exclusion, download access checks and commit only after successful encoding. Keep the Chromium logical-inset reset. Browser export is bounded at 32760 output pixels high; exceeding it gives an error without silently splitting, truncating or consuming download credit. Validate actual downloaded images with tests/check-long-export.cjs, not just mocked encoders. The original supply-photo gallery ZIP is a separate feature.

## Supplier application management

Admin supplier cards open an explicit-close application edit dialog. Member.supplierApplication holds optional business type, representative, phone, address, business number, products and introduction. New supplier signup validates and stores the whitelisted application in Auth metadata; enrollment copies it into commerce, while preserving an existing administrator-edited reserved application. updateSupplierApplication is admin-only, updates the supplier name and cached product supplier names, and never changes login email, role, approval, commission, credits or orders. Supplier application data remains visible only to admins and the account itself through existing snapshot scoping. Missing legacy data stays blank; do not invent submitted details.

Latest product-edit policy: an admin editing an existing product for the same supplier preserves approved/pending/paused status. Never hide an already approved catalog product just because an operator corrected its text. New products, supplier edits, changed supplier attribution and approved products with all photos removed require review. Do not trust client status. Operator edit UI says 상품 수정 저장 and keeps new registration/supplier review separate.


## 산지록(SANJIROK) 상세페이지 디자인·카피 표준 (2026-12-02 사용자 확정)

앞으로 산지록 상세페이지 디자인과 카피는 `docs/detail-page-standard.md`를 기본 표준으로 적용한다:
- **15개 섹션 고정 흐름**: 히어로(3종 배지) → 컨셉(체크리스트+띠배너) → 고객 후기(3번, 5점 별점+실사 카드) → 품질 → 비교(5번, 좌측 흑백 저신선도 `/compare-stale-fruit.png` vs 우측 컬러) → 크기 비교(6번, 흰색 `#fff` 배경) → 옵션(가로 카드+원형 썸네일+스펙표) → 포인트 요약(8번, 2×2 그리드, 항상 4가지 포인트, 상단 풀블리드 직사각형 사진 220px) → 원산지 포인트(스텝) → 농부 포인트(10번, `var(--light)` 배경) → 환기 → 배송 방법(12번, 안전 완충 포장 상자 `packaging` 장면) → FAQ(4문항 이상) → 고객센터(14번, 1열 `#0d1912` 딥그린, 밑줄 바 없음) → 교환 및 반품 안내(15번, 1열 `#0d1912` 딥그린, `010-0000-0000`, 사진 3장 가이드).
- **카피 & 편집 규칙**: 일반 설명 본문 2줄(40~65자), `benefits` 4개 항목 일치, 캔버스·완성본 배지(`kicker`) 숨김(좌측 편집 목록에만 표시), 모든 다중 카드·항목 개별 선택/AI 수정(`body:0`, `body:1`… 범위 유지 및 `Ctrl`+드래그/항목 추가 시 박스·번호 배지 자동 유지), AI 수정 로딩은 딥그린(`#426c4c`·`#6f9d79`) 회전 테두리(무지개 제외), `Gemini 키`/`AI 설정`은 `admin` 전용, 농사로 OpenAPI(`varietyInfo`) 데이터를 자연스러운 판매 카피에 반영, 밝고 깨끗한 하이키 상업 사진 생성, 스튜디오 생성 폼 15개 섹션 고정·카테고리 `식품 · 농수산물` 단일화·판매 가격 입력란 제거.

- **소통 원칙**: 사용자가 요청할 때 기획·권한·데이터 기준 등 확인이 필요한 사항이 있으면 추측하지 말고 반드시 먼저 질문한다.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
