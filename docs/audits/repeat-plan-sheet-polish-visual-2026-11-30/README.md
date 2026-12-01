# 승인 v3·0px 시트 독립 시각 검토

2026-11-30. **changes_requested — 정상 입력 내부 세로 여백 1건을 수정한 뒤 독립 시각 재검토가 필요하다.** 제품 코드를 직접 수정하지 않았고 후속 독립 기능 검토를 시작하지 않았다. native 작업 전달 결과는 succeeded이며 제품 시각 gate는 fail이다. 결과의 self_test=fail은 승인 시안 불일치가 직접 재현되었다는 뜻이다.

| 원래 AC | 판정             | 근거와 범위                                                                                                                                                                                             |
| ------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P1      | pass             | 제목22/30, 목표14/20+저장색, 본문16/24·field72, 바깥20, 속성64·gap12·별도값/화살표, 왼쪽 추가설정48·외부gap0, 정상70%·CTA48을 직접 확인했다.                                                            |
| P2      | fail             | 동일 normal390 light에서 필드 내부 세로 패딩이 승인12px 대신8px다. 여섯 차원 및 전체/상세의1배/2배 직접 비교를 완료했고 정량 검사만으로 통과시키지 않았다.                                              |
| P3      | pass             | mock 저장·재열기·기존 이름/원문/선택값·nullable 최소·설정 취소·계속 작성·버리기·trigger 초점을 직접 확인했다. 기존 요일 오류 잔류는 P3 비차단으로 기록했고 stale/pending은 소스·기존 테스트 재사용이다. |
| P4      | pass             | 320/390/430,390×480, 긴 목표/문장, 실제 스크롤·추가설정 최하단, 빈문장/요일0/날짜 오류와 인접 설명, 공용 Task/메뉴/확인창을 직접 확인했다. 실기기/OS키보드/live는 미확인이다.                           |
| P5      | pass (범위 한정) | 구현자 검사 로그 재사용+이번 실제UI/기하/보고서 검사. 전체 validate는 기존 canonical40일 만료로 여전히 FAIL이며 릴리스 통과가 아니다. 제품/정책/기존 문서·시안/서버·전역설정은 보존했다.                |

## 동일 조건과 판정

기준은 [승인07 PNG](../../design/repeat-plan-input-options-2026-11-21/spacing-refinement-2026-11-30/07-whole-sheet-gap0.png), [v3 HTML](../../design/repeat-plan-input-options-2026-11-21/spacing-refinement-2026-11-30/spacing-preview-v3.html), [구현 수용 범위](../../design/repeat-plan-input-options-2026-11-21/spacing-refinement-2026-11-30/IMPLEMENTATION_ACCEPTANCE.md)다. 430×960 원본에서(20,48)의390×844 제품 영역만 비교했다. 실제는 기존 앱 탭 `8392f001-046a-4ed0-b8d9-524663f3775a`, `http://localhost:8091/plan`, CSS390×844/DPR1, light, 토익900점/영단어30개/매일·오늘부터/설정접힘/키보드없음이다. 외부 캡션/여백과 배경 목록은 제외했다. 정적 시안 탭이나 구현자 과거 이미지를 현재 구현 캡처로 사용하지 않았다.

![독립 관측 정상390](./02-normal-390.png)

| 시각 차원       | 판정     | 독립 관찰                                                                                                                                               |
| --------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| theme_reference | pass     | 흰 시트·짙은 제목·slate 보조값·파랑CTA의 역할이 기준과 같다. 저장 목표색 차이는 사전 허용이다. 전체 일치는 아래 밀도 결함 때문에 실패한다.              |
| hierarchy       | pass     | 제목→목표→핵심 한 문장→속성→선택 설정→CTA 순서가 분명하다. 추가 설정이 별도 카드처럼 떨어지지 않는다.                                                   |
| typography      | pass     | 22/30·14/20·16/24 위계가 실제/확대에서 유지된다. chevron18/슬롯16, 닫기24의 무게가 적절하고 값과 붙지 않는다.                                           |
| spacing_density | **fail** | field72의 문장이 기준보다 약4px 위에 놓인다. 세로8/가로12 실측과 기준12가 다르다. 그 외 속성64, 설정48/외부0, CTA48 및 그룹/하단 빈 공간의 균형은 맞다. |
| alignment       | pass     | 라벨 x56, 값 우측342, chevron슬롯354–370. 반복/시작일에서 일치하며 라벨·값·화살표가 분리된다. 날짜 bottom과 설정 top=605.203125로0px다.                 |
| consistency     | pass     | 공유 Task 상세84%, 폼 속성56px·menu20px가 유지된다. 새 chevron opt-in은 다른 소비자 기본 크기를 바꾸지 않는다.                                          |

**V1 — P2 필수 수정:** [기준 상세2배](./reference-detail-2x.png)와 [실제 상세2배](./implementation-detail-2x.png)를 보면 입력 문장 위 여유가 줄고 아래가 더 비어 보인다. v3 `.input { padding:12px }`에 비해 [현재 DOM 토큰](./final-normal-tokens-data.json)은 `padding:8px 12px`다. `src/features/goals/goal-plan-form.tsx:662`의 `padding:spacing[3]`와 `src/components/ui/text-field.tsx:65`의 `paddingVertical:spacing[2]` 조합을 확인했다. 폼 범위에서 세로12px을 명시하고 같은 정상 상태를 재대조해야 한다. 이 차이는 플랫폼 글꼴·small/expanded 허용 사유에 해당하지 않는다. 전역 TextField 패딩을 바꾸라는 요청은 아니다.

네 가지 실제 관측은 [전체1배 기준](./reference-full-actual.png)/[현재](./02-normal-390.png), [전체2배 기준](./reference-full-2x.png)/[현재](./implementation-full-2x.png), [상세1배 기준](./reference-detail-actual.png)/[현재](./implementation-detail-actual.png), [상세2배 기준](./reference-detail-2x.png)/[현재](./implementation-detail-2x.png)다. 전체2배780×1688, 상세는 제품좌표(0,270)390×395 및2배780×790이다. 파생 이미지는 확대 관측용이며 원본·native PNG는 변환/삭제하지 않았다. strict 결과의 source_ref는 영수증이 있는 실제02 캡처를 가리킨다.

## 실제 상태·오류·공유 회귀

- [320](./03-normal-320.png)·[430](./04-normal-430.png)은 값/화살표가 충돌하거나 가로 넘침이 없다. [긴 목표/문장320](./16-long-goal-action-320.png)은 목표가 두 줄로 흐르고 긴 입력은72px 필드 내부에서 스크롤된다. 값을 축약해 저장하지 않았다.
- [390×480 초기](./05-short-top.png)에서는 추가 설정이 본문 아래에 있다. 실제 포인터 스크롤 후 [설정 발견](./20-short-disclosure-visible.png), focus+Enter로 펼침, [신규 마지막 필드](./23-create-bottom-keyboard.png)에 키보드 초점·본문스크롤로 도달했다. scrollTop727/scrollHeight998/clientHeight271이며 마지막 입력 y302.203125–350.203125, 고정 CTA y382–430으로 조작 가능하다. [기존 편집 최하단](./13-edit-expanded-bottom.png)은 실제 wheel로 scrollTop935/1236/301을 확인했다. 짧은 첫 캡처에 설정이 없다는 이유로 접근 실패라고 판정하지 않았다.
- [빈 입력](./08-empty-error.png), [잘못된 날짜2026-02-30](./11-date-error.png), [요일0 안정 상태](./22-days-error-settled.png)에서 해당 컨트롤 초점·aria-invalid·aria-describedby의 실제 alert 연결과 화면 내 설명을 확인했다. 설정을 닫고 제출한 경우와 [펼친 채 제출](./24-days-open-submit-settled.png)을 모두 재확인했다. 요일 행은 y95.203125–159.203125, 설명은159.203125–183.203125로 본문 안에 노출된다.
- 첫09에서는 초점 행 일부가 헤더에 가려 보였다. 후속 안정된 두 실행에서 재현되지 않아 확정 필수 결함으로 올리지 않았다. CLI 전환 직후 BODY 초점도 안정된 DOM에서 정확한 트리거 복귀를 재확인했다. 중간 프레임을 제품 결함/통과 근거로 혼동하지 않았다.
- **기존 P3:** [요일 오류 후 설정 취소](./10-days-cancel-stale-error.png)에서 매일 값은 복구하지만 오류문구·aria-invalid가 다음 텍스트 수정/제출까지 남는다. 요일을 재선택하고 완료해도 같은 잔류를 관찰했다. 값 손실/저장 불능은 없으며 기존 이벤트 경로다. 별도 정리할 비차단 항목이고 canonical 만료와 다른 문제다.
- 신규 저장→재열기에서 최소 실천 빈 값·기본 이름/원문을 확인했다. 기존 편집으로 이름 `단어 복습`, 시작상황 `아침 식사 뒤`, 최소 `영단어 3개 읽기`, 다음행동 `어제 틀린 단어부터 펼치기`를 보존하고 원문 `영단어 30개 외우기`가 유지됨을 재열기로 확인했다. 빈 최소의 null 매핑은 builder 소스와 기존 테스트를 함께 사용했다.
- 미저장 Escape→[계속 작성/버리기 확인창](./15-confirm-stable.png)에서 내용 보존과44px 이상 버튼을 확인했다. [신규 버리기](./discard-create-settled-data.json)는 정확한 `반복 계획 추가`, [편집 버리기](./discard-edit-settled-data.json)는 `단어 복습, 매일, 수정`으로 초점을 돌리고 root.inert=false였다. 변경 없는 편집 Escape는 확인창 없이 닫혔다. 계획 설정 취소는 원래 요일/날짜와 행동 입력 초점을 복원했다.
- [Task 상세](./17-shared-task-detail.png)는 top135.047/height708.953(84%), [메뉴](./18-shared-task-menu.png)는 기존20px 아이콘, [폼](./19-shared-task-form.png)은 기본56px 속성행이다. 반복 설정 복귀는 [정확한 반복 트리거](./task-setting-return-data.json), 메뉴 Escape는 더보기, 상세 Escape는 [정확한 Task 상세 트리거](./task-detail-close-settled-data.json)로 돌아왔다. root.inert도 정상 해제됐다.
- [dark](./25-dark-normal.png)는 검토 탭의 media만 바꾸어 기존 토큰이 적용되는 것을 직접 보았다. 라이트 원본 일치와 별도 범위다. 끝에는 [390×844 light 정상 작성](./26-final-normal-light.png)으로 복원했다. OS/계정/다른 profile 설정은 건드리지 않았다.

## 근거 무결성과 검사 범위

예약9파일에 대해 `development_workflow.snapshot`을 읽기 전용으로 처음과 끝에 직접 계산해 동일한 `f07c85748ba52d8ed0448b3e6083cf500e7ba48c920998074a55ef042e637766`을 얻었다. [최종 검증](./snapshot-final-verification.json)에 제출 source6개 모두의 SHA256 일치를 기록했다. 예약 밖 `app-icon.tsx`·`goal-overview.tsx`도 소스/diff/해시를 읽었다. 구현자가 제출한 전체49파일 해시도 일치했다. 전체gitdiff/new 자료·신규 설계 문서의 범위/내용/메타데이터를 확인했지만 모든 과거 PNG를 재감상했다는 뜻은 아니다. 승인07과 실제 새 캡처를 직접 보았고 옛02/04·생성01~03을 승인안으로 바꾸지 않았다.

`collect-ui-layout`으로 이번 실제 DOM 자료를 새로 수집하고 `check:ui-layout`을 직접 실행했다. 정상390/320/430·긴320·short 각3행/6조작, Task폼3행/13조작, Task상세4행/7조작이 통과했다. 기하 검사의 clipped/화면밖 행은 화면 노출 pass로 간주하지 않고 위 직접스크롤/캡처/DOM으로 보완했다.0행 통과를 사용하지 않았다.

기존 frontend의 `npm validate` 시도,131 suites/714 tests pass(기존 integration1 skip), 관련3 suites/39 tests, 최종 typecheck/lint/format/docs-link 및 release-static 결과를 읽고 재사용했다. 이번에 전체 관련 테스트를 다시 실행하지 않았다. 전체 validate는 기존 canonical40일/허용30일 때문에 여전히 FAIL이다. 기존 manifest/날짜를 고치거나 이번 캡처를 canonical 갱신으로 사용하지 않았다. 새 보고서 MD/JSON만 기존 Prettier로 정리했고 로컬 문서 링크와 git diff --check가 통과했다.

공식 CLI screenshot 원문 wrapper와 native PNG·복사본·SHA256은 비공개 `visual-capture-manifest.json`에 있다. 제출19개 실제 PNG는 결과의 implementation evidence와 정확히 대응하며 원본07 design_reference는 manifest에서 제외했다. `scripts/ui_capture_evidence.py`로 직접 검사한 결과19개 모두 metadata_consistent로 통과했고 비공개 `visual-capture-check.json`에 보존했다. 이는 메타데이터 일치 검사이며 미감 pass 인증이 아니다.06/07/12/21은 기대했던 최하단에 미도달한 중간 상태,14는 전환/viewport 이상 프레임,09는 안정 재현이 안 된 초기 오류 관측이므로 판정용 manifest에서 제외하고 기록만 보존했다. 모든 원문 조작은 [ui-actions.jsonl](./ui-actions.jsonl)에 있다.

## 적용 지침·한계·인계

공통 AGENTS·projects/README, 프로젝트 AGENTS, designer 역할·ai-role-designer와 관련 UI 정책을 적용했다. 실제 설치 후보 select를 확인해 frontend-design `2c5958ec` pilot의 화면 비교/위계, Impeccable `c4cd1924`의 critique/Operate를 reference-only로 사용했다. 엔진/launcher/detector/원문 위임/새 확인 흐름은 실행하지 않았다. Product Design 전용 도구는 세션에 제공되지 않아 audit를 실행하지 않았다. 스킬을 읽었다는 사실을 visual pass 근거로 사용하지 않았다.

기존 IAB host unavailable 근거를 재사용해 승인된 Orca fallback 및 설치버전 guide를 따랐다. viewport reset·전환 안정화와 focus+Enter를 사용했으며 hidden state/API/token/inert 강제 주입은 하지 않았다. 접근성/스크롤 측정은 DOM 읽기 전용이다. live API 실패·서버 동시 변경·중복 제출 타이밍은 강제 재현하지 않고 기존 guard/테스트를 재사용했다. 실기기 iOS/Android, OS 키보드, 실제 safe area, 글자확대1.5는 unverified다.

정확한 사전 허용 차이는 static DOM→접근 가능한 RN 컨트롤, 실제 저장 목표색, 플랫폼 글꼴/safe area, 작은/펼친/편집 상태 확장과 스크롤이다. 정상 시트 top253.203125/height590.796875는 약70% 목표의 비율 반올림이며 기준top252와 약1.2px 차이를 허용 범위를 늘리는 새 정책으로 만들지 않았다. 기존 handle색이 약간 옅은 점은 구조적 문제가 없는 관찰이다. 입력 세로8px은 이 허용 목록에 추가하지 않았다.

서버8091/PID63817과 keep-open terminal 소유권은 조율자에게 그대로 인계한다. 새 작업/정책/Entry·helper·모델변경·추가 시각선택은 만들지 않았고 과거 실행/수정 기록을 초기화하지 않았다. 제품 소스·기존 결과/controller/guard/정책은 읽기 전용으로 유지했다. 미완료는 V1 폼 패딩 수정과 독립 시각 재검토이며 시각 gate 통과 뒤에만 별도 독립 기능 검토를 진행한다.
