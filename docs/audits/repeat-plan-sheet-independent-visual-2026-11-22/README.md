# 선택2 작성 시트 독립 시각 검토

2026-11-22 / 판정 **changes_requested**. 구현자와 다른 native 세션에서 실제 mock Web을 조작했다. 제품 코드는 수정하지 않았다. snapshot은 공통 development_workflow.snapshot(project root, frontend-entry-input.json.files) 실측 결과 `2e3b8f5c9b56cc1b58c1042b271eccb444303b67b526766788f6dcfe2ad3c59c`로 구현 결과와 일치한다.

이번 단위: 선택2 작성 시트의 실제 구현 검토. 원본: `02-creation-sheet.png`, 탭 생성 오류를 제거한 `04-creation-sheet-refined.png`, SELECTED_REVIEW.md를 직접 열었다. 유지: 한 문장, 목표 맥락, 매일/오늘 기본값, 선택 설정, 기존 토큰. 범위 밖: 새 시안/기능/코드/정책/배포. 완료 조건: 같은 입력의 실제 캡처 대조 및 AC별 사실과 한계 보고.

## 환경과 증거 범위

기본 브라우저 inventory를 직접 재시도했고 `Browsers: Error: The browser access host is unavailable`이었다. 알림 후 기록된 Orca fallback을 사용했다. CLI는 `/Applications/Orca.app/Contents/Resources/bin/orca`, pinned page는 `8392f001-046a-4ed0-b8d9-524663f3775a`, localhost8091 mock Web이다. 로컬 Playwright/다른 프로필/앱 상태·API·토큰 주입은 사용하지 않았다. UI로만 합성 목표와 계획을 만들었다. 앱 설정 화면에 테마 선택은 없으며 소스는 OS color scheme을 따른다. OS 설정을 바꾸지 않아 light 실제 화면은 미확인이다.

01~16은 narrow desktop Web, scale1의 실제 캡처다. 320/390/430×844, 390×480을 측정했다. **17과18은 reload가 viewport를 초기화한 뒤의 1230×848 desktop 캡처**이며 파일명17의390은 잘못된 이름이다. 좁은 화면 비교에는 사용하지 않는다. 19는 다시 viewport를390×844로 고정하고 원본과 같은 목표 `토익 900점 받기`/문장 `영단어 30개 외우기`/기본값으로 맞춘 최종 실제 캡처다. 11은 열림 animation 도중 캡처이므로 안정된 기존 수정은12/13을 기준으로 본다. 원본을 손대거나 불리한 캡처를 숨기지 않았다. 모든 PNG를 직접 열었다.

![현재 구현 390](./19-matched-actual-390.png)

원본은852×1846 생성 이미지이며390×845 논리 크기로 정규화해 비교했다. 어두운 토큰/목표 탐색 헤더 차이는 기존 제품 조건으로 허용한다. 한 입력·접힌 옵션·배경 맥락·탭 없는 시트는 선택 방향과 일치한다. 제목/행 글자 크기는 기존 토큰이며 생성 이미지의 임의 gradient나 모든 픽셀 수치를 요구하지 않는다. 아래 V2는 구체적 행동 배치 차이로 구분했다.

## 필수 발견

### V1 — P1 / F4: 버리기 후 앱 전체가 inert로 남음

- 재현: 작성 시트 → 한 문장 변경 → Escape → 미저장 확인의 버리기를 키보드로 실행. 기존 수정에서1회, reload 후 새 작성에서1회 재현했다.
- 기대: 시트와 확인이 닫히고 원래 목록/호출 버튼을 다시 조작할 수 있어야 한다.
- 실제: 목록은 보이나 snapshot은 `(empty page)`, Tab 후 focus는 BODY, dialog는0개인데 `#root.inert === true`. 모든 목록 버튼의 inert ancestor도 true였다. 재로드해야 회복했다. 포인터로도 inert 하위는 정상 조작 대상이 될 수 없다. 실제 포인터 재클릭은 별도 미실시다.
- 영향: 취소하려던 사용자가 전체 앱 탐색/키보드/보조기술 접근을 잃음. 정상 저장 후에는 호출 위치와 목록이 활성화되므로 단순 브라우저 전체 장애가 아니다.
- 증거:16-after-discard.png,18-discard-reproduced.png, actions.jsonl의 rootInert/dialogs/focus 응답. DetailSheet와 ConfirmDialog가 각각 이전 inert 값을 저장·복원하는 소스가 있어 중첩 정리 순서 충돌이 원인 후보다(설계 추론).

### V2 — P2 / F1: 기본 작성 CTA 아래 약314px 빈 공간

- 재현:390×844, 한 문장, 매일/오늘, 선택 설정 접힘. 19 및01/05/06에서 반복 관찰.
- 기대: 선택04처럼 주요 저장 행동이 시트 하단의 한손 접근 영역에 놓이며 큰 빈 영역으로 행동과 하단이 분리되지 않을 것.
- 실제: 시트 시작 y135, CTA y486~530 이후 화면 끝까지 약314px가 비어 있다. 원본04를390 논리 폭으로 보면 CTA는 대략 y729~778이다. 정확한 픽셀 복제가 아니라 행동의 세로 위치 차이다. 배경 목표 제목도 시트에 일부 가려진다.
- 영향: 큰 시트가 맥락을 더 덮으면서 기본 저장은 하단에서 멀어짐. 현재 선택 구조 안에서 높이/본문과 CTA 배분을 보정할 필요가 있다. 새 정보구조나 새 디자인 선택을 요청하지 않는다.
- 증거:19-matched-actual-390.png,01-normal-390.png,05-normal-320.png,06-normal-430.png 및 원본04.

### V3 — P2 / F4: 오류 설명이 초점 입력과 함께 보이지 않고 의미 연결도 없음

- 재현: 기존 수정 → 시작일2026-02-30 → 완료 → 변경 저장.
- 기대: 첫 오류 입력과 수정 설명을 함께 볼 수 있고 aria-invalid 및 설명 연결이 있어야 한다(UI_VISUAL_ACCEPTANCE의 폼 오류 기준).
- 실제: 시작일 초점/값은 보존되지만 오류 alert의 y834~878은844 높이에서 대부분 가려진다. 입력은 y458~506. 오류 설명은 폼 끝에만 있다. 빈 문장 오류에서도 aria-invalid/aria-describedby는 모두 null. PlanField 소스에도 연결이 없다. alert가 live announce할 가능성은 있으나 실제 screen reader는 검증하지 않았다.
- 영향: 오류 필드를 찾은 뒤 어떤 값이 잘못됐는지 다시 스크롤해야 하며 보조기술에서 입력의 오류 상태/설명을 다시 확인하기 어렵다.
- 증거:15-date-error.png,08-empty-error.png, actions.jsonl의 실제 rect/focus/invalid/description 응답. 색 강조만으로 해결됐다고 볼 수 없다.

## 비필수 관찰과 통과한 경로

- P3 / F4:390 요일 편집에서44px 요일6개 뒤 일요일 하나가 다음 줄에 고립된다(02). 터치 크기를 줄이는 해결은 부적절하다. 선택 자체는 가능하므로 기능 차단으로 과장하지 않는다. 현재6+1 배치보다 균형 있게 묶는 것은 권고다.
- 기본 작성은 입력1개, 선택 그룹 상시0개, 매일/오늘 현재값을 본다. 반복 편집은 한 시트 안에7요일과 완료/취소가 추가되고, 시작일도 내용 전환으로 열린다. 설정 변경 취소 후 본문 원문이 유지됐다. 별도 전면 페이지나 stacked sheet는 추가되지 않는다.
- 선택 설정에 최소 실천을 입력 → 접기 → 재열기로 값 유지 확인. 값을 지운 뒤 기본 상태에서 저장 성공. 새 계획 목록이1개 추가됐으며 최소값 자동 생성은 UI상 요구되지 않았다. 중복 저장 동시 경쟁은 실제 주입하지 않았고 submitting lock 소스를 확인했다.
- 빈 문장과 요일0개 저장은 닫히지 않고 각각 할 일/반복 요약으로 초점 복귀. 반복 오류 화면에서 설명은 보였으나 날짜 오류는 V3다. 계속 작성은 원문/선택값을 보존했다. 버리기는 V1이다.
- 기존 이름 `아침 복습`과 행동 `영단어 30개 외우기`, 최소 `단어 3개 읽기`를 따로 보존해 노출했다(12). 긴 문장200여자는320/390에서 textarea 내부 줄바꿈·스크롤로 보존됐다(13/14). 전체 문장이 한 번에 보이지 않는 제한은 있으나 가로 넘침은 없다. 기존 계획 변경은 저장하지 않고 버렸다.
  -390×480은 저장까지 접근 가능(07). 이 크기는 OS 키보드 시험이 아니다. 마지막 CTA에서 Tab하면 닫기로 순환하는 실제 초점을 확인했다. 아이콘/행의 시각 중심과44px 조작은 정상이며 새 기하6개 통과다. 기하 검사는 CTA 위치/빈 공간/오류 설명 의미를 판정하지 않는다.

## AC 판정과 검사 재사용

| AC  | 판정 | 근거와 한계                                                                                                                                                                                        |
| --- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | fail | 선택 방향·한 입력·기본값·옵션·탭 제외는 맞지만 V2 행동 배치 보정 필요                                                                                                                              |
| F2  | pass | nullable types, form builder, mock plan/occurrence의 null/과거 snapshot/MINIMUM 사전 거부 소스와 계약 테스트 단언 대조. backend 독립707+7 증거 재사용. 이번 검토에서 서버 검사를 반복하지 않음     |
| F3  | pass | 별도 기존 이름/값 실제 확인, long input 보존, 설정복귀·오류 보존. stale save는 goal snapshot/currentVersion/status 차단 소스를 확인했으며 live race는 미실시                                       |
| F4  | fail | V1/V3. 폭·오류·초점·저장·취소 직접 검토했으므로 모든 AC pass 불가                                                                                                                                  |
| F5  | pass | validate.log에서 type/lint/format/doc-links 통과 후 기존 canonical screenshot32일 만료 실패 확인. jest.log705 및 release-static/layout 증거 대조. 전체 Jest 재실행 아님. 이번 새 기하6개 직접 통과 |
| F6  | pass | 기존 시안·소스·캡처·정책·결과를 변경하지 않음. 새 audit/private 보고만 추가, 새 worker/테스트/기능/커밋/푸시/배포/DB 변경 없음                                                                     |

F2/F5는 기존 검사 증거와 관련 소스의 독립 대조 판정이며 실제 서버/전체 테스트 반복 실행으로 표현하지 않는다. frontend-report.md와 frontend-stage-result.json 및 design-qa.md 맨 위, backend-review-report.md를 읽었다. docs freshness 날짜를 바꾸지 않았다.

미확인: native Android/iOS, OS 키보드/물리 back·drag, 글자1.5배, screen reader, light 실화면, live API/운영 배포·MySQL, 동시 저장 경쟁/네트워크 오류. 실제 사용자 조사는 아니다. 새로고침은 mock 합성 데이터를 초기화했으며 이후 UI로 새 목표를 다시 만들었다. 최종 앱은 정상 저장 후 목록으로 돌아와 있다.

공통/프로젝트 AGENTS, projects README, designer와 ai-role-designer, orca-cli/orchestration 설치버전 guide를 적용했다. catalog select --role designer는 설치 후보0개였으며 외부 frontend-design/Impeccable 실행을 주장하지 않는다. SELECTED_REVIEW의 기존 Apple Sheets/Todoist Quick Add/W3C modal 패턴 검토를 재사용했고 새 외부 자료 조회는 하지 않았다. 이는 시트 맥락·한 입력·초점 복귀 판단 근거이며 앱의 실제 사용성 통과 증명은 아니다.

> > ai-workflow : designer · 독립 실제 Web 검토 완료, P1/P2 수정 요청, native/light 미확인
