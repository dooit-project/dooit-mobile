# v3·0px 단일 수정 후 독립 시각 재검토

2026-12-01(KST). **시각 단계 pass, self_test pass — V1 해소를 독립 확인했다.** P1~P5와 여섯 정상 시각 차원이 모두 범위 내 pass다. 필수 P0/P1/P2 미해결은 없고 아래 비차단 P3 두 관찰은 남긴다. 이는 별도 독립 기능 검토·실기기·전체 출시 준비 완료가 아니다. 수정1 라운드를 추가하지 않았으며 제품 소스는 읽기 전용으로 유지했다.

## 기준·범위·무결성

- 이번 단위: 승인 v3 정상 입력의 vertical8→12 수정 후 원래 시안과 관련 상태 재검토.
- 기준: [07 원본 PNG](../../design/repeat-plan-input-options-2026-11-21/spacing-refinement-2026-11-30/07-whole-sheet-gap0.png), [v3 HTML](../../design/repeat-plan-input-options-2026-11-21/spacing-refinement-2026-11-30/spacing-preview-v3.html), [수용 범위](../../design/repeat-plan-input-options-2026-11-21/spacing-refinement-2026-11-30/IMPLEMENTATION_ACCEPTANCE.md). 원본430×960 중(20,48)의390×844만 제품 비교 영역이다. 이전02/04·생성01~03은 최신 승인안으로 사용하지 않았다.
- 유지: 제목·목표 맥락·한 문장·기본/선택 설정·저장/편집/오류/초점 계약, 공통 컴포넌트 기본값.
- 수정 검토 범위: `styles.input`의 `padding` 대신 `paddingVertical:spacing[3]`, `paddingHorizontal:spacing[3]` 두 속성. 소스 수정은 구현자가 했으며 검토자는 새 보고/캡처/DOM만 작성했다.
- 범위 밖: 새 기능/정책/Entry/worker/모델변경/서버종료/백엔드/실DB/commit/push/deploy.
- 완료 조건: 같은390 light 전체·상세1배/2배, 실제 작은 화면·옵션·오류·저장/취소, 새 기하·증거 검사와 한계 기록.

현재 implementation stage는 `85bcc4d76070497e9e8f5d30083609f4`, visual stage는 `340e4404328245f2b61118c34b571a6b`다. 예약9파일을 `development_workflow.snapshot`으로 직접 실측한 시작/종료 hash는 `e5f95d4956c86b838e6dbecedebf14407743bbeded84d74275cd5a5f978a9fca`로 같다. [소스 최종 검증](./source-final-verification.json)에 source6개 제출/실제 해시와 예약 밖 `app-icon.tsx`, `goal-overview.tsx`를 포함했다. 두 파일의 실제 소스·diff를 읽었고 전체 source diff가 제출본과 같았다. 명시 패딩을 역치환한 원문 hash도 이전 goal-plan-form hash와 일치하여 수정 범위가 두 속성뿐임을 확인했다.

`entry-input.json`, 이전 `visual-stage-result.json`/`visual-report.md`, 수정자 결과·보고·completion과 재검토 reservation을 읽었다. 이전 changes_requested/self_test fail 문서는 보존했고 그 hash 불변을 확인했다. 전체 git diff와 새 수정 감사 자료·파일 목록/해시를 확인했으며 모든 과거 이미지를 다시 시각 검증했다고 주장하지 않는다.

## 같은 정상 화면 직접 비교

![현재 독립 캡처](./01-normal-390.png)

현재 앱은 기존 탭 `8392f001-046a-4ed0-b8d9-524663f3775a`의 `http://localhost:8091/plan`이다. 진입 시 URL/DOM을 확인하고 이 탭만 light로 설정했다. CSS390×844/DPR1, 토익900점/영단어30개/매일·오늘부터/옵션접힘/키보드없음을 맞췄다. 캡션·외부여백과 배경 목록 데이터는 비교에서 제외했다. [최종 정상 화면](./18-final-normal.png)도 같은 조건으로 직접 확인했다.

| 차원            | 판정 | 관찰                                                                                                                               |
| --------------- | ---- | ---------------------------------------------------------------------------------------------------------------------------------- |
| theme_reference | pass | 흰 시트·짙은 제목·slate 보조값·파랑 CTA의 역할이 같다. 저장 목표색 차이만 기존 허용 범위로 구분했다.                               |
| hierarchy       | pass | 제목→목표→한 문장→속성→추가 설정→CTA 순서가 자연스럽고 설정이 별도 카드처럼 떠 보이지 않는다.                                      |
| typography      | pass | 제목22/30 semibold, 목표14/20, 본문16/24. 라벨16/24와 값14/20의 대비, chevron18/슬롯16·닫기24의 무게를 확대에서 확인했다.          |
| spacing_density | pass | V1 해결: 입력72·네 방향12. 위쪽 치우침이 사라지고 속성64/64·gap12·disclosure48/외부0·CTA48 및 하단 빈 공간의 균형이 기준과 맞는다. |
| alignment       | pass | 라벨x56, 값 우측342, chevron슬롯354–370. 날짜 bottom과 설정 top=605.203125로0px이며 라벨·값·화살표가 다시 붙지 않았다.             |
| consistency     | pass | 공통 표현을 유지하고 이번 변경이 이 폼에 한정됐다. source hash 불변과 이전 독립 Task84%/폼56/menu20 근거를 함께 확인했다.          |

[현재 네 방향 computed](./normal-fields-data.json) 및 [마지막 실측](./final-tokens-data.json): input top381.203125/height72/padding12×4, title22/30, context14/20, sheet top253.203125/height590.796875(70%), rows64/64, disclosure48·외부0, CTA y746–794/48이다. 시안의 정수top252와 약1.2px 비율계산 차이는 약70%의 기존 목표 안이며 새 허용 정책을 만든 것이 아니다.

네 관측: [전체1배 기준](./reference-full-actual.png)/[현재](./01-normal-390.png), [전체2배 기준](./reference-full-2x.png)/[현재](./implementation-full-2x.png), [상세1배 기준](./reference-detail-actual.png)/[현재](./implementation-detail-actual.png), [상세2배 기준](./reference-detail-2x.png)/[현재](./implementation-detail-2x.png)를 모두 직접 열었다. 전체2배780×1688, 상세는 제품좌표(0,270)의390×395 및2배780×790이다. 위 패딩4px 차이를 원본과 다시 대조했으며 숫자/수정자 자체pass만으로 해소를 판단하지 않았다. 확대용 파생은 관찰용이고 공식 source_ref는 새 native01 원본 캡처다.

사전 허용 차이는 static DOM→접근 가능한 RN 컨트롤, 저장 목표색, 플랫폼 글꼴/safe area, 작은/편집/옵션 상태의 확장·스크롤뿐이다. 기존 handle색이 조금 옅은 관찰은 새 변경이 아니다. 정상 입력8px을 허용 차이로 옮기지 않고 실제12px 수정으로 해소했다.

## 원래 AC와 직접 실행

| AC  | 판정               | 직접 실행·소스·재사용 구분                                                                                                                                            |
| --- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P1  | pass               | 정상 위계·정렬·64/48/0·70%/CTA48을 새 캡처/DOM으로 확인.                                                                                                              |
| P2  | pass               | 동일 정상 조건 여섯 차원, 전체/상세1배/2배, 이전 V1 및 전체 정상 재검토 완료.                                                                                         |
| P3  | pass, P3 잔류      | 신규 저장/재열기, 최소 빈값, 이름/원문/옵션 편집 보존, 계속 작성·버리기·설정 취소를 직접 실행. nullable builder·stale/pending은 변경 없는 소스 및 테스트 근거 재사용. |
| P4  | pass, 아래 P3 제한 | 320/390/430·390×480, 긴 목표/문장, 마지막 옵션, 오류 설명·초점 연결을 직접 실행. 공통 Task·menu/default와 dark는 이전 독립 실행 근거 재사용.                          |
| P5  | pass, 범위 한정    | 수정자의 validate 시도/관련19 tests와 이전714 tests·release-static 재사용; 이번 UI·기하·캡처·문서 검사는 직접. 전체 validate는 canonical 만료로 FAIL 유지.            |

- [320](./02-normal-320.png)·[430](./03-normal-430.png)에서 값/chevron 충돌·가로 넘침이 없다. [긴 목표/문장320](./15-long-320.png)은 목표가 두 줄로 흐르고 행동72px 내부 scrollHeight120/clientHeight70이며 전체 값이 남는다. 실제 긴 목표명은 검사 후 `토익 900점 받기`로 복원했다.
- [390×480 첫 화면](./04-short-top.png)에서는 설정이 아래에 있다. 본문 wheel 후 [설정 발견](./05-short-scrolled.png), focus+Enter 펼침, [상단 옵션](./06-options-upper.png), [마지막 입력](./07-options-bottom.png)을 직접 확인했다. 옵션 한 줄50px/최소 실천74px, 사방12px이다. 마지막 필드 y300.203125–350.203125와 CTA382–430은 겹치지 않는다; body scrollTop723/994/client271이다. [기존 편집 최하단](./13-edit-bottom.png)은 scrollTop959/1260/client301이며 수정일과 상태 조작·CTA가 접근 가능하다.
- [빈 문장](./10-error-empty-settled.png): 행동 초점·aria-invalid/description 연결, 설명 y227.203125–245.203125. [날짜2026-02-30 오류](./09-error-date.png): 날짜50px·초점·연결 설명 y348.203125–366.203125, CTA382보다 위이며 실제 글자가 보인다. 설정 취소는 오늘부터와 행동 초점으로 돌아왔다. 즉시 DOM08에서 잠시 CTA 초점이 보였지만 안정된10에서 정확한 입력 초점을 재검증했다.
- 신규 저장 뒤 [재열기 값](./reopened-values-data.json)은 최소 빈값·자동 이름/원문·다음행동을 보존했다. 기존 편집으로 이름 `패딩 재검토`, 시작상황 `아침 식사 뒤`, 최소 `영단어 3개 읽기`를 저장하고 [재열기](./edited-values-reopened-data.json)에서 원문 `영단어 30개 외우기`와 다음행동까지 확인했다. empty→null 전송 계약은 builder/19 tests 근거와 구분했다.
- [계속 작성/버리기](./14-discard-confirm.png): 계속 작성은 긴 원문과 행동 초점 유지, 편집 버리기는 [정확한 계획행](./discard-edit-settled-data.json), 신규 버리기는 [정확한 반복 계획 추가](./discard-create-settled-data.json)로 복귀하며 root.inert=false다. 저장 후에도 각각 정확한 트리거로 복귀했다. 운영 데이터나 직접 API를 쓰지 않은 mock 입력이다.

## 비차단 관찰과 독립 심각도

1. **기존 P3 — 오류 잔류:** [요일 취소](./12-days-cancel.png)에서 매일/행동초점은 복원되나 오류 문구와 aria-invalid가 다음 실제 텍스트 변경/제출까지 남는다. 값 손실/저장 불능이 없고 이번 두 스타일 속성과 별개다. 해결로 표시하지 않았다.
2. **이번에 재현을 확정한 P3 — 요일 오류의 부분 가림:** 새390×480 폼에서 요일 편집을 펼치고7요일을 모두 해제한 뒤 제출했다. [첫 실행](./11-error-days.png)과 [독립 반복](./16-error-days-repeat.png)에서 초점행 y52.703125–116.703125 중 위쪽이 본문 시작95.203125의 헤더 뒤에 가려졌다. 오류 설명 y116.703125–140.703125, `반복할 요일` 문맥과 수정용7요일 버튼은 보이며 초점과 ARIA 설명도 연결된다. [실제 위90px 스크롤 복구](./17-days-scroll-recovery.png)에서는 행 전체 y142.703125–206.703125가 보인다. 입력 수정·취소·저장이 막히지 않고 초점이 유실되거나 완전히 사라지지 않아 낮은 우선순위 P3로 판정했다. 이전 보고서의 ‘안정 재현되지 않음’은 이번 두 재현으로 보완하며 단순 전환 프레임이라고 단정하지 않는다. 정상 시안 비교와 별도인 오류 상태 개선 항목이다.

위 관찰을 무시한 완전 무결점 pass가 아니다. 원래 P4의 오류 설명 노출·연결·복구 가능한 조작은 확인했고 부분 초점 가림의 제한을 남겼다. 새로운 필수 P0/P1/P2로 판단할 데이터 손실·진행 차단·정상 기준 이탈은 없었다. 수정1 라운드 소진을 이유로 심각도를 낮춘 것은 아니며, 검토자는 별도 수정/새 배정을 실행하지 않는다.

## 재사용 검사와 새 검사

현재 두 속성 외5개 source와 공용 TextField는 이전과 동일하다. [이전 독립 보고서](../repeat-plan-sheet-polish-visual-2026-11-30/README.md)의 Task 상세84%(708.953125), 폼 속성56px·menu20, 메뉴 Escape/설정 복귀/정확한 상세 trigger와 root inert 해제, dark 토큰 관측을 읽고 재사용했다. 이번에 다시 Task 화면을 열거나 dark를 바꾸지 않았다. app-icon opt-in의 기본 menu20은 소스/diff/해시와 이 근거로 확인했다.

수정자의 `frontend-fix-validate.log`는2026-11-30 23:55경 type/lint/format/doc links 통과 뒤 canonical40일/한도30일로 실패했다. 현재 날짜가12월1일임을 구분하며 만료일/manifest를 고치거나 오늘도40일을 새 측정했다고 주장하지 않는다. `frontend-fix-tests.log`의2 suites/19 tests와 이전 `tests.log`의131 suites/714 tests(기존1 skip), `release.log`의release-static 통과를 재사용했다. 전체 validate 및 출시 완료는 여전히 FAIL/미완료다.

이번 직접 검사는5개 새 `collect-ui-layout` 자료와 `check:ui-layout`:390/320/430/long320/short 각3행·6조작 pass다. 짧은 화면의 화면 밖 disclosure도 기하 목록에 포함되므로 그 결과만으로 노출을 통과시키지 않았고 실제스크롤05/07/17로 따로 검증했다.0행·미표시를 통과로 쓰지 않았다. 새로운 MD/JSON만 기존 Prettier로 정리하고 로컬 문서 링크·diff 검사를 직접 통과했다. 새 검사 결과는 `verification-results.json`에 보존했다.

## 캡처·한계·인계

공식 screenshot wrapper는 `[정확한CLI,screenshot,--page,실제page,--json]`, exit0, 원문stdout JSON문자열, stderr빈값으로 보존했다. native PNG는 삭제/변환하지 않았다. 새 결과의 implementation PNG17개와 비공개 `visual-recheck-capture-manifest.json`은 정확히 대응한다. 중복 초기08만 제출에서 제외하고 전체 이력은 별도 all-captures manifest에 보존했다; design_reference는 원본07이며 manifest에 넣지 않았다. `ui_capture_evidence.py`로17개 모두 metadata_consistent를 직접 확인했고 `visual-recheck-capture-check.json`에 보존했다. 메타데이터 통과를 미감 통과 근거로 확대하지 않았다.

공통/프로젝트 AGENTS·projectsREADME·designer·ai-role-designer 및 UI 정책을 적용했다. 설치 후보 select로 frontend-design2c5958ec pilot와 Impeccablec4cd1924 reference-only를 확인했다. 원문의 위계·타이포·화면 비교, critique의 전체성/인지부하, Operate의 작업 명료성·일관성을 참고했다. 엔진/launcher/detector/위임·추가 확인 흐름을 실행하지 않았다. Product Design 도구는 현재 세션에 제공되지 않아 audit를 실행하지 않았다. 스킬 읽기를 시각 pass로 대신하지 않았다.

기존 IAB host unavailable 근거와 허용 Orca fallback을 재사용하고 설치버전 browser/orchestration guide를 따랐다. 기존 실제 앱 탭만 대상으로 page scoped light·viewport를 조작했으며 OS/전역/계정/다른profile/Playwright는 바꾸지 않았다. 합성 UI 입력, focus+Enter, 실제 wheel과 읽기 전용 DOM을 사용했고 hidden state/API/token/inert 강제 주입은 없었다. 실기기·OS키보드·safe area·font-scale1.5·live API 실패/stale/pending/double-submit 타이밍은 unverified다.

서버8091/PID63817 및 keep-open terminal `term_f42e7294-0381-46e2-a7db-b8aa6ca9e744`은 종료하지 않았으며 조율자 소유로 인계한다. 최종 탭은390×844/light 정상 작성이다. 별도 독립 기능 검토는 아직 실행하지 않았고 이번 시각 gate 통과를 받은 조율자가 이어서 결정한다. 과거 두 작업7회/수정1 및 이번 단일 수정 이력을 초기화하거나 추가 배정하지 않았다.

정리 과정에서 파일명 접두어 선택이 기존 `visual-recheck-reservation.json`까지 포함하여 Prettier가 공백 형식만 바꾼 일이 있었다. 원래 JSON 내용으로 재직렬화한 바이트의 SHA-256이 사전 기록 `d710f020fafdf19f10292e7502d781a79da519566dd3c00fffa7e98ef557b2bd`와 정확히 같은 것을 확인해 복원했다. 이후 형식 검사 대상을 명시적인 새 파일 목록으로 좁혔으며 예약·controller·Entry·guard의 최종 내용 변경은 없다.
