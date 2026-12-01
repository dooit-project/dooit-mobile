# v3·0px 시트 독립 기능 검증

2026-12-01 KST. **범위 내 기능 pass / self_test pass.** 원래 P1–P5의 필수 회귀는 발견하지 않았다. 요일 오류 잔류와 짧은 화면 초점 행 가림은 직접 재현했으며 낮은 우선순위 P3로 남긴다. 소스 검토에서 확인한 기존 상태 변경 실패 안내의 한계도 별도 기록한다. 전체 `npm run validate`와 출시 준비 통과를 뜻하지 않는다.

## 범위와 독립성

구현자·시각 검토자·조율자와 다른 native verifier 세션에서 직접 수행했다. 추가 worker, 새 정책/Entry/모델/effort/계정 변경은 없고 제품 소스는 읽기 전용이다. 이 보고서와 기능 결과는 조율자 완료영수증이나 controller를 대신하지 않는다.

- implementation stage: `85bcc4d76070497e9e8f5d30083609f4`
- reviewer stage: `adca5f066cf34933b3857e102c92e44a`
- verifier session: `49b4f768-a0db-4243-83a9-6268d3ca30e4`
- observer: `fce98722-ab9d-49d9-9c47-d737c5f0d4a1`
- 시작/종료 예약9파일 snapshot: `e5f95d4956c86b838e6dbecedebf14407743bbeded84d74275cd5a5f978a9fca`

기준은 [승인07 PNG](../../design/repeat-plan-input-options-2026-11-21/spacing-refinement-2026-11-30/07-whole-sheet-gap0.png), [v3 HTML](../../design/repeat-plan-input-options-2026-11-21/spacing-refinement-2026-11-30/spacing-preview-v3.html), [구현 수용 범위](../../design/repeat-plan-input-options-2026-11-21/spacing-refinement-2026-11-30/IMPLEMENTATION_ACCEPTANCE.md)다. 원본430×960의(20,48)390×844만 제품 영역이다. 시안 재선택이나 구현은 하지 않았다.

`frontend-report.md`, `frontend-fix-report.md`와 결과, `visual-report.md`와 결과, `visual-recheck-report.md`와 결과·completion을 읽었다. 이전 시각 결과의 `changes_requested/self_test=fail/P2=fail`은 원문 보존했다. 최신 별도 시각 재검토는 같은 snapshot에서 여섯 차원 및 전체/상세 1배·2배를 pass로 기록했고 completion의 `functionality`는 여전히 `not_performed`였다. **이번 기능 판단은 그 시각 pass와 별개**이며 P2의 확대 비교는 해당 독립 근거를 재사용한다. 모든 과거 이미지를 다시 검토한 것으로 표현하지 않는다.

## 원래 수용기준 대응

| AC  | 판정                        | 확인 근거와 한계                                                                                                                                                                                                                |
| --- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P1  | pass                        | 정상390 light 실제 화면·DOM에서 한 행동, 목표 맥락, 속성64, disclosure48/외부gap0, scoped70%, CTA48 확인. 새 구조 없음.                                                                                                         |
| P2  | pass, 독립 시각 근거 재사용 | 최신 visual recheck의 전체/상세·실제/확대 여섯 차원 pass와 current snapshot 일치 확인. 이번에는 원본07과 새 정상390 화면, padding12 실측을 확인했으며 전체 확대 시각 gate를 새로 수행했다고 주장하지 않는다.                    |
| P3  | pass, 아래 잔류 관찰 포함   | 한 문장 생성/저장/재열기, null minimum 계약, 선택값과 이름/원문 분리, 요일·날짜 수정/취소/저장, 신규·기존 dirty 계속 작성/버리기/초점 복귀 직접 실행. stale/pending/double-submit와 API 오류는 소스·관련 테스트 범위로 제한.    |
| P4  | pass, 아래 부분 가림 제한   | 320/390/430×844 및390×480 직접 실행. empty/day/date 설명·ARIA·초점, 마지막 옵션·CTA 접근 확인. 공유 Task/default/modal와 dark는 unchanged source 및 기존 독립 자료 재사용. native/OS keyboard/live는 미검증.                    |
| P5  | pass, 고정 범위 한정        | 새 관련4 suites/33 tests와3개 실제 DOM 기하, 소스 포맷·새 문서 링크·diff/해시 검사 통과. validate 시도와 기존 canonical 만료 실패, 전체714 tests/1 skip, release-static은 원 로그 재사용. 날짜와 기존 결과/시안/정책/서버 보존. |

## 직접 실행한 기능

기존 실제 앱 `http://localhost:8091/plan`, 탭 `8392f001-046a-4ed0-b8d9-524663f3775a`를 URL/DOM 확인 후 사용했다. 합성 UI 입력만 사용했고 hidden state/API/token/inert 주입은 하지 않았다. 기본 IAB host unavailable 근거와 승인된 Orca fallback을 재사용했다. 설치 CLI browser/orchestration guide를 읽었고 page scoped viewport만 바꾸었다. light는 이미 켜져 있음을 DOM으로 확인했다.

1. **한 문장과 nullable minimum:** `기능검증 12월1일 단어 30개` 한 문장만 생성했다. 저장 뒤 정확한 `반복 계획 추가` 초점/root.inert=false를 확인했고 재열기에서 원문과 자동 이름, 빈 최소/선택값을 확인했다([09-null-reopened.json](./09-null-reopened.json)). 빈 UI를 API null의 직접 관측으로 확대하지 않고 builder·DTO·mock 계약 테스트와 결합했다.
2. **선택값·기존 편집:** 이름 `독립 검증 계획`, 원문 `기능검증 12월1일 단어 30개`, 시작상황 `아침 식사 후`, 최소 `단어 3개 읽기`, 평소 분량/시간 `30개/25`, 작은 버전 `3개/2`, 다음행동 `어제 틀린 단어부터 펼치기`를 저장했다. [22-options-reopened.json](./22-options-reopened.json)에서 전부 재열기 보존을 확인했다. 이름이 바뀌어도 정확한 변경된 계획행에 초점이 돌아왔다([19-edit-save-focus.json](./19-edit-save-focus.json)). 시작일을2026-12-02로 변경 저장한 뒤 [101-date-reopen.json](./101-date-reopen.json)에서 재확인했다. 미저장 원문 편집을 버린 뒤 다시 연 원문도 원래 값이었다.
3. **오류와 수정/취소:** 빈 행동 제출은 행동 입력 초점·인접 alert·aria-invalid/description으로 복구했다([55-empty-stable.json](./55-empty-stable.json), [05-empty-error-stable.png](./05-empty-error-stable.png)). 날짜2026-02-30은 실제 날짜 입력 초점, 인접18px 설명, invalid/description을 확인했고 CTA보다 위였다([74-date-error-stable.json](./74-date-error-stable.json), [08-date-error.png](./08-date-error.png)). 날짜 취소는 오늘부터·행동 초점·화면 오류 없음으로 복원됐다. 요일 오류는 아래 F1/F2와 같이 직접 재현했고 취소 후 매일 저장 및 재선택한 월요일 저장을 각각 완료했다([50-cancel-save.json](./50-cancel-save.json), [92-monday-submit.json](./92-monday-submit.json)).
4. **dirty/초점:** 기존·신규 모두 Escape/닫기→계속 작성으로 입력이 유지되고, 버리기 후 정확한 원래 계획행 또는 반복 계획 추가로 복귀하며 root.inert=false였다([117-edit-discard-stable.json](./117-edit-discard-stable.json), [133-new-discard-stable.json](./133-new-discard-stable.json)). 계속 작성은 확인창을 열었던 실제 입력/닫기 버튼으로 복귀했다. 신규 마지막 입력에서 Escape를 연 경우 [129-new-continue-focus.json](./129-new-continue-focus.json)의 같은 마지막 입력과 값이 유지됐다. 즉시 DOM에서 body/CTA가 보인 전환 프레임은 안정된 후속 자료와 구분했다.
5. **짧은 화면과 옵션:**390×480 신규 마지막 입력 y300.203–350.203, CTA382–430, body scrollTop723/scrollHeight994/client271을 확인했다([125-new-last-stable.json](./125-new-last-stable.json), [12-new-last-option.png](./12-new-last-option.png)). 기존 마지막 입력 y220.703–270.703, 수정 적용일310.703–360.703, CTA412–460으로 겹치지 않았다([108-existing-last-stable.json](./108-existing-last-stable.json), [10-existing-last-option.png](./10-existing-last-option.png)). 최하단 상태 버튼도 UI focus로 접근했다. 이번 세션의 일부 wheel 명령은 성공 응답에도 DOM scrollTop이 변하지 않아 성공으로 계산하지 않았고 실제 focus/키보드에 따른 scroll 변화와 화면 노출을 확인했다. 앞선 독립 검토의 정확한90px wheel 복구는 재사용 근거이며 이번 실행에서 동일90px 이동을 실측했다고 주장하지 않는다.
6. **정상 폭:**320/390/430에서 각3행/6조작의 새 기하 검사가 통과했다.320/430 캡처는 반복행 키보드 초점 링이 있는 동일 값 상태이며 정상 무초점 시각 비교와 혼동하지 않는다. 최종390은 제목·목표·행동·매일·오늘부터·선택접힘, 키보드 없음/포커스 링 없음으로 복원했다. 입력72/padding12/16·24, 날짜 bottom=disclosure top605.203, sheet590.797(70%), CTA48이었다. 긴 문구·dark의 전체 시각 재실행은 기존 unchanged 근거 재사용이다.

![현재 최종390 light](./16-final-normal.png)

## 잔류 발견 사항과 독립 심각도

**F1 — 낮음/P3, AC P3, 미해결·비필수:** 요일0 제출 후 설정 변경 취소는 매일과 행동 초점을 복원하지만 `반복할 요일을 하나 이상 선택해 주세요`와 aria-invalid가 남는다. [48-days-cancel-stable.json](./48-days-cancel-stable.json), [04-days-cancel.png](./04-days-cancel.png)에서 직접 확인했다. 같은 상태에서 아무 텍스트를 고치지 않고 추가하기를 눌러 매일 계획 저장에 성공했다. 요일 재선택·완료에도 오류가 잔류하는 이벤트 구조다. `goal-plan-form.tsx`의 요일 setValues/취소가 error를 지우지 않으며 일반 update와 정상 save에서 지운다. 값 손실·잘못된 요일 저장·재시도 차단이 없어 낮음으로 판정했다. 관련 설정 수정/취소 시 해당 필드 오류를 초기화하는 후속 보정이 적절하다.

**F2 — 낮음/P3, AC P4, 미해결·비필수:**390×480에서 요일 편집을 펼친 채7요일을 해제하고 제출하면 반복행 y52.703–116.703의 위43px가 본문 시작95.203의 헤더 뒤로 가린다. [42-days-error-stable.json](./42-days-error-stable.json), [02-days-error.png](./02-days-error.png)에서 재현했다. 라벨/값이 가려지는 실제 결함이며 transient라고 면제하지 않는다. 설명116.703–140.703 및 `반복할 요일` 문맥과7개44px 수정 버튼은 보인다. 취소·월요일 선택과 다음 저장이 각각 성공했고 후속 [88-scroll-final.json](./88-scroll-final.json)에서는 행95.203–159.203 전체가 본문에 노출됐다. 초기 wheel 시도는 no-op이므로 동일90px 복구의 새 성공 증거로 쓰지 않았다. 오류 설명만 nearest로 스크롤하는 현재 `goal-plan-form.tsx:95–105` 경로에서 초점행까지 함께 노출하는 후속 개선이 적절하다. 핵심 수정 조작과 설명이 보이고 저장이 가능하여 원래 P4를 차단하는 필수 결함으로 보지 않았다.

**F3 — 소스 확인/실행 미확인, AC P3, 미해결·비필수:** 상태 변경 실패 시 `changeStatus` catch는 error를 설정하지만 confirmation이 유지되면 footer가 사라지고 그 안의 InlineNotice도 렌더링되지 않는다(`goal-plan-form.tsx:144–155,189–209,566–597`). 재시도·취소 버튼은 남고 submitting ref는 풀리지만 사용자에게 실패 이유를 보여주는 경로가 빠져 있다. HEAD와 현재 changeStatus 본문이 동일하고 기존 footer 조건도 동일함을 직접 비교했다. 기존 동작 보존을 요구한 이번 시각 보정의 신규 회귀는 아니며 live/API 실패를 강제로 주입하지 않았다. 상태 변경 실패 안내는 후속 검증/개선 대상으로 남기며 이 부분의 실제 오류 UX pass는 주장하지 않는다.

판정은 단일 수정 라운드 소진과 무관하다. F1/F2의 진행 차단·저장 오류·값 손실 여부를 직접 확인한 결과이며, 오류 상태가 완전히 무결하다는 주장이 아니다. F3는 소스 추론과 live 재현을 분리했다. 새 필수 합격 조건을 추가하거나 기존 실패를 덮어쓰지 않았다.

## 소스·계약·공유 회귀

[source-final-verification.json](./source-final-verification.json)에 예약9파일 snapshot 직접 실측과 source6개 실제/제출 SHA256을 기록했다. 예약 밖 app-icon/goal-overview도 실제 소스와 diff를 읽었다. 누적 소스 diff가 `frontend-fix-full-source.diff`와 byte-identical이며, 최신 폼의 paddingVertical/Horizontal를 이전 padding으로 역치환한 hash는 최초 구현 hash와 같았다. 전체 git diff에는 기존 `design-qa.md`도 포함되며 읽기만 했다. 새/기존 untracked 목록과 해시를 대조해 본 감사 폴더 밖의 추가 수정이 없음을 확인했다. 범위 점검은 과거 모든 PNG의 재검증과 다르다.

- `goal-plan-form-values.ts`: 초기 minimum null→빈 UI, 별도 name/raw standard 유지,500자 행동·120자 이름·200/300자 선택값·100자 분량·1–1440 정수 시간 검증, dates/days 오류 필드 식별. 비어 있는 minimum은 명시 null이며 표준을 복제하거나 AI 분할하지 않는다. 최소 텍스트를 비우면 minimum 전체가 null로 제거되는 기존 의미도 보존한다.
- DTO와 `goal-plan-api.ts`: optional/null minimum을 허용하고 builder 결과를 create/update에 그대로 전달한다. 표준과 minimum의 amount/minutes, timezone/notification precision, effective date를 보존한다. mock store는 null/omitted minimum을 null로 처리하며 실패한 validation 이전에 원본 계획을 덮지 않는다. UI에서 실API를 호출하거나 네트워크 응답을 조작하지 않았다.
- `GoalPlanList`: 편집 snapshot을 유지하고 disappeared/archived/version/status/goal 변경 시 blocked를 전달한다. `GoalPlanForm`: blocked 저장 차단, submitting ref의 즉시 중복 제출/닫기 차단, isPending 기반 field/CTA 잠금, 실패 시 ref 해제로 재시도. `useChangeGoalPlan`: 현재 owner/token 확인 후 cache 반영과 관련 query invalidation. 서버 동시 변경 타이밍이나 HTTP 멱등성 보장은 미검증이다.
- shared `DetailSheet` 기본84%/expanded96%, 이 폼만70% opt-in; property row default56/opt-in64; AppIcon menu20 유지/chevron18 opt-in. goal-overview는 기존 저장색 getter를 전달하는 한 줄 연결이며 다른 기능 변경이 없다. 기존 독립 [Task 상세/메뉴/폼 근거](../repeat-plan-sheet-polish-visual-2026-11-30/README.md)를 읽고 unchanged shared hash로 재사용했다. 이번에 Task 화면을 다시 실행했다고 주장하지 않는다. ConfirmDialog는 실제 신규·기존 dirty 동작과 native prop callback 단위 테스트를 직접 실행했으나 단위 테스트를 실기기 관측으로 확대하지 않는다.

## 새 실행과 재사용 검사

- **새 실행:** [targeted-tests.log](./targeted-tests.log),4 suites/33 tests pass: goal-plan-form-values, mock-goal-plan-store, mock-goal-occurrence-store, confirm-dialog. 단순 스타일 복제 테스트를 추가하지 않았다. 입력/계약·nullable/retain/clear·잘못된 업데이트의 원본 보존·상태 전이·minimum 없는 occurrence 거부·confirm 보존을 검증한다.
- **새 실행:** [layout-check.log](./layout-check.log),320/390/430 각3행/6조작 pass. 소스6개 Prettier check pass, 새 MD/JSON만 명시 목록으로 format/check, local doc links와 git diff --check, 시작/종료 snapshot·기존 파일 SHA 검증. 기하와 캡처 메타데이터를 미감 판정으로 대체하지 않는다.
- **재사용:** 수정자의2 suites/19 tests; 이전 전체131 suites/714 tests pass와 기존 real integration1 skip; release-static pass; 수정자 type/lint/format/doc links pass. 원 로그를 읽었고 이번 새 실행 수치에 합산하지 않는다.
- **재사용된 validate 실패:**2026-11-30 약23:55 로그의 canonical40일>30일 만료로 전체 validate는 FAIL이다. 현재 날짜는12월1일이며 오늘 새로40일을 측정했다고 쓰지 않는다. canonical 날짜/manifest는 바꾸지 않았다. 전체 validate를 불필요하게 반복하지 않았고 전체 출시 통과를 선언하지 않는다.

## 캡처·산출물·인계

제출한 현재 PNG는02/04/05/08/10/12/14/15/16의9개다. 결과 visual_evidence와 private `functional-capture-manifest.json`이 정확히 대응하며 screenshot 원문 stdout·command/exit/stderr wrapper, 실제 receipt ID/page/native path, 복사본 SHA256을 보존했다. `ui_capture_evidence.py`는 metadata consistency 검사다. native 원본은 수정·변환·삭제하지 않았다. 중간01/03/06/07/09/11/13은 보조 이력으로 보존하되 결과 목록에서 제외했다. 특히09/11은 캡처가 화면 일부를 축소해 담는 이상 프레임이어서 화면 품질/정확한 복구의 근거로 채택하지 않았다. DOM과 안정된 다른 캡처를 사용했다.

공통 AGENTS/projectsREADME, verifier와 ai-role-verifier, 모바일 AGENTS/UI 정책을 읽었다. 설치 selector의 break-ui `0f2e23b3` pilot와 CATALOG의 빈값·하나/여러값·문자/시간 경계 방법을 허용된 UI에 적용했다. 제품 토글/fixture나 외부 엔진/위임 흐름을 설치·실행하지 않았다. Impeccable/Web 지침은 후보 목록 확인까지만 했으며 해당 엔진을 실행하거나 최신 외부 웹 규칙 검토를 수행했다고 주장하지 않는다.

실기기 iOS/Android, OS keyboard, 실제 safe area, font-scale1.5, live API failure/stale/pending/double-submit 타이밍은 **미검증**이다. mock UI와 소스·관련 테스트의 통과를 native/live 통과로 확대하지 않는다.

최종 앱 탭은390×844/light/토익900점/영단어30개/매일·오늘부터/옵션접힘·키보드없음이다. 기존8091 mock 서버 PID63817과 keep-open terminal `term_f42e7294-0381-46e2-a7db-b8aa6ca9e744`은 살아 있고 종료하지 않았다. `server.json` 소유권은 조율자에게 그대로 남겼다. 검증용 mock 계획3개는 UI 실행 이력으로 남으며 운영 데이터가 아니다. 서버·탭 최종 종료 및 controller 마감은 조율자가 수행한다.

> > ai-workflow : verifier · 별도 native 기능 검증,33 tests·현재 snapshot 확인,미검증 범위 분리
