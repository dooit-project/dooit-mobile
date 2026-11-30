# 모바일 독립 기능 검증

2026-11-22. 판정: **pass**, 원래 F1..F6와 명시된 mock Web 범위. 필수 추가 수정은 발견하지 않았다. 구현자·시각 검토자와 다른 verifier 세션이며 제품 변경은 없다.

## 기준과 검토 범위

원래 frontend-entry-input.json 전체 AC, frontend-report/stage-result, frontend-fix-report/stage-result, visual-report의 V1/V2/V3, visual-recheck-report/stage-result와 backend-review-report를 대조했다. 공통 AGENTS/projects README/roles/verifier 및 ai-role-verifier, 프로젝트 AGENTS와 세 UI 정책, 설치 버전 orca-cli/orchestration/browser 가이드를 적용했다. 부모 dooit/AGENTS.md는 없으므로 제공된 연결 지침을 적용했다. verifier catalog의 후보는 모두 미설치이며 외부 스킬을 실행했다고 주장하지 않는다.

`development_workflow.snapshot(root=/Users/hyunseung/IdeaProjects/dooit, files=frontend-entry-input.json.files)` 직접 실측: `41f39f8b942d63461dc430c2b1d6e0fda4367a219b909c426b79138272977acd`, 예상과 일치. 이는 **9파일 목록만** 보증한다. 전체 git diff와 untracked inventory 225파일은 [해시 목록](./reviewed-diff-hashes.json)에 별도 기록했다. 관련 source 15파일(신규 modal helper/test 포함), 변경 문서와 감사 기록을 보완 검토했으며 기존 시안·캡처를 모두 새로 시각 검증했다는 뜻은 아니다. ROADMAP 및 today-goal-execution 등 사전 존재 자료는 보존했다.

목록 밖 source SHA256:

| 파일                    | SHA256                                                           |
| ----------------------- | ---------------------------------------------------------------- |
| modal-isolation.ts      | dd28bbc8db2bad80a8ed1eac9a6da00632aee7cab822f9d826dac4ecfa0be1cb |
| modal-isolation.test.ts | e70a3f82ca34cb3b2317a85fd3fb57a47806ac685953be0efeb760c25f1d263b |
| detail-sheet.tsx        | b494b05725f1265256f5d7d4f6ca860b520a17c37f38ef70100444dbef58b120 |
| confirm-dialog.tsx      | 5eb7bebaab9340a8a8e6905313eae833842569d814d5c3ed30b6d9a1e1c94799 |
| use-action-menu.tsx     | c9e88073a6617b081cba73c8b9178fc8dd17c550735d36bb3fa78f0d160e40e3 |
| mock-api-client.ts      | c5048785c999c4fd5af719f65fa5c3513abafb8046c13358dad6266da26f43ee |

## AC별 판단

| AC  | 판정 및 근거                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | pass. 실제 한 행동 입력, 목표 맥락, 매일/오늘, 접힌 선택 설정과 탭 없는 시트를 확인했다. footer 구현과 이전 독립 V2 해소 근거를 대조했다.                                                                                                                                                                                                                                                                                                                                                                                                 |
| F2  | pass. nullable 타입의 모든 검색 결과와 API 전달·mock plan/occurrence/journey/Task reader를 검토했다. minimum 자동복사/AI 호출이 없고 Task 표시는 standard fallback만 사용한다. full replacement는 기존 객체 재전송으로 유지, 명시 null/omitted로 제거한다. recorded snapshot 보존과 MINIMUM 거부 전후 occurrence/Task 동일성을 실제 테스트가 단언한다. 서버 OPTIONAL_MINIMUM_ACTION 계약 및 독립707+7 결과와 일치한다.                                                                                                                    |
| F3  | pass. 기존 별도 name은 action 변경과 독립이며 시간대/알림 초 단위/분량/시간/다음 행동을 builder가 재전송한다. 실제 별도 이름·최소 실천·25분을 UI로 저장/재열기해 확인했다. 120/121 이름과 120/121/499/500/501 행동 경계, blank/invalid minutes를 별도 실제 모듈 검사했다. 표준 500자는 보존되고 501은 거부된다. trim은 경계 공백 정규화이며 본문을 slice하지 않는다. goal 전체 snapshot/version/status/unavailable 비교와 blocked save, submitting ref 잠금, catch의 값 유지/재시도 경로를 읽었다. race/network 오류를 주입하지는 않았다. |
| F4  | pass. 실제 최소 실천 없는 생성 저장, 기존 수정 저장·재열기, dirty Escape→계속 작성→버리기, 신규 dirty discard, Task 상세→메뉴→Escape→일정 시간 변경→Escape→저장하지 않기→상세 닫기를 수행했다. 안정된 최종 상태는 dialogs0/rootInert=false이며 Task와 신규 호출 버튼의 정확한 초점 복귀를 확인했다. 이전 독립 320/390/430 및 짧은 화면·오류 ARIA 근거를 재사용하며 이번 기능 UI는390×844/scale1이다.                                                                                                                                      |
| F5  | pass. 관련4 suites35 tests 직접 통과. 필수 validate 직접 시도 및 재시도 결과는 아래 분리했다.                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| F6  | pass. 새 감사와 private 검증 결과만 추가했다. 제품/backend/기존 증거·정책·Entry·controller 변경, 새 worker/worktree, 모델 변경, commit/push/배포/DB 작업이 없다.                                                                                                                                                                                                                                                                                                                                                                          |

공유 isolation은 WeakMap 원래 inert 및 소유자 수를 보존하고 중복 lease/release를 막는다. 네 회귀는 cleanup 양순서, 반복 acquire/release·중복 release, 초기 inert=true 및 별개 scope를 확인한다. StrictMode의 setup→cleanup→setup에서도 lease는 다시 획득되며 listener/frame cleanup이 있다. 다만 이 네 테스트는 React StrictMode mount 자체를 실행하지 않으므로 실제 StrictMode UI 통과라고 확대하지 않는다. DetailSheet의 focus target은 연결/가시/비inert 조건과 최대30frame 재시도, ConfirmDialog는 남은 부모 lease를 존중한다. 실제 Task/ConfirmDialog 경로로 공유 변경의 회귀도 확인했다.

## 직접 실행과 재사용

- [related-tests.log](./related-tests.log): 직접 4 suites /35 tests pass. 숫자만 보지 않고 full replacement 유지/제거, absent MINIMUM 무변경 거부, 과거 snapshot, field 오류 식별 및 modal 소유권의 핵심 단언을 읽었다. stale/pending UI integration 자동 테스트는 없으므로 해당 부분은 소스 및 일반 UI 관찰 근거다.
- [boundary.log](./boundary.log): scratch의 TypeScript transpile로 실제 builder/types/date 모듈을 읽은 독립15개 경계 검사 pass. 제품 테스트는 수정하지 않았다. 재현 스크립트는 private/frontend-review-boundary.cjs에 보관한다.
- [validate.log](./validate.log): 최초 실행은 Expo telemetry의 ~/.expo 생성 EPERM으로 lint 단계 환경 오류. [validate-retry.log](./validate-retry.log)는 EXPO_NO_TELEMETRY=1로 같은 필수 validate 재시도: typecheck/lint/전체 formatting/문서 링크 pass 뒤 기존 canonical screenshot32일 만료로 종료. 전체 validate pass가 아니다. 이번 새 파일도 별도 기존 prettier로 정리했으며 원본 날짜를 바꾸지 않았다.
- 전체714 Jest는 구현자 로그 재사용, 서버707+7은 backend 독립 보고 재사용이다. 이번 전체 suite/서버 재실행은 없다. 이전 시각 재검토의35 tests와14 기하 검사는 이번 직접 실행과 별개다. 마지막 옵션 short layout의0행 검사 실패/불완전을 자동통과로 바꾸지 않았다. 별도 field/error/footer 좌표와 캡처 검토만 있었다는 한계를 유지한다.

## 실제 UI와 P3

localhost8091 mock 및 기존 Orca page8392f001-046a-4ed0-b8d9-524663f3775a를 재사용했다. 기본 ChatGPT host unavailable 및 승인된 fallback 근거를 재사용했으며 다른 profile/Playwright는 사용하지 않았다. 탐색 후 viewport reset을 다시 적용하고 실제 innerWidth/innerHeight/devicePixelRatio를 읽었다. UI 합성 입력만 사용했다. 읽기 전용 DOM 관측 외 hidden API/state/token 주입이나 root.inert 해제는 없다. 조작은 focus+Enter이며 이번 pointer 실패를 새로 재현했다고 주장하지 않는다. HMR 새로고침은 수행하지 않았고 route/모달 전환이 끝난 후 안정 상태를 확인했다.

로그 [ui-actions.jsonl](./ui-actions.jsonl)에 실제 명령 결과를 보존했다. 초반 생성/기존 값 설정 명령은 이 세션 tool transcript에 있고 이후 재열기부터 파일 로그에 있다. 한 stale ref 실패와 빠른 연속 조작 후 focus가 이전 호출 위치로 돌아간 중간 시도도 보존한다. 초기 p3-flow의 취소 미복원은 초점 복구 중 다음 명령을 보낸 관찰이므로 최종 결함 근거에서 제외했다. 단계 사이 안정 시간을 둔 p3-stable-flow 및 후속 로그로 재확인했다.

**비필수 P3 재확인:** 매일에서 요일7개 해제→저장 오류→초점 전환 완료 후 설정 변경 취소. 매일은 정상 복원되지만 오류/aria-invalid가 남는다. 다음 변경 저장은 성공하고 목록에 매일 항목이 유지된다. 저장 차단·데이터 손실은 관찰하지 않았으므로 기존 P3 판정을 유지한다. 아래 실제 캡처를 직접 열어 확인했다.

![매일 복원 후 남은 오류](./p3-restored-daily.png)

native iOS/Android, touch/drag/물리 back, OS키보드, font1.5, screenreader 음성, light, live API/운영/MySQL/구클라이언트 전체 호환 및 실제 동시 race/network 오류는 미확인이다. 기능 단계 stage-result의 artifact:null/visual_evidence:[]를 유지하며 이전 시각 관측을 새로 생성한 관측으로 기록하지 않는다. 필수 추가 수정은 없고 P3 및 screenshot 갱신은 남는다.

> > ai-workflow : verifier · 독립 기능 검토/관련35·경계15 통과, snapshot 일치, P3·기존 만료·실기기 한계 유지
