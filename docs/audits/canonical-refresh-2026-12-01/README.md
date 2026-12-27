# 대표 화면 실제 재촬영 · 2026-12-01

제품 코드를 수정하지 않고 현재 mock 앱의 대표 화면 14개를 갱신했다. 기준 HEAD는 `e42ba5d0b38a94e8faa4ae364d392f479cf69b91`이며 기존 미커밋 오류 복구 코드와 신규 recovery test를 포함한다. 기존 audit와 고정 design07 원본은 보존했다.

## 환경과 근거

Expo Web / mock / Orca embedded browser fallback / light / Asia/Seoul / 390×844 CSS px / DPR1, 원본 PNG390×844다. 기본 IAB inventory의 browsers는 비어 있고 `The browser access host is unavailable`가 관측되어 현재 복구 경로를 사용할 수 없었다. 기존 host unavailable 근거와 일치하여 허용된 actual 탭 `8392f001-046a-4ed0-b8d9-524663f3775a`를 URL/DOM으로 확인하고 재사용했다. 별도 Chrome profile·Playwright·OS 설정·소스 fixture·API/hidden state 주입은 사용하지 않았다.

`states.json`은 촬영 직전 URL/논리 viewport/DPR/시간대/실제 화면 텍스트다. `*-receipt.json`은 official screenshot 명령 argv, exit0, 원문 stdout JSON string, 빈 stderr다. `capture-manifest.json`은 원본 native PNG 경로·복사본 SHA256·expected receipt/page ID를 연결한다. PNG는 native 파일의 byte copy이며 크롭·합성·생성·날짜만 변경한 이미지가 없다. 원본 receipt의 expiresAt은 보관 유효성 판정이 아니다. `capture-check.json`은 메타 일치만 검사하며 미감 인증이 아니다.

## 실제 경로와 상태

| PNG            | 경로            | 촬영 상태                               |
| -------------- | --------------- | --------------------------------------- |
| today          | /               | 오늘 빈 목록                            |
| quick-capture  | /               | UI 합성 제목 입력 중                    |
| calendar       | /calendar       | 2026년12월1일 선택·빈 일정·첫 사용 안내 |
| profile        | /profile        | 게스트 사용 중                          |
| settings       | /settings       | mock 개발자 진단·첫 viewport            |
| search         | /search         | 검색 입력 전                            |
| completed      | /completed      | 11월30일–12월6일, 완료0                 |
| dday           | /dday           | 현재 목표 빈 상태                       |
| task-detail    | /tasks/100      | 실제 UI 생성 항목 상세 패널             |
| organize       | /today/review   | 다시 판단할 항목 없음                   |
| task-new       | /tasks/new      | 제목 입력 전, 저장 비활성               |
| login          | /login          | 입력·제출 전                            |
| register       | /register       | 입력·제출 전                            |
| password-reset | /password-reset | 입력·메일 발송 전                       |

모든 14개 native 이미지를 view_image로 직접 열어 화면 대상·상태·텍스트·가림·깨짐·viewport를 확인했다. 빈 페이지나 존재하지 않는 상세 오류를 채택하지 않았다. 첫 viewport 밖 내용은 확인 범위에 포함하지 않는다. 달력 하단 일정 추가 버튼은 하단 탭 위 첫 viewport 경계에서 일부만 보이며 스크롤 가능한 현재 상태 그대로 보존했다. 상세 패널의 주황 외곽은 실제 키보드 초점 표시다.

## 관측과 제한

Orca mobile click 두 번에서 추가 메뉴가 열리지 않았고 focus + Enter로 실제 UI를 조작했다. 원인은 확정하지 않았으며 제품 버그로 단정하거나 소스를 고치지 않았다. 빠른 기록 ‘대표 화면 확인용 할 일’은 끝의 ‘일’을 날짜로 해석하여 ‘대표 화면 확인용 할’, 실행일12월6일로 저장했다. 이 실제 결과를 상세에서 확인했으며 새 제품 검토 후보로 전달한다.

Product Design 도구는 제공되지 않아 실행하지 않았다. 관련 정책과 설치/도입 가이드를 읽고 이번 작업을 문서용 캡처 갱신으로 제한했다. native·확대 글자·스크린리더·로그인 성공·실 API·전체 사용자 흐름·새 UI 디자인 품질은 미확인이다. 새 서버 소유권·정확한 stop 명령은 `server.json`, 실제 console 관측은 `console.json`을 따른다. 최종 페이지에서 조회한 console 범위만 보고하며 전체 과거 내역 무오류를 보장하지 않는다.

## 검사와 보존

`validation-summary.json`과 로그에 새 전체 validate, docs/link/freshness, format, tests의 실제 결과를 구분했다. `source-start.json`/`source-end.json`은 이전 Entry13개와 신규 recovery test의 SHA256이며 `source-check.json`이 QA 중 무변경을 검사한다. `png-before.json`과 `png-after.json`은 교체 전후 해시다. 기존 개발5회/수정1회 완료 기록·정책·Entry·guard와 기존 감사는 변경하지 않았다.

## 최종 실행 결과

- 새 `EXPO_NO_TELEMETRY=1 EXPO_OFFLINE=1 npm run validate`: exit1. typecheck/lint 통과 후 기존 `docs/audits/repeat-plan-error-recovery-2026-12-01/latest-dom.json`의 Prettier 문제에서 중단했다. 과거 감사 수정 금지에 따라 그대로 보존했다. 새 문서/manifest 명시 목록의 format 검사는 통과했다.
- 별도 docs:check, link, freshness, release static, npm test: exit0. validate 내 docs/release/test 단계는 앞선 format 실패로 실행되지 않았으므로 별도 실행과 구분한다. 테스트 수치와 skip은 tests.log의 실제 결과를 따른다.
- console 조회100개 한도 결과 truncated=false, error0. shadow style/props.pointerEvents deprecation warning이 관측됐다. 전체 실행/실 API 무오류 보장이 아니다.
- 소스14개 SHA256 시작/종료 일치. 새 source 변경0, 기존 미커밋 복구 변경 보존. 고정 시안/기존 감사/정책/Entry/guard 수정0.

실제 별도 Jest 결과: 134 suites 통과 / 1 suite skip, 733 tests 통과 / 1 test skip (734 total). 이전729 + 신규 recovery4가 포함된 결과다.
