# Spec Forge — Learnings

## Task 실행 순서 및 근거

순서: Task 1 (고위험, Claude API) → Task 2 (fetch-url) → Checkpoint 1 → Task 3 (hook + 입력 패널) → Task 4 (StoryCard) → Checkpoint 2 → Task 5 (모호함 재생성) → Task 6 (InlineEdit) → Task 7 (다운로드 + 리셋) → 코드 리뷰 → 수정

근거: Claude API가 예상한 JSON을 반환하지 않으면 이후 모든 Task가 무의미해지므로 Task 1을 first fail-fast로 배치했다.

---

## 발견 및 판단 기록

### vi.hoisted()를 사용해야 하는 경우

**상황**: `vi.mock()` 내부에서 외부 변수(`const mockCreate = vi.fn()`)를 참조하면 ReferenceError가 발생한다. `vi.mock`은 파일 상단으로 hoisting되어 변수 선언보다 먼저 실행되기 때문이다.

**해결**: `vi.hoisted(() => vi.fn())`으로 mock 함수를 선언하면 hoisting과 함께 초기화된다.

**적용**: 모든 Route Handler 테스트에서 외부 SDK나 `fetch`를 mock할 때 사용해야 함.
- `applied: rule-candidate` — 여러 테스트 파일에서 반복될 패턴

---

### Anthropic SDK mock은 class 기반으로 작성해야 한다

**상황**: `vi.fn().mockImplementation(() => ({ messages: { create: mockFn } }))` 형태는 "is not a constructor" 오류 발생. SDK가 `new Anthropic()`으로 인스턴스를 생성하기 때문.

**해결**:
```ts
vi.mock("@anthropic-ai/sdk", () => {
  class MockAnthropic {
    messages = { create: mockCreate };
  }
  return { default: MockAnthropic };
});
```

**적용**: Claude API를 쓰는 모든 Route Handler 테스트에서 동일 패턴 사용.
- `applied: not-yet` — 이번만 쓰이는 패턴이지만 두 번 마주쳤음

---

### Radix UI 탭 클릭은 userEvent.click을 사용해야 한다

**상황**: `fireEvent.click(tabTrigger)`으로 Radix Tabs의 `onValueChange`가 호출되지 않음. Radix는 `pointerdown`을 사용하며, `fireEvent.click`은 이를 시뮬레이션하지 않음.

**해결**: `userEvent.click`을 사용하면 `pointerdown` → `click` 이벤트 시퀀스 전체를 시뮬레이션한다.

**적용**: 모든 Radix UI 인터랙션 테스트에서 `userEvent`를 우선 사용.
- `applied: rule-candidate` — shadcn 컴포넌트 전체에 적용되는 규칙

---

### TypeScript SDK 오버로드: streaming/non-streaming 분기

**상황**: `@anthropic-ai/sdk`의 `messages.create`는 streaming/non-streaming 두 오버로드를 가지고 있어, 반환 타입이 `Message | Stream<...>` 유니온이 된다. `as Parameters<...>[0]` 캐스팅으로 우회하려 했으나 반환 타입 오류가 남았다.

**해결**: `system` 파라미터를 string으로 사용하고 (array 형태의 `cache_control` 타입을 피함), SDK의 기본 오버로드를 그대로 사용했다.

**적용**: 향후 prompt caching이 필요하면 SDK의 beta API (`client.beta.promptCaching.messages.create`)를 사용하거나 `@ts-ignore`를 지역적으로 사용.
- `applied: not-yet`

---

### SSRF는 URL 형식 검증만으로 부족하다

**상황**: `isValidURL`이 `http:` / `https:` 프로토콜만 확인했음. `http://169.254.169.254/`(AWS IMDS), `http://localhost`, `http://10.x.x.x` 등 내부 주소가 허용됨.

**해결**: 프로토콜 검증 후 hostname에 대해 private IP 패턴 blocklist를 추가했다.

**레슨**: URL을 서버에서 fetch하는 모든 기능은 SSRF blocklist를 기본으로 포함해야 한다.
- `applied: rule-candidate` — CLAUDE.md 보안 규칙으로 승격 대상

---

### TC ID 충돌 — regen-ac 시 existingTcIds를 프롬프트에 포함해야 한다

**상황**: Claude는 항상 TC-001부터 시작하는 순차 ID를 부여하려 한다. 부분 재생성 시 기존 TC-001이 덮어씌워진다.

**해결**: 기존 story의 TC ID 목록을 프롬프트에 포함해 Claude가 충돌하지 않는 ID를 생성하도록 유도했다.

**한계**: Claude가 이를 무시할 가능성은 남아 있음. 근본적 해결은 데이터 모델에서 TC를 AC 소속으로 관리하는 것.
- `applied: not-yet`

---

### RSC 경계: 훅을 쓰는 클라이언트 컴포넌트는 page에서 분리해야 한다

**상황**: `app/page.tsx`에 `"use client"`를 선언하면 정적 헤더 텍스트까지 JS 번들에 포함된다.

**해결**: 클라이언트 로직을 `SrsGeneratorClient` 컴포넌트로 분리하고, `page.tsx`는 RSC로 유지했다.

**규칙**: `app/page.tsx`에는 `"use client"`를 붙이지 않는다. 클라이언트 상태는 별도 Client Component로 분리한다.
- `applied: rule-candidate` — next-best-practices에 추가 대상

---

## 코드 리뷰 판정

### Critical → 수정 완료
- SSRF 취약점 (fetch-url): private IP blocklist 추가
- 오류 로깅에 사용자 입력 포함 (generate route): `err.message`만 로깅하도록 수정

### Important → 수정 완료
- TC ID 충돌 (regen-ac): existingTcIds 프롬프트 포함
- 전역 error 상태 오염 (regen 작업): operationError 분리
- content 크기 제한 없음: 50000자 제한 추가
- HTML entity 디코딩 순서: tag 제거 후 entity 디코딩하도록 수정 (단, `<`/`>` 제거)
- RSC shell 없음: SrsGeneratorClient 분리
- editStoryTitle / editAC 테스트 누락: 추가

### Suggestion → 선택적 반영
- displayValue 중복: 유지 (테스트 통과에 실용적으로 필요함)
- Progress null cast: CSS 애니메이션으로 대체 (반영)
- escapeMd 백틱/# 미처리: `applied: not-yet`
- onRegenAmbiguousAC 타입: async로 수정 필요 (미반영, 런타임 동작에 영향 없음)

---

## 다음에도 쓸 인사이트

1. **`vi.hoisted()`는 vitest에서 외부 변수 참조 mock의 표준 패턴** — 앞으로 모든 mock 파일에서 사용
2. **Radix UI 인터랙션 테스트는 `userEvent` 필수** — `fireEvent`로는 radix 이벤트 핸들러 미동작
3. **URL fetch 기능에는 SSRF blocklist 기본 포함** — private IP range 전부 차단
4. **RSC page에서 클라이언트 상태를 분리하는 패턴** — `<XxxClient />` wrapper 컴포넌트
5. **부분 재생성 시 ID 충돌 방지** — 기존 ID를 프롬프트에 명시해 Claude가 회피하도록 유도
