# 선택2 작성 시트 — 한 번의 수정 자체 검증

2026-11-22 / 원래 commit `6bc7078497259673dd06d36248efc7f2b63ece38` + 기존 구현과 이번 미커밋 수정. 이전 구현 snapshot은 `2e3b8f5c9b56cc1b58c1042b271eccb444303b67b526766788f6dcfe2ad3c59c`이며 새 snapshot 및 목록 밖 파일 해시는 지정된 private frontend-fix-report에 기록한다.

[독립 검토](../repeat-plan-sheet-independent-visual-2026-11-22/README.md)의 V1/V2/V3와 원래 F1..F6를 그대로 유지했다. [선택02](../../design/repeat-plan-input-options-2026-11-21/02-creation-sheet.png)와 [보정04](../../design/repeat-plan-input-options-2026-11-21/04-creation-sheet-refined.png)를 직접 대조했다. 새로운 시안·기능·agent·worktree·정책·운영/DB/배포 변경은 없다.

## 환경과 증거 사용

기본 browser host 장애와 승인된 Orca fallback을 재사용했다. CLI `/Applications/Orca.app/Contents/Resources/bin/orca`, 기존 page `8392f001-046a-4ed0-b8d9-524663f3775a`, localhost8091 mock, narrow desktop Web scale1이다. UI로 합성 목표/계획/Task를 만들었다. 토큰·API·숨겨진 상태 주입이나 root.inert 강제 해제는 하지 않았다. reload는 결함 재현 이후 테스트 준비에만 썼고, 매 navigation 뒤 viewport를 다시 고정/확인했다. 별도 browser/Playwright로 전환하지 않았다.

독립 검토의17/18은 실제1230 desktop이므로 좁은 비교 근거가 아니다.19가 정확한390이며 원본04와 비교했다. 이번 `06-normal-320/390/430`, `07-short-390`, `20-balanced-days-390`, `21-date-error-*`, `22-last-field-error-short`가 안정된 최종 좁은 비교 근거다. PNG를 로컬에서 직접 열었다. actions.jsonl은 실제 명령과 응답을 보존한다.

## 필수 발견별 원인·수정·재검증

### V1 / F4 — resolved

수정 전 dirty 작성 → Escape → 버리기에서 `rootInert:true`, `dialogs:0`, `focus BODY`를 직접 재현했다(`00-before-fix-inert.png`, actions.jsonl). 독립 검토의 기존 수정 재현도 읽었다. 각 모달이 같은 root의 이전 inert 값을 별도로 저장하면 부모가 false로 복원한 뒤 자식이 true로 복원할 수 있었다.

`modal-isolation.ts`의 공유 lease가 요소별 원래 값과 소유자 수를 유지한다. 마지막 소유자가 정리될 때만 원래 값으로 복원한다. DetailSheet·ConfirmDialog와 같은 배경을 다루는 선택 메뉴도 이 lease를 쓴다. 무조건 false로 푸는 처리는 없다. 초기 true는 보존하며 중복 release도 안전하다. 작성 시트의 정확한 호출 라벨을 복귀 대상으로 연결했다.

신규/기존 수정을 번갈아4회 반복하며 매번 계속 작성으로 원문이 유지됨을 확인한 뒤 버리기를 확정했다. 네 번 모두 `rootInert:false`, `dialogs:0`, 신규는 추가 버튼/기존은 원래 수정 행에 BUTTON 초점이 복귀했다. `04-verified-discard-0..3-*`와 actions.jsonl을 참조한다. 이후 새 작성 재열기와 일반 탭 탐색도 성공했다. Task 상세의 선택 메뉴 열기/Escape, Task 수정/계속 작성/저장하지 않기/상세 재열기도 실제 확인했다(`24..27`). Task 목록 복귀 직후 BODY였던 초점은 전환 완료 후 상세 호출 버튼으로 돌아왔고 root는 false였다. 일부 포인터 CLI 클릭은 효과가 없어 최종 흐름은 안정된 focus+Enter 경로로 확인했다. 물리 터치 검증으로 확대하지 않는다.

unit 회귀는 부모 먼저/자식 먼저 정리, 계속 작성/재열기 반복, 중복 release, 초기 true 및 별도 모달 소유권 보존을 검사한다. 기존 ConfirmDialog Android/iOS 닫기 테스트와 전체 Task 관련 테스트도 통과했다.

### V2 / F1 — resolved

수정 전 같은390 기본 상태를 `00-before-fix-create`에서 재현했다. 기존 CTA y486..530과 하단 빈 영역 문제를 확인했다. DetailSheet에 선택 footer를 추가하고 작성 저장 버튼을 스크롤 본문 밖에 둔다. 본문만 스크롤하고 footer는 safe area와 테마 토큰을 따른다. footer를 주지 않는 기존 Task 상세는 이전 구조를 유지한다.

320/390/430×844에서 CTA는 y784..828,390×480에서 y420..464다. 기본/선택 설정/오류에서 CTA에 접근하며 마지막 필드와 설명은 스크롤 영역 안에서 함께 보인다. 생성 이미지의 정확한 픽셀이나 gradient를 복제한 것은 아니다. 최종 캡처06/07/10/20/21/22와 DOM JSON에 실제 위치가 있다.

### V3 / F4 — resolved

원래 독립 검토15의 기존 수정 → 잘못된 시작일 → 완료 → 저장 경로와 aria 누락을 읽고 소스를 확인했다. 같은 기존 수정 경로를 새 구현에서 직접 반복했다. `GoalPlanValidationError`가 오류 필드를 명시하고, PlanField는 기존 TextField의 invalid/설명 API를 사용한다. 설명은 해당 입력 바로 아래에 고유 ID로 둔다. Web 입력의 실제 `aria-invalid=true`와 `aria-describedby`가 그 설명을 가리키며 native 접근성 hint도 제공한다. 오류 필드와 설명 묶음을 스크롤하고 입력에 초점을 둔다. 같은 오류를 반복 제출해도 매 실패마다 다시 초점/스크롤한다.

빈 문장08, 기존 수정 날짜21의390/320/430×844 및390×480, 마지막 수정 적용일22를 확인했다. 최종21 및 요일0개29 JSON에서 오류 입력 초점·invalid·연결된 ID/설명 문구·설명의 하단이 CTA 위에 있음을 실제 DOM으로 단언했다. 짧은 높이에서 반복 오류 제출 시 처음에는 재초점이 생략되는 문제가 있어 validation attempt를 갱신하도록 보정한 뒤 같은 조건에서 통과했다. 원문과 선택 설정은 유지하고 설정 복귀/취소도 확인했다. 실제 screen reader 음성은 미검증이다.

비필수 P3도44px 최소를 유지한4+3 요일 배치로 보정했다(`20-balanced-days-390`).

## 시도 자료와 최종 근거 구분

- `00-*`는 수정 전 결함 자료다. `02-after-discard-0-create`는 확인창 준비 시점의 자동 초점 때문에 의도한 버리기 대신 계속 작성이 실행된 중간 시도다. 최종 버리기 판정에는 쓰지 않는다.
- `04-verified-discard-2-create`, `05-verified-reopened`, `09-attempt-render-scale`, `26-task-after-discard`는 DOM viewport390이어도 이미지가 절반 배율로 렌더링된 Orca 캡처 이상이다. 좁은 시각 비교에서는 제외한다. `20-balanced-days-390`와 최종 재열기 캡처를 기준으로 본다.
- `12-attempt-before-repeat-focus-fix`는 같은 오류 재제출 초점이 생략돼 설명이 CTA와 겹친 중간 실패다. 이를 보존하고 수정 후21의 최종 단언과 비교한다. `12-date-error-320x844/430x844`는 그 이전 반복 시도이므로 최종21을 우선한다.
- 모든 명령/실패/재시도는 actions.jsonl에 남겼다. IME 보호 거부는 미전송이며 입력 재시도 전에 상태를 확인했다.

## 자동 검사와 제한

- 전체 Jest131 suites /714 tests 통과,1 suite/1 test skipped. 새 ownership4개와 필드 식별5개 회귀를 포함한다.
- typecheck/lint 및 변경 코드 Prettier, 문서 링크와 release static, git diff whitespace 통과. 최종 DOM 기하 검사와21의 추가 aria/가림 단언 통과.
- 필수 `npm run validate`를 시도했다. type/lint 통과 후 이번 수정 전에 생성된 **독립 시각 감사 문서6개**의 기존 포맷 실패에서 중단된다. 과거 증거를 덮어쓰지 않는 요청에 따라 그 파일들은 수정하지 않았다. 별도 `docs:check`는 링크 통과 후 기존 대표 screenshot32일 만료로 실패한다. 두 실패를 새 코드 실패와 구분하며 manifest 날짜를 변경하지 않았다. 로그를 함께 보존했다.
- native Android/iOS, OS 키보드, 물리 back/drag/touch, font1.5, screen reader 음성, light 실제 화면, real API/네트워크 실패·동시 경쟁, 운영 nullable 배포/DB migration은 미검증이다. 기존 nullable/과거 회차/명칭/선택 보존 계약은 변경하지 않았다. Web 작은 높이는 OS 키보드 증거가 아니다.

공통/프로젝트 지침, frontend-developer/ai-role-frontend 및 orca-cli/orchestration을 재사용·적용했다. 외부 catalog 후보는 앞선 확인대로 미설치이며 새 설치·도구·agent 실행은 없다. 이것은 같은 구현자의 수정/자체검사이며 독립 재검토 완료가 아니다.

> > ai-workflow : frontend-developer · 필수3건 수정·자체 실제 Web 재검증, 독립 재검토 대기
