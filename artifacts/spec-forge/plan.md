# Spec Forge 구현 계획

## 아키텍처 결정

| 결정 | 선택 | 이유 |
|---|---|---|
| Claude API 응답 방식 | Non-streaming (완료 후 일괄 반환) | 사용자 결정; 테스트·구현 단순, MVP에 적합 |
| SRS 응답 포맷 | 시스템 프롬프트로 구조화 JSON 강제 | tool_use 대비 구현 단순, 모델이 JSON 스키마를 잘 따름 |
| API 라우팅 | 단일 `POST /api/spec-forge/generate` + mode param | full / regen-ac / regen-story를 하나의 엔드포인트로 처리 |
| URL fetch | 별도 `POST /api/spec-forge/fetch-url` Route Handler | CORS 차단 우회를 위해 서버 사이드 fetch 필수 |
| 상태 관리 | `useState` + `use-srs-generator` custom hook | 전역 공유 없음, 서버 저장 없음 — Context·Zustand 불필요 |
| 프롬프트 캐싱 | `anthropic-beta: prompt-caching-2024-07-31` 헤더 + system 블록 캐시 | 시스템 프롬프트가 고정 + 길어서 캐시 효과 큼 |

## 인프라 리소스

| 리소스 | 유형 | 선언 위치 | 생성 Task |
|---|---|---|---|
| ANTHROPIC_API_KEY | Env var | `.env.local` (git 제외) | Task 1 사전 작업 |

## 데이터 모델

### AcceptanceCriteria
- `id: string` — "AC-{storyIdx}-{acIdx}" (예: "AC-1-2")
- `text: string` (required)
- `isAmbiguous: boolean`

### TestCase
- `id: string` — "TC-{순번}" (예: "TC-001")
- `title: string`
- `precondition: string`
- `steps: string`
- `expectedResult: string`

### UserStory
- `id: string` — "US-{idx}" (예: "US-1")
- `title: string`
- `acceptanceCriteria: AcceptanceCriteria[]`
- `testCases: TestCase[]`

### GenerateRequest (Route Handler 입력)
- `mode: 'full' | 'regen-ac' | 'regen-story'`
- `content?: string` — 프로젝트 설명 텍스트 (mode: full)
- `storyTitle?: string` — 연관 Story 제목 (mode: regen-ac / regen-story)
- `acText?: string` — AC 원문 또는 수정된 텍스트 (mode: regen-ac)
- `refinement?: string` — 모호함 보완 입력 (mode: regen-ac, 선택)

## 필요 스킬

| 스킬 | 적용 Task | 용도 |
|---|---|---|
| claude-api | Task 1 | `@anthropic-ai/sdk` 사용법, 프롬프트 캐싱, 구조화 JSON 응답 |
| next-best-practices | Task 1, 2 | Route Handler 패턴, `'use client'` 배치 |
| shadcn | Task 3, 4, 5, 6, 7 | Tabs, Skeleton, Badge, Button, Textarea, Field 사용 규칙 |
| vercel-react-best-practices | Task 3, 4 | custom hook 설계, 클라이언트 데이터 패턴 |
| vercel-composition-patterns | Task 4, 5, 6 | StoryCard 내 조건부 UI, InlineEdit compound 패턴 |

## 영향 받는 파일

| 파일 경로 | 변경 유형 | 관련 Task |
|---|---|---|
| `types/spec-forge.ts` | New | Task 1 |
| `app/api/spec-forge/generate/route.ts` | New | Task 1, 5, 6 |
| `app/api/spec-forge/generate/route.test.ts` | New | Task 1, 5, 6 |
| `app/api/spec-forge/fetch-url/route.ts` | New | Task 2 |
| `app/api/spec-forge/fetch-url/route.test.ts` | New | Task 2 |
| `hooks/use-srs-generator.ts` | New | Task 3, 5, 6 |
| `hooks/use-srs-generator.test.ts` | New | Task 3, 5, 6 |
| `components/spec-forge/input-panel.tsx` | New | Task 3 |
| `components/spec-forge/input-panel.test.tsx` | New | Task 3 |
| `components/spec-forge/story-card.tsx` | New | Task 4, 5 |
| `components/spec-forge/story-card.test.tsx` | New | Task 4, 5 |
| `components/spec-forge/inline-edit.tsx` | New | Task 6 |
| `components/spec-forge/inline-edit.test.tsx` | New | Task 6 |
| `components/spec-forge/result-header.tsx` | New | Task 7 |
| `components/spec-forge/result-header.test.tsx` | New | Task 7 |
| `lib/spec-forge-markdown.ts` | New | Task 7 |
| `lib/spec-forge-markdown.test.ts` | New | Task 7 |
| `app/page.tsx` | Modify | Task 3, 4, 7 |
| `.env.local` | New | Task 1 사전 작업 |

## Tasks

### Task 1: Claude API 연동 — Types + Generate Route Handler

> **고위험 Task** — Claude API가 기대한 JSON 구조를 반환하지 않으면 이후 모든 Task가 흔들린다. 가장 먼저 검증한다.

- **담당 시나리오**: Scenario 1 (서버 부분 — 텍스트 → SRS JSON 반환), Scenario 3 (isAmbiguous 필드 반환)
- **크기**: M (3 파일)
- **의존성**: None
- **참조**:
  - claude-api 스킬 — `@anthropic-ai/sdk` 초기화, 프롬프트 캐싱(system 블록 cache_control), 구조화 JSON
  - next-best-practices — route-handlers.md
- **사전 작업**:
  1. `bun add @anthropic-ai/sdk`
  2. `.env.local`에 `ANTHROPIC_API_KEY=sk-ant-...` 추가
  3. 시스템 프롬프트 설계: Claude에게 `{ stories: UserStory[] }` JSON만 반환하도록 강제. `isAmbiguous: true`는 측정 불가능한 표현(형용사 + 정량적 기준 없음)에 적용하도록 지시.
- **구현 대상**:
  - `types/spec-forge.ts` — `AcceptanceCriteria`, `TestCase`, `UserStory`, `GenerateRequest`, `GenerateResponse` 타입
  - `app/api/spec-forge/generate/route.ts` — `POST` 핸들러: mode=full일 때 content 수신 → Anthropic API 호출 → JSON 파싱 → 반환
  - `app/api/spec-forge/generate/route.test.ts` — Anthropic SDK를 mock하여 단위 테스트
- **수용 기준**:
  - [ ] 프로젝트 설명 텍스트 전송 → `{ stories: [...] }` 형태의 200 응답이 반환된다
  - [ ] 반환된 각 Story에 `id`, `title`, `acceptanceCriteria[]`, `testCases[]`가 존재한다
  - [ ] "시스템이 빠르게 응답해야 한다" 같은 모호한 AC → `isAmbiguous: true`가 포함된다
  - [ ] 빈 content 전송 → 400 응답
  - [ ] Anthropic API 오류 → 502 응답
- **검증**: `bun run test -- generate/route`

---

### Task 2: URL Fetch Route Handler

- **담당 시나리오**: Scenario 2 (URL 콘텐츠 수신), Scenario 10 (접근 불가 URL → 에러)
- **크기**: S (2 파일)
- **의존성**: None
- **참조**:
  - next-best-practices — route-handlers.md
- **구현 대상**:
  - `app/api/spec-forge/fetch-url/route.ts` — `POST` 핸들러: URL 수신 → `fetch(url)` → HTML 텍스트 추출 → 반환
  - `app/api/spec-forge/fetch-url/route.test.ts`
- **수용 기준**:
  - [ ] 유효한 공개 URL 전송 → 페이지 텍스트 내용이 담긴 200 응답
  - [ ] URL 형식이 아닌 문자열 → 400 응답
  - [ ] 접근 불가(404, timeout) URL → 422 응답 + 에러 메시지
- **검증**: `bun run test -- fetch-url/route`

---

### Checkpoint: Tasks 1-2 이후
- [ ] 모든 테스트 통과: `bun run test`
- [ ] 빌드 성공: `bun run build`
- [ ] `curl -X POST /api/spec-forge/generate` 로 직접 호출 시 SRS JSON 반환 확인

---

### Task 3: 입력 패널 + use-srs-generator 훅

- **담당 시나리오**: Scenario 1 (입력·로딩·결과 제목), Scenario 2 (URL 탭), Scenario 9 (빈 입력 에러), Scenario 10 (URL 에러), Scenario 11 (탭 전환 시 내용 유지)
- **크기**: M (4 파일 + page.tsx 수정)
- **의존성**: Task 1, Task 2 (API 엔드포인트)
- **참조**:
  - shadcn — Tabs (composition.md: TabsTrigger는 TabsList 안에), Field + FieldDescription (validation state, forms.md)
  - shadcn — Skeleton (composition.md)
  - next-best-practices — `'use client'` 배치 (directives.md)
  - vercel-react-best-practices — custom hook 데이터 패턴
- **shadcn 설치 필요**:
  - `bunx --bun shadcn@latest add tabs skeleton`
- **구현 대상**:
  - `hooks/use-srs-generator.ts` — 상태: `textInput`, `urlInput`, `urlAdditionalText`, `activeTab`, `isGenerating`, `error`, `result`. 함수: `generate()`, `reset()`. generate()는 activeTab에 따라 fetch-url → generate 또는 직접 generate를 호출
  - `hooks/use-srs-generator.test.ts`
  - `components/spec-forge/input-panel.tsx` — Tabs(텍스트|URL), 텍스트 Textarea, URL Input + 추가 텍스트 Textarea, "SRS 생성" Button, 에러 메시지 (Field + FieldDescription)
  - `components/spec-forge/input-panel.test.tsx`
  - `app/page.tsx` — InputPanel + 로딩 Skeleton 배치. `use-srs-generator` 훅 연결
- **수용 기준**:
  - [ ] 텍스트 입력 → "SRS 생성" 클릭 → 로딩 인디케이터(Progress bar + Skeleton 카드)가 표시된다
  - [ ] 로딩 중 "SRS 생성" 버튼과 입력창이 비활성화된다 (불변 규칙)
  - [ ] 텍스트 탭에서 내용 입력 → URL 탭 전환 → 텍스트 탭 재전환 → 입력 내용이 유지된다
  - [ ] 빈 텍스트 입력 → 생성 클릭 → 입력창 아래에 오류 메시지가 표시된다
  - [ ] 빈 URL 입력 → 생성 클릭 → 입력창 아래에 오류 메시지가 표시된다
  - [ ] 접근 불가 URL → 생성 클릭 → 오류 메시지가 표시된다 (SRS 미생성)
  - [ ] 접근 불가 URL 오류 표시 후 → URL을 수정하고 재생성 클릭 → SRS가 정상 생성된다
- **검증**: `bun run test -- input-panel` `bun run test -- use-srs-generator`

---

### Task 4: 결과 뷰 — Story 카드 + AC 목록 + TC 표

- **담당 시나리오**: Scenario 1 (결과 전체), Scenario 2 (URL 결과), Scenario 3 (모호함 배지)
- **크기**: M (2 파일 + page.tsx 수정)
- **의존성**: Task 3 (use-srs-generator의 result 데이터)
- **참조**:
  - shadcn — Badge (composition.md)
  - vercel-composition-patterns — 조건부 렌더링 패턴
  - wireframe.html — StoryCard, AcItem, TestCaseTable 컴포넌트 구조 참조
- **구현 대상**:
  - `components/spec-forge/story-card.tsx` — Story 헤더(id, title), AC 목록(id, text, isAmbiguous → Badge), TC 표(collapsible `<details>`, 열: ID/제목/전제조건/단계/예상 결과)
  - `components/spec-forge/story-card.test.tsx`
  - `app/page.tsx` — 생성 완료 시 StoryCard[] 렌더링
- **수용 기준**:
  - [ ] 생성 완료 → 1개 이상의 User Story가 화면에 나타난다
  - [ ] 각 Story 아래 → AC 목록(1개 이상)이 표시된다
  - [ ] 각 Story 아래 → TC 표가 표시되며 열은 ID / 제목 / 전제조건 / 단계 / 예상 결과이다
  - [ ] `isAmbiguous: true`인 AC → 해당 AC 옆에 경고 Badge가 표시된다
  - [ ] `isAmbiguous: false`인 AC → 경고 Badge가 나타나지 않는다
- **검증**: `bun run test -- story-card`

---

### Checkpoint: Tasks 3-4 이후
- [ ] 모든 테스트 통과: `bun run test`
- [ ] 빌드 성공: `bun run build`
- [ ] 텍스트 입력 → SRS 생성 → User Story + AC + TC 표 표시 end-to-end 동작
- [ ] URL 입력 → 콘텐츠 fetch → SRS 생성 end-to-end 동작

---

### Task 5: 모호함 보완 입력 + 해당 AC 재생성

- **담당 시나리오**: Scenario 4 (보완 입력 → AC + TC 재생성, 경고 라벨 제거, 다른 항목 불변)
- **크기**: M (story-card 확장 + 훅 확장 + route 확장)
- **의존성**: Task 4 (StoryCard), Task 1 (generate route에 mode: regen-ac 추가)
- **참조**:
  - shadcn — Textarea, Button (forms.md)
  - vercel-composition-patterns — 조건부 UI 노출 패턴
- **구현 대상**:
  - `app/api/spec-forge/generate/route.ts` 확장 — mode=regen-ac: storyTitle + acText + refinement → 해당 AC + TCs 반환
  - `app/api/spec-forge/generate/route.test.ts` 확장
  - `components/spec-forge/story-card.tsx` 확장 — 경고 Badge 있는 AC 아래 보완 입력 Textarea + "이 항목 재생성" Button 조건부 노출
  - `components/spec-forge/story-card.test.tsx` 확장
  - `hooks/use-srs-generator.ts` 확장 — `regenAmbiguousAC(storyId, acId, refinement)`: 해당 AC + TCs만 상태 업데이트, 나머지 Story/AC 불변
- **수용 기준**:
  - [ ] 경고 Badge가 있는 AC 아래 → 보완 입력창이 표시된다
  - [ ] 보완 입력 후 "이 항목 재생성" 클릭 → 해당 AC가 업데이트된다
  - [ ] 재생성 완료 → 해당 AC의 경고 Badge가 사라진다 (모호함 해소 시)
  - [ ] 재생성 완료 → 해당 AC와 연관된 TC 표 행이 업데이트된다
  - [ ] 재생성 중 → 다른 User Story와 AC는 변경되지 않는다 (불변 규칙)
- **검증**: `bun run test -- story-card` `bun run test -- use-srs-generator` `bun run test -- generate/route`

---

### Task 6: 인라인 수정 → 연관 항목 재생성

- **담당 시나리오**: Scenario 5 (Story 제목 수정 → AC + TC 재생성), Scenario 6 (AC 수정 → TC 재생성)
- **크기**: M (3 파일 + 기존 파일 확장)
- **의존성**: Task 4 (StoryCard), Task 5 (generate route regen-ac)
- **참조**:
  - vercel-composition-patterns — InlineEdit compound 패턴
  - shadcn — Button (composition.md)
- **구현 대상**:
  - `components/spec-forge/inline-edit.tsx` — 텍스트를 클릭하면 input/textarea로 전환, "확인" / "취소" 버튼 표시
  - `components/spec-forge/inline-edit.test.tsx`
  - `components/spec-forge/story-card.tsx` 확장 — Story 제목과 AC 텍스트에 InlineEdit 적용
  - `app/api/spec-forge/generate/route.ts` 확장 — mode=regen-story: newTitle → Story 전체(ACs + TCs) 재생성
  - `hooks/use-srs-generator.ts` 확장 — `editStoryTitle(storyId, newTitle)`, `editAC(storyId, acId, newText)`: 수정 후 해당 범위만 재생성
- **수용 기준**:
  - [ ] Story 제목 수정 확인 → 수정된 제목이 화면에 표시된다
  - [ ] Story 제목 수정 확인 → 해당 Story의 AC 목록과 TC 표가 재생성된다
  - [ ] Story 제목 수정 시 → 다른 User Story는 변경되지 않는다 (불변 규칙)
  - [ ] AC 항목 수정 확인 → 수정된 텍스트가 화면에 표시된다
  - [ ] AC 항목 수정 확인 → 해당 AC와 연관된 TC 행이 재생성된다
  - [ ] AC 항목 수정 시 → 같은 Story의 다른 AC는 변경되지 않는다 (불변 규칙)
  - [ ] 인라인 수정 중 "취소" 클릭 → 원래 값으로 복원된다
- **검증**: `bun run test -- inline-edit` `bun run test -- story-card` `bun run test -- use-srs-generator`

---

### Task 7: Markdown 다운로드 + 새로 시작

- **담당 시나리오**: Scenario 7 (Markdown 다운로드), Scenario 8 (새로 시작 초기화)
- **크기**: M (4 파일 + page.tsx 수정)
- **의존성**: Task 4 (SRS 데이터), Task 3 (reset 연결)
- **참조**:
  - shadcn — Button variants (composition.md)
- **구현 대상**:
  - `lib/spec-forge-markdown.ts` — `serializeToMarkdown(stories: UserStory[]): string`. User Stories + ACs + TC 표를 Markdown 형식으로 직렬화
  - `lib/spec-forge-markdown.test.ts`
  - `components/spec-forge/result-header.tsx` — "새로 시작" Button, ".md 다운로드" Button. 다운로드는 `Blob` + 임시 `<a>` 태그로 구현
  - `components/spec-forge/result-header.test.tsx`
  - `app/page.tsx` 수정 — ResultHeader 배치, reset() 연결
- **수용 기준**:
  - [ ] "다운로드" 클릭 → `.md` 확장자 파일이 다운로드된다
  - [ ] 다운로드 파일 → User Story 목록, AC 목록, TC 표가 모두 포함된다
  - [ ] 수정된 내용이 있는 경우 → 수정된 내용이 반영된 파일이 다운로드된다
  - [ ] "새로 시작" 클릭 → SRS 결과 영역이 사라진다
  - [ ] "새로 시작" 클릭 → 입력창이 비워진 초기 상태로 돌아간다
- **검증**: `bun run test -- spec-forge-markdown` `bun run test -- result-header`

---

### Checkpoint: Tasks 5-7 이후 (최종)
- [ ] 모든 테스트 통과: `bun run test`
- [ ] 빌드 성공: `bun run build`
- [ ] 텍스트 입력 → SRS 생성 → 모호함 보완 → 인라인 수정 → 다운로드 → 새로 시작 전체 end-to-end 동작
- [ ] URL 입력 → 콘텐츠 fetch → SRS 생성 → 다운로드 end-to-end 동작

---

## 미결정 항목

- **모바일 TC 표 표시**: 5컬럼 표가 375px에서 overflow 시 스크롤 처리 방식 (현재 wireframe은 horizontal scroll)
