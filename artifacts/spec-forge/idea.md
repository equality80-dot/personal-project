# Spec Forge — 프로젝트 내용 → SRS + 테스트 케이스 자동 생성기

## Problem Statement

팀이 기획 내용을 붙여넣거나 문서 URL을 넣었을 때, Word 템플릿 수작업 없이 즉시 검증 가능한 요구사항(AC)과 테스트 케이스를 손에 쥘 수 있게 할 수 있을까?

## Recommended Direction

텍스트/URL/파일 입력 → AI가 User Stories 추출 → 각 Story에서 Acceptance Criteria 생성 → AC에서 테스트 케이스 도출. AC가 모호하면 AI가 경고를 표시하고, 사용자가 보완 후 재생성. 출력은 웹 미리보기 + Markdown/PDF 다운로드.

Feed Me의 URL→Markdown 파이프라인을 재활용하면 "URL 입력 → SRS 생성" 흐름이 새 코드 없이 연결된다.

핵심 차별점: ChatGPT에 직접 붙여넣는 것과 달리, **AC에서 테스트 케이스가 구조적으로 도출**되고, AI가 **모호한 요구사항에 경고**를 표시해 팀의 합의를 강제한다.

## Key Assumptions to Validate

- [ ] AI가 모호한 요구사항 입력에서도 측정 가능한 AC를 뽑아낼 수 있는가 → 5개 실제 프로젝트 설명으로 프롬프트 실험 후 판단
- [ ] 팀이 AI 생성 테스트 케이스를 50% 이상 수정 없이 사용하는가 → 베타 사용자 3팀 인터뷰
- [ ] Feed Me URL 파이프라인으로 기획 문서(Notion/Confluence)를 충분히 파싱할 수 있는가 → 실제 Notion 공개 페이지 5개로 검증

## MVP Scope

**포함:**
- 텍스트 입력 → User Story 추출 → Acceptance Criteria → 테스트 케이스
- AI 모호함 경고 (AC가 측정 불가능하면 표시)
- 웹 미리보기 (섹션별 펼치기/접기) + Markdown 다운로드
- URL 입력 (Feed Me 파이프라인 재사용)

**제외:**
- 파일 업로드 — 복잡도 높음, URL로 충분한지 먼저 검증
- 실행 가능한 테스트 코드 생성 — 언어/프레임워크 의존도 높음
- 이슈 트래커 연동 (Jira, GitHub Issues) — MVP scope 초과

## Not Doing (and Why)

- **IEEE 830 완전 포맷** — 팀마다 쓸모없는 섹션 다르고, 채택률이 낮음
- **실시간 협업** — 동시 편집은 핵심 가정 검증 전에 과투자
- **테스트 코드 자동 생성** — 언어·프레임워크 의존성으로 유지보수 비용 급증
- **PDF 다운로드** — Markdown으로 충분한지 먼저 검증

## Open Questions

- LLM 비용: SRS 생성 1건당 API 비용이 얼마인가? 무료/유료 모델 경계는?
- 멀티 입력: 텍스트 + URL을 동시에 받을 때 컨텍스트 우선순위는?
- 모호함 기준: AI가 "측정 불가능"하다고 판단하는 기준을 어떻게 정의할 것인가?
- 사용자 수정 흐름: 생성 후 User Story나 AC를 수정하면 테스트 케이스가 자동으로 재생성되어야 하는가?
