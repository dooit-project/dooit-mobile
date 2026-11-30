# 선택2 작성 시트 구현 자체 감사

2026-11-22 · 기준 commit `6bc7078497259673dd06d36248efc7f2b63ece38` + 이번 미커밋 변경

## 기준과 범위

[선택 원본02](../../design/repeat-plan-input-options-2026-11-21/02-creation-sheet.png) 및 [보정04](../../design/repeat-plan-input-options-2026-11-21/04-creation-sheet-refined.png)를 직접 열어 확인했다. 목표 맥락 위의 bottom creation sheet, 한 행동 입력, 매일/오늘 요약, 접힌 선택 설정을 구현했다. 기존 테마와 공통 Modal/DetailSheet/Button/ConfirmDialog를 사용하며 시트 안에 탭을 넣지 않는다. 생성 이미지의 gradient·큰 간격·수치를 복제하지 않는다. 오늘 실행 UI, D-Day 및 legacy 개인 시스템은 변경 범위 밖이다.

## 실제 환경과 증거

- localhost:8091 Expo mock Web, 합성 게스트/목표/계획을 UI로 생성했다. 운영 계정·토큰·숨겨진 앱 상태 주입은 없다.
- 기본 ChatGPT 브라우저 재연결 inventory에서 `Browsers: Error: The browser access host is unavailable`을 다시 확인했다. [기존 fallback 근거](../repeat-plan-input-baseline-2026-11-21/README.md)에 따라 Orca 내장브라우저의 기존 page `8392f001-046a-4ed0-b8d9-524663f3775a`를 사용했다. Playwright로 전환하지 않았다.
- 최종 캡처는 Orca narrow desktop Web viewport, scale1, 320/390/430×844 및390×480이다. 앞선 `--mobile` emulation에서는 CLI mouse click이 효과 없거나 캡처 배율이 틀어졌으며 focus+Enter는 작동했다. desktop viewport로 재설정해 포인터 수정 진입 성공을 확인했고, 최종 전체 시나리오는 키보드로 수행했다. 이를 native touch 검증으로 해석하지 않는다.
- PNG를 로컬에서 직접 열어 확인했다. 같은 이름의 JSON은 실제 DOM에서 측정한 좌표·문서 폭·초점이다. `npm run check:ui-layout -- docs/audits/repeat-plan-creation-sheet-2026-11-22/*.json` 모두 통과했다. 요일 버튼 폭44 미달을 발견해44로 수정하고 재측정했다.

| 증거                                                    | 실제 확인                                                                   |
| ------------------------------------------------------- | --------------------------------------------------------------------------- |
| `01-normal-390.png`, `normal-320.png`, `normal-430.png` | 기본 작성·목표 배경·한 입력·매일/오늘·접힌 설정·저장·X, 가로 넘침 없음      |
| `02-settings-390.png`                                   | 같은 시트에서 요일 편집,44px 버튼, 설정 변경 취소 후 원문 유지              |
| `03-empty-error-390.png`                                | 빈 문장 오류, 초점 할 일                                                    |
| `04-days-error-390.png`                                 | 요일0개 오류, 초점 반복 요약 행                                             |
| `05-discard-390.png`                                    | X/Escape 미저장 보호, 계속 작성 후 원문 유지                                |
| `06-existing-edit-390.png`, `07-optional-edit-390.png`  | 최소 실천 없는 계획 생성 후 수정, 별도 이름/행동/선택 최소 실천 저장·재조회 |
| `08-date-error-390.png`                                 | 잘못된 시작일 오류·해당 필드 초점, 수정 적용일 오류 초점도 실제 확인        |
| `09-long-action-390.png`                                | 120자를 넘는 원문 입력 유지, 텍스트 영역 내부 스크롤                        |
| `short-height-390.png`                                  | 짧은 Web 높이에서 저장 접근, 본문 스크롤                                    |

빈 원문으로 복원한 신규 draft는 Escape로 경고 없이 닫혔다. 최소 실천 없이 기본값으로 생성하는 흐름과 별도 이름 `아침 복습`/행동 `영단어 30개 외우기`/최소 `단어 3개 읽기`를 설정하고 접어서 저장·재조회하는 흐름을 확인했다. pending은 ref와 mutation 상태로 중복 제출·필드 입력·닫기를 막으며 실패 catch는 draft를 유지한다. 실제 네트워크 실패·동시 응답 경합은 UI로 재현하지 않았다.

## 데이터 규칙과 호환성

신규 name 미입력 시120자 이내 행동을 name에도 사용한다.120자를 넘으면 name은 고정 명칭 `반복할 일`이며 standardAction.text 전체(최대500자)를 보존한다. 별도 이름은 추가 설정에서 입력 가능하고 기존 name은 행동 수정으로 자동 변경하지 않는다. 원문을120자로 자르거나 최소 실천을 복사·생성하지 않는다.

미설정 minimumAction은 null이다. 기존 minimum·알림·분량·시간·nextAction은 초기값에서 보존하고 접었다는 이유로 지우지 않는다. 최소 실천 text를 명시적으로 비우면 null로 제거한다. PATCH는 전체 교체이므로 유지할 객체는 항상 재전송한다. nullable snapshot reader와 mock을 연결하고 스냅샷이 없는 MINIMUM은400/10001로 거부하며 상태를 바꾸지 않는다. 과거/결과 회차 보존은 기존 버전 규칙을 유지한다.

운영 nullable 계약 배포 여부는 확인하지 않았다. 구클라이언트의 `.minimumAction.text` 직접 접근과 구서버의 필수 minimum 검증 때문에 양방향 호환 배포 협의 및 DB NOT NULL 완화가 필요하다. 서버 배포/DB migration/운영 통과를 수행하거나 주장하지 않는다. 구서버 저장 실패 시 기존 오류 문구와 입력 유지 경로를 사용한다.

## 자동 검사와 한계

- `npm run validate`를 실행했다. 최초 Expo 홈 쓰기 EPERM 뒤 `EXPO_NO_TELEMETRY=1 EXPO_HOME=/tmp/dooit-expo`로 다시 실행했다. typecheck/lint/전체 format 통과 후 기존 대표 screenshot32일 경과로 docs freshness에서 종료됐다. 대표 manifest 날짜를 변경하지 않았다.
- 전체 Jest130 suites/705 tests 통과,1 suite/1 test skipped. 관련 계약 테스트26개 통과. `check:release-static` 및 문서 링크 검사와 `git diff --check` 통과.
- 물리 Android/iOS, OS 키보드·드래그 제스처·Android back·screen reader·글자1.5배·light 테마 실제 화면·운영 API는 미검증이다. 테마는 기존 토큰을 사용한다. Web 짧은 높이를 OS 키보드 통과로 확대하지 않는다.
- frontend 역할 및 ai-role-frontend, orca-cli, orchestration 지침을 적용했다. 역할 catalog 선택 결과 외부 후보는 미설치여서 실행/적용 완료로 표기하지 않는다. 독립 검토는 이 자체 감사와 별도로 필요하다.
