# 선택2 작성 시트 — 수정 후 독립 시각 재검토

2026-11-22 / **pass (명시한 mock Web 범위)**. 원래 구현자와 다른 native 세션에서 재검토했다. 이전 `visual-stage-result.json`의 changes_requested와 원본 증거는 보존한다. V1/V2/V3 필수 결함은 해소됐으며 새 필수 P0/P1/P2는 발견하지 않았다. 비필수 P3와 미확인은 아래에 구분했다.

검토 snapshot: `41f39f8b942d63461dc430c2b1d6e0fda4367a219b909c426b79138272977acd`. 공통 `development_workflow.snapshot(root=/Users/hyunseung/IdeaProjects/dooit, files=frontend-entry-input.json.files)`를 직접 호출해 fix 결과와 정확히 일치함을 확인했다. 이 목록 밖 공유 컴포넌트도 읽고 fix-report의 해시와 대조했다: modal-isolation `dd28bbc8db2bad80a8ed1eac9a6da00632aee7cab822f9d826dac4ecfa0be1cb`, DetailSheet `b494b05725f1265256f5d7d4f6ca860b520a17c37f38ef70100444dbef58b120`, ConfirmDialog `5eb7bebaab9340a8a8e6905313eae833842569d814d5c3ed30b6d9a1e1c94799`, action menu `c9e88073a6617b081cba73c8b9178fc8dd17c550735d36bb3fa78f0d160e40e3`.

## 정확한 기준과 환경

이번 단위는 선택2의 기존 결함 재검토다. 선택 원본02와 탭 생성 오류를 제거한 보정04를 직접 열어 같은 입력의 현재 캡처01~04와 함께 비교했다. 목표 `토익 900점 받기`, 행동 `영단어 30개 외우기`, 매일/오늘, 접힌 옵션을 맞췄다. 원본은852×1846 생성 이미지, 실제는390×844 논리 viewport이며 테마 차이를 구분했다. 한 문장·목표 맥락·선택 최소 실천·탭 없는 시트가 유지된다. 원본 생성 픽셀/gradient/큰 글자를 새 요구로 추가하지 않았다.

localhost8091 mock, Orca pinned page `8392f001-046a-4ed0-b8d9-524663f3775a`, narrow desktop Web scale1. 이전 기본 browser host unavailable과 승인된 Orca fallback을 재사용했다. UI로 합성 데이터만 입력했고 숨은 상태/API/token/inert 강제 해제는 없다. 이번에는 reload를 하지 않았으며 각 폭 전환/Task 진입 후 실제 `innerWidth/innerHeight`를 다시 읽었다. 주 흐름은 focus+Enter로 조작했다. CLI 응답이 전환 중 시트를 잠시 보여준 경우 별도 단계에서 안정된 결과를 확인했다. 명령 성공을 화면 성공으로 간주하지 않았다.

## 단계별 관찰과 재판정

1. **기본 작성 — 정상 / V2 해소.** 01~04에서320/390/430×844 및390×480을 직접 캡처·열었다. CTA는844 높이에서 y784~828,480 높이에서 y420~464이며44px 높이를 유지한다. 이전 CTA 아래314px 공백은 없어졌다. 본문은 footer 위에서 스크롤하고 footer와 잘린 본문이 겹쳐 눌리는 구조는 없다. 짧은 화면에서 설정 라벨 일부가 스크롤 경계에 걸리지만 스크롤로 접근 가능하다. 긴 문장도320/430에서 textarea 내부 줄바꿈/스크롤로 보존되고 저장은 계속 보인다(24/25). 본문과 CTA 사이 남는 공간은 하단 저장을 고정한 선택 구조의 허용차이며 새로운 필수 결함으로 만들지 않는다.

   ![기본 작성390](./01-normal-390.png)

2. **새 작성 취소·계속·버리기 — 정상 / V1 해소.** dirty create에서 Escape→계속 작성→Escape→버리기, 재열기 후 닫기→계속 작성→닫기→버리기를 수행했다. 최종05/08 상태는 dialogs0/rootInert=false, focus는 정확한 `반복 계획 추가` BUTTON이었다.06은 전환 직후 아직 시트가 있는 중간 측정이며 최종 성공 근거로 사용하지 않는다. 안정된 화면에서 재시도·검증한08을 사용한다.05 캡처에서 호출 버튼 초점을 직접 확인했다.

3. **기존 수정 취소·설정 보존 — 정상 / V1 해소.** 원문을 바꾸고 Escape→계속 작성에서 본문 보존09를 확인했다. 닫기/버리기 및 오류·옵션 검토 후 Escape/버리기를 두 차례 마쳤다.10/32 상태는 dialogs0/rootInert=false, 정확한 `영단어 30개 외우기, 매일, 수정` BUTTON 초점이었다. 목록 메뉴를 실제 열고 닫았고 오늘/계획으로 이동했다. 시트 재열기도 성공했다. root를 직접 조작하지 않았다.

   ![기존 수정 취소 후 초점](./10-edit-discard.png)

4. **공유 Task 상세·action menu·ConfirmDialog 회귀 — 정상.** 오늘의 합성 Task 상세→더보기 메뉴→Escape→일정 편집→시작 시간10:30→Escape→계속 작성으로 시간 보존→Escape→저장하지 않기를 수행했다.15는 dialogs0/rootInert=false이며 정확한 Task 상세 호출 버튼 초점이다.16 재열기 성공을 확인하고 정상 종료했다.13/14/15/16을 직접 열었다.11 메뉴 캡처는 배율 이상(페이지가 절반 크기와 흰 여백으로 찍힘)이 있어 시각 근거에서 제외하고, viewport를 재확인한33으로 대체했다. 두 파일 모두 보존한다.

   ![공유 Task 메뉴](./13-task-menu.png)

5. **기존 수정의 날짜 오류 — 정상 / V3 해소.** 시작일2026-02-30→완료→변경 저장으로 원래 경로를 재현했다.17/19/20/21에서320/390/430×844와390×480을 직접 측정했다. 매번 시작일 focus, aria-invalid=true, 실제 존재하는 aria-describedby와 인접 설명이 연결됐다.844 높이 설명 bottom534 < CTA top784,480 높이 설명 bottom406.8 < CTA top420이다. 같은 오류를 반복 저장해도 초점/설명이 유지됐다(18). 화면을 직접 열어 설명이 입력 옆에 보임을 확인했다.

   ![짧은 화면 날짜 오류](./21-date-error-short.png)

6. **마지막 선택 필드·빈 문장·요일 오류 — 정상, P3 한 건.** 최소 실천·다음 행동·긴 본문을 입력하고 선택 시간0분을 저장했다.390×480에서 해당 입력 focus와 연결 설명 bottom325.8 < CTA top420을 확인했다(22/23). 같은 오류 반복도 보존됐다. 빈 문장은 해당 입력/설명으로 이동26, 요일0개는 반복 요약과 인접 설명으로 이동30. 요일은320/390/430에서4+3, 모두44px 높이/최소44px 폭이다(27~29). 설정 편집 취소 후 원문/최소/다음 행동을 보존했다(31).

   **비필수 P3:** 요일0개 오류 후 `설정 변경 취소`로 매일을 복원해도 이전 오류 문구와 invalid 상태는 다음 필드 변경/검증 때까지 남는다(31, form의 취소 setValues가 error를 지우지 않음). 복원 자체와 저장 payload는 정상이며 다음 save는 새 값을 다시 검증한다. 잘못된 안내가 일시적으로 남는 개선점으로 기록하되 저장 차단이나 데이터 손실로 과장하지 않는다. 이번 필수 V3의 설명 가림/연결 누락은 재발하지 않았다.

   ![마지막 선택 필드 오류](./22-last-option-error-short.png)

7. **최소 실천 없는 저장 — 정상.** 새 작성에서 `독립 재검토 저장 확인` 한 문장만 입력하고 저장했다. 닫힌 목록에 새 항목이 하나 표시됐다(actions.jsonl). 최소값 요구/자동 생성 없이 기본 경로가 완료됐다. 동시 클릭·네트워크 race를 주입한 검사는 아니며 중복 잠금은 submitting 소스와 회귀 근거로만 확인했다.

## AC별 최종 근거

| AC  | 판정 | 이번 실제 확인 / 재사용한 근거                                                                                                                                                          |
| --- | ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | pass | 선택 시트·한 입력·매일/오늘·접힌 옵션·시트 내 탭 없음 직접 확인, V2 해소                                                                                                                |
| F2  | pass | nullable 타입·builder·mock snapshot/MINIMUM 거부와 retain/clear 단언 대조, 관련 mock 테스트 직접 재실행. 서버707+7 독립 결과는 이전 근거 재사용이며 live API는 미검증                   |
| F3  | pass | 본문/선택값·오류 복귀 직접 확인. 기존 별도 이름/시간·원문 보존 단언35개 중 관련 검사 재실행. goal snapshot/version/status 저장 차단 소스 유지 확인. 동시 서버 변경 race는 실행하지 않음 |
| F4  | pass | 위7단계와 실제 폭·footer·초점·ARIA·오류·취소·공유 모달 회귀. 아래 측정0행과 native 한계를 pass로 바꾸지 않음                                                                            |
| F5  | pass | 필수 validate 직접 재시도, 코드/형식/링크 통과 뒤 기존 canonical32일 만료. 관련4 suites35 tests 직접 통과, 전체714는 구현자 로그 재사용                                                 |
| F6  | pass | 제품·공통·정책·기존 결과/캡처 읽기전용. 새 감사/private 보고만 추가. worker/소스/테스트/커밋/푸시/배포/실DB 변경 없음                                                                   |

## 검증 실행·불완전 측정·한계

- `validate.log`와 `validate-final.log`의 중간 실패는 **이번 검토자가 생성한 새 JSON 형식 오류**였다. baseline으로 돌리지 않았다. 해당 파일만 기존 prettier로 정리하고 재실행한 `validate-formatted.log`는 typecheck/lint/전체 formatting/doc-links 통과 후 canonical screenshot32days freshness에서 종료된다. 원본 촬영 날짜는 변경하지 않았다. 필수 validate 전체가 통과했다고 표현하지 않는다.
- `related-tests.log`: 직접 실행4 suites/35 tests 통과(모달 소유권, form 값·필드 식별, nullable mock plan/occurrence). 전체131 suites714 tests는 fix의 jest.log와 단언을 대조한 재사용 증거다. 전체 Jest를 이번에 다시 실행한 것은 아니다.
- 새 DOM layout15개 중14개는 각2행 기하 검사 통과. **22-last-option-error-short-layout.json은 마지막 옵션으로 스크롤되어 표식 행0개라 검사 실패/불완전**이다. 전체 명령을 전부 통과로 쓰지 않는다. 이 상태는 별도22-error.json의 실제 field/description/footer 좌표와 캡처로 직접 검토했고, 표식 없는 최종 옵션의 행 정렬 자동 검증은 미확인이다. 검사기나 제품 표식을 바꾸지 않았다. layout.log는 원래 실패 출력을 보존한다.
- 모든 새 PNG를 직접 열었다.01~04/17/19~22/24~30은 실제 같은 논리 크기 상태로 비교했다.11의 캡처 이상,06/07의 전환 직후 측정은 최종 정상 상태 근거에서 제외하고33/08로 확인했다. 본 검토의 사실은 actions.jsonl 및 개별 state/error/layout JSON에 보존한다.
- native iOS/Android, OS 키보드·물리 back/drag/touch, 글자1.5배, screen reader 음성, light 실제 화면, 실서버/운영 DB·배포·race는 미확인이다. narrow Web을 native나 실제 사용자 조사로 확대하지 않는다. 앱 내 테마 선택이 없는 이전 관찰과 OS color scheme 소스를 재사용했고 OS 설정은 바꾸지 않았다.
- 기존 공통/프로젝트 AGENTS·projects README·designer/ai-role-designer·시각정책과 설치 버전 orca-cli/orchestration 지침을 재사용했다. Product Design index/audit 및 critical overrides를 이번에 읽어 캡처와 단계별 기록 기준을 적용했다. user-context preflight는 저장 맥락 없음. 새 설계·공유·외부 스킬 설치는 하지 않았다. 이전 SELECTED_REVIEW의 Apple/Todoist/W3C 검토는 재사용 자료이며 최신 외부 검색이나 해당 서비스 조작으로 표현하지 않는다.

> > ai-workflow : designer · 수정 후 독립 실제 Web 재검토, V1/V2/V3 해소·관련35 통과, P3·실기기·0행 자동측정 한계 명시
