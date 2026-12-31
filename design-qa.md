# 돌아보기 주간 날짜와 대표 화면

2026-12-31 · [날짜 표시 검사](./docs/audits/weekly-range-2026-12-31/README.md) · [대표 화면](./docs/screenshots/README.md)

전체 기록과 목표별 기록에서 날짜를 한 줄로 표시했다. 390px에서는 연도를 두 자리로 줄이고 320px에서는 월과 일만 표시했다. 모의 앱에서 날짜와 주 이동 버튼이 겹치지 않음을 확인했다. 실제 기기와 보조 기술 검증은 남아 있다.

아래는 각 검토일 당시의 기록이다.

---

# 공유 노트 — 구현자 자체 검증

2026-12-14 · 현재 실제 mock Web 감사 · [모바일 API 연결](./docs/api/shared-notes-2026-12-14.md)

선택2의 refined-inline을 기존 Workspace에 구현했다. API/mock·production hook+real QueryClient·렌더된 UI 집중 검사는45개 통과했고, 실제 normal390/생성/오류/상세와 초점·inert를 관측했다. 100자 제목320·짧은 화면·430과 CRUD/버리기/초점·inert를 확인했다. 전체 validate833 passed/기존1 skipped이며 새 기하4조건과 현재 PNG15개 exact 영수증 검사를 통과했다. Native/live 및 별도 디자이너·독립 기능 검토는 pending이며 자체 pass를 독립 완료로 쓰지 않는다.

final result: 구현자 자체 검증 pass, 독립 시각/기능 검토 pending

---

# 최신 Design QA — 반복 계획 오류 복구 완료

2026-12-01 · 최종 결과와 검증 한계

- 요일·날짜 오류 정리, 짧은 화면의 초점 행 가림, 상태 변경 확인 중 실패 안내를 보정했다.
- 독립 시각 재검토 및 기능 검증은 범위 내 pass, 직접27 tests 통과다. 정상 승인 시안·nullable minimum·입력 보존을 유지했다.
- 이후 대표 화면14개 실제 갱신 및 최종 확인으로 전체 validate가 통과했다(733 tests, 기존1 skip). 오류 복구 단위 당시의 만료 실패는 아래 과거 근거로 보존한다. 실기기·실API는 미검증이며 다음 오늘 행동 점검을 이어간다.
- 이전 시트 보정은 모바일 e42ba5d/서버9e5f744로 푸시 완료했다. 이번 오류 복구 변경은 미커밋이다.

final result: 오류 복구·대표 캡처 갱신과 전체 검증 완료, 오늘 행동 표시·완료 기록 점검 진행

---

# 이전 Design QA — 작성 시트 보정 구현·독립 검증 완료

2026-12-01 · [최종 검토 결과](./docs/audits/repeat-plan-sheet-polish-2026-11-30/COORDINATOR_RESULT.md)

- 승인된 v3·추가 설정 외부 여백0px를 앱에 구현했다. 입력 사방12px·높이72px, 속성64px, 라벨/값/화살표 분리와 하단CTA를 확인했다.
- 별도 native 시각 재검토와 기능 검증은 범위 내 pass다. 관련33개 테스트가 새로 통과했으며 이전 전체714개 테스트는 재사용 근거다.
- 요일 오류 잔류·짧은 화면 초점 행 가림, 기존 상태 변경 실패 안내 경로는 후속 개선으로 남겼다. 실기기·실API는 미검증이다.
- 전체 validate는 기존 canonical 스크린샷 만료로 실패 상태다. 검토용 서버는 종료했다. 생성 시안 실패 자료와 최초 시각 검토 실패는 보존했다.

final result: 승인 시안 구현·독립 시각/기능 검증 완료, 잔여 오류 UX·출시 검증 별도

---

# 이전 Design QA — 기존 구현 커밋 전 확인

2026-11-30 · [검사 결과와 잔여 범위](./docs/qa/repeat-plan-checkpoint-2026-11-30.md)

- 모바일714개 및 출시 정적 검사 통과. validate는 코드·형식·링크 이후 대표 캡처40일 경과로 종료했다.
- 디자인 컨셉·밀도는 아래 보정 필요 판정을 유지한다. 다음 단계는 기존 선택2의 보정 시안을 먼저 보여주는 것이다. 실제 앱 디자인은 아직 바꾸지 않았다.

final result: 기능 구현 커밋 전 검사 완료, 디자인 보정 필요

---

# 이전 Design QA — 작성 시트의 기존 컨셉 대조

2026-11-24 · [이번 실제 dark/light 대조](./docs/audits/repeat-plan-theme-cohesion-2026-11-24/README.md)

- 기존 흰 바탕/파란 강조와 시스템 dark의 차이, light에서도 남는 제목/목표색·속성 행 정렬·시트 빈 공간을 확인했다. 앞선 기능 검토 pass는 유지하지만 이를 컨셉 일치 승인으로 확장했던 판단을 정정한다.
- 제품 코드는 바꾸지 않았다. 다음은 기존 선택2의 보정 시안을 먼저 보여주는 단계이며 새 오늘 실행 UI 구현으로 넘어가지 않는다. native/OS 키보드/다른 폭은 이번에 재검증하지 않았다.

final result: 기존 디자인 컨셉 일치 보정 필요, 실제 390 Web 비교 완료

---

# 이전 Design QA — 선택2 독립 시각·기능 검토 완료

2026-11-22 · [최종 결과·계약·후속 범위](./docs/integration/OPTIONAL_MINIMUM_ACTION_2026-11-22.md)

- [독립 시각 재검토](./docs/audits/repeat-plan-sheet-visual-recheck-2026-11-22/README.md)에서 닫은 뒤 앱 조작/초점 복귀, 하단 저장, 인접 ARIA 오류의 필수3건 해소를 확인했다. 새 기하14개와 관련35개 통과. 표식0행인 마지막 옵션 측정1개는 불완전/실패로 별도 기록했다.
- [독립 기능 검토](./docs/audits/repeat-plan-sheet-functional-review-2026-11-22/README.md)에서 최소 실천 없는 생성·기존 값 저장 재조회·취소·공유 모달과 관련35개/경계15개가 통과했다. 전체714개는 수정 구현자의 실행 근거다.
- 최신 validate는 코드·형식·링크 통과 뒤 기존 대표 screenshot32일 만료에서 종료한다. 아래 당시 감사 산출물6개 형식 오류는 원본 보존 후 정리됐다. 요일 취소 후 일시적 오류 안내 P3, native/OS키보드/light/실서버·배포 미확인은 남는다.

final result: 명시한 mock Web 범위 독립 검토 pass, 미커밋·미푸시·미배포

---

# 이전 Design QA — 선택2 필수 발견 수정 자체 검증

2026-11-22 · [필수3건의 수정·실제 재검증](./docs/audits/repeat-plan-sheet-fix-2026-11-22/README.md)

- 공유 inert 소유권으로 신규/기존 수정 버리기4회 뒤 root 해제·호출 위치 초점 복귀를 확인했다. CTA는 하단 footer에 두고 필드 오류와 설명의 aria 연결·스크롤을320/390/430 및 짧은 높이에서 검사했다. Task 상세/선택 메뉴/미저장 확인도 재검증했다.
- 전체 Jest714개와 코드 검사는 통과했다. validate의 기존 독립 감사 문서6개 포맷 실패, 별도 docs:check의 기존 canonical screenshot32일 만료를 기록했고 과거 원본은 보존했다. native/OS 키보드/운영은 미검증이다.

final result: 수정 자체 검증 완료, 독립 재검토 대기

---

# 최신 Design QA — 선택2 작성 시트 자체 감사

2026-11-22 · [실제 캡처·DOM·검증 한계](./docs/audits/repeat-plan-creation-sheet-2026-11-22/README.md)

- Orca mock Web320/390/430 및 짧은 높이에서 선택2의 작성·설정·오류·취소·기존 수정을 실제 확인하고 새 DOM 기하 검사를 통과했다. 기본 브라우저 host 장애에 따른 fallback과 mobile emulation 한계는 감사에 기록했다.
- 자동 코드 검사는 통과했으며 필수 validate의 기존 대표 screenshot32일 경과 실패를 구분했다. native/OS 키보드/운영 API 및 독립 검토는 완료하지 않았다.

final result: 자체 Web 검사 완료, 독립 검토 대기

---

# 최신 Design QA — 달력 전체 흐름 재검토

2026-11-02 · [실제 화면·발견 사항](./docs/audits/calendar-flow-recheck-2026-11-02/README.md)

- 430 mock Web에서 빈 날짜의 일정 추가·저장·달력 복귀와 다른 날짜 선택을 확인했다. 일정이 있는 날짜에서 추가 진입점이 사라지는 P2와 등록 화면 전환 시 포커스 관련 브라우저 경고를 발견했다.
- 여러 일정·오류·확대 글자·스크린 리더·native 및 새 DOM 기하 검사는 미확인이다. 특이사항이 있어 커밋 조건은 충족되지 않았다.

final result: pending (추가 진입점과 포커스 경고 확인 필요)

---

# 이전 Design QA — 달력 상단 간격 단계별 보정

2026-11-02 · [단계별 실제 화면과 한계](./docs/audits/calendar-density-2026-11-02/README.md)

- 390 mock Web에서 밀도를 단계별 비교하고 버튼 터치 영역을 유지하며 표시 요소를 위쪽으로 보정했다. 320/430 육안 확인 및 월 선택·오늘 복귀를 확인했다.
- 새 DOM 좌표·`check:ui-layout`, 첫 이용 안내·실제 데이터, 확대 글자·스크린 리더 및 native는 미확인이다. 변경은 미커밋·미푸시다.

final result: pending (실제 DOM 좌표 검사 및 native 미완료)

---

# 이전 Design QA — 공통 헤더 44 높이 보정

2026-11-02 · [실제 화면과 한계](./docs/audits/header-44-2026-11-02/README.md)

- 공통 헤더 최소 높이를 48에서 44로 조정했다. Chrome mock Web 390 전후 및 320/430 달력, 320의 두 줄 영문 문구와 430의 오늘·계획 빈 상태를 육안 확인했다.
- 새 DOM 좌표·`check:ui-layout`, 돌아보기, 데이터가 있는 화면, 확대 글자·스크린 리더 및 native는 미확인이다. 변경은 미커밋·미푸시다.

final result: pending (실제 DOM 좌표 검사 및 native 미완료)

---

# 이전 Design QA — 공통 헤더와 달력 상단 간격

2026-11-02 · [실제 화면과 한계](./docs/audits/calendar-compact-header-2026-11-02/README.md)

- 공통 헤더를 56에서 48로 줄이고 달력 본문의 상단 8을 제거했다. Chrome mock Web 390의 달력·오늘 화면 전후 및 320/430 달력을 확인하고 다음 달·오늘 복귀를 조작했다.
- 새 DOM 좌표·`check:ui-layout`, 계획·돌아보기, 첫 이용 안내, 글자 확대·키보드·스크린 리더 및 native는 미확인이다. 변경은 미커밋·미푸시다.

final result: pending (실제 DOM 좌표 검사 및 native 미완료)

---

# 이전 Design QA — 달력 상단 여백

2026-11-01 · [실제 화면과 한계](./docs/audits/calendar-top-spacing-2026-11-01/README.md)

- 달력 본문 상단 간격을 16px에서 8px로 줄였다. Chrome 반응형 mock Web 390에서 전후를 비교하고 320/430의 배치, 다음 달 이동과 오늘 복귀를 확인했다.
- 새 DOM 좌표·`check:ui-layout`, 글자 확대·키보드 초점·스크린 리더 및 native는 미확인이다. 변경은 미커밋·미푸시다.

final result: pending (실제 DOM 좌표 검사 및 native 미완료)

---

# 이전 Design QA — 달력 오늘 버튼

2026-10-31 · [실제 화면과 한계](./docs/audits/calendar-today-button-2026-10-31/README.md)

- 오늘 버튼의 시각 테두리를 작게 만들고 조작 영역은 유지했다. Chrome 반응형 mock Web 390에서 이전 화면과 비교하고 다음 달 이동·오늘 복귀를 확인했다. 320은 육안 확인했다.
- 새 DOM 좌표·`check:ui-layout`, 430·글자 확대·키보드 초점·스크린 리더 및 native는 미확인이다. 변경은 미커밋·미푸시다.

final result: pending (실제 DOM 좌표 검사 및 native 미완료)

---

# 이전 Design QA — 달력 상단 정렬

2026-10-30 · [실제 화면과 한계](./docs/audits/calendar-heading-2026-10-30/README.md)

- 월 제목·양방향 이동을 달력 가운데에 두고 오늘 복귀는 오른쪽의 공통 outline 버튼으로 보정했다. Chrome 반응형 mock Web 320/390/430에서 육안 확인하고 월 이동·선택·복귀를 조작했다.
- 새 DOM 보고서 수집에 실패해 `check:ui-layout`은 미실행이다. 확대 글자, 키보드 초점, native 및 스크린 리더는 미확인이다. 변경은 미커밋·미푸시다.

final result: pending (실제 DOM 좌표 검사 및 native 미완료)

---

# 이전 Design QA — 기간 일정 주·월 경계

2026-10-30 · [실제 화면과 한계](./docs/audits/calendar-boundary-2026-10-30/README.md)

- 월요일 자정 종료 시 일요일 뒤에 잘못 표시되던 이어짐 화살표를 보정했다. 기존 시안과 막대 구조를 유지하고 desktop mock Web에서 자정 종료, 다음 주 계속 및 다음 달 표시를 확인했다.
- 브라우저 접근 호스트 장애로 모바일 320/390/430 새 DOM 좌표와 `check:ui-layout`은 미완료다. Android/iOS·화면 읽기 음성·운영 API도 미확인이다. 변경은 미커밋·미푸시다.

final result: pending (작은 화면의 실제 DOM 좌표 검사 미완료)

---

# 이전 Design QA — 여러 날 일정 상세

2026-10-30 · [실제 desktop 화면과 한계](./docs/audits/calendar-period-check-2026-10-30/README.md)

- mock 달력의 기간 막대·시작일 목록·상세 진입을 확인하고, 상세에서 종료 날짜가 누락되는 문제를 수정했다. 같은 날·종일·자정·연도 경계는 자동 테스트 범위다.
- Chrome 확장 접근 호스트 장애로 앱 창 desktop에서만 실제 확인했다. 새 DOM 정렬 검사와 320/390/430·native·스크린 리더·운영 API는 미확인이다. 기존 상세 구조는 유지하고 날짜 문구만 변경했다. 미커밋·미푸시.

final result: pending (작은 화면의 실제 DOM 좌표 검사 미완료)

---

# 이전 Design QA — 월간 달력

2026-10-30 · [실제 화면·원본 차이와 한계](./docs/audits/calendar-month-2026-10-30/README.md)

- 선택된 2번과 보정04에 따라 한 달의 날짜, 월 이동, 오늘 복귀, 선택일 목록 제목을 연결하고 빈 주의 높이를 줄였다. 기존 기간 막대와 목록 컴포넌트를 재사용한다.
- Chrome mock Web에서 다음 달·오늘 복귀·빈 날짜와 320/390/430 화면을 확인했고 헤더 각 1행/4조작 기하 검사를 통과했다. 실제 여러 날 일정·6주·글자 확대·native·스크린 리더·운영 데이터는 미확인이다. 목록 카드와 체크 형태는 보정 그림과 다르다. 미커밋·미푸시.

final result: passed (명시한 월간 달력 mock Web 범위, 실제 기간 일정 검증 보류)

---

# 이전 Design QA — 달력 선택 상태

2026-10-30 · [달력 실제 감사·외부 안내·후속 과제](./docs/audits/calendar-review-2026-10-30/README.md)

- Chrome Web 접근성 트리에서 선택 날짜와 선택 월의 상태가 드러나도록 이름을 보완했다. native의 기존 선택 상태와 달력 구조·동작은 유지한다. 다른 날짜/오늘/월 선택기 상태를 실제 확인했다.
- 320/390/430 헤더 실제 좌표는 각 1행/3조작 통과. 주 이동과 월 제목의 혼동, 빈 공간, 선택일 목록 맥락은 구조 비교 대상으로 남긴다. Android/iOS 실기기·화면 읽기 음성은 미확인이다. 미커밋·미푸시.

final result: passed (명시한 Web 선택 이름 범위, 구조 개선 미완료)

---

# 이전 Design QA — 일반 할 일·일정의 긴 제목

2026-10-29 · [검토·실제 캡처와 한계](./docs/audits/long-task-titles-2026-10-29/README.md)

- 일반 할 일·일정 제목의 두 줄 제한을 제거했다. 달력 목록에서 한글·영문 혼합과 30자 연속 영문 스트레스 데이터를 확인했고 달력 격자와 나머지 카드 구성은 유지한다.
- Chrome mock Web 320/390/430 캡처를 확인했고 긴 할 일의 각 1행/2조작 기하 검사를 통과했다. 일정의 기하 검사는 별도로 하지 않았다. Android/iOS 실기기·확대·다른 목록과 완료된 긴 제목은 미확인이다. 미커밋·미푸시.

final result: passed (명시한 긴 제목 mock Web 범위)

---

# 이전 Design QA — 상세 초기 읽기 초점

2026-10-29 · [실제 전후/키보드 감사](./docs/audits/task-detail-focus-2026-10-29/README.md)

- 상세 최초 진입 시 Web 초점을 패널 자체로 이동해 닫기 버튼의 자동 강조를 없앴다. Tab으로 이동할 때는 닫기 버튼의 초점 표시가 보이고 Escape 이후 목록의 원래 항목으로 복귀한다. 상세의 배치와 항목은 유지한다.
- 체크리스트 초안에서도 변경한 미저장 문구와 계속 작성의 초안 보존을 확인했다. Chrome mock Web 320/390/430 실제 좌표는 각 5행/8조작 통과. Android/iOS 실기기, 스크린 리더, 긴 제목과 확대는 미확인이다. 미커밋·미푸시.

final result: passed (명시한 R6 mock Web 범위)

---

# 이전 Design QA — 미저장 확인 문구

2026-10-29 · [변경 전후 실제 화면과 범위](./docs/audits/confirm-copy-2026-10-29/README.md)

- 사용자의 강한 말투 지적에 따라 저장 여부를 직접 설명하고 빨간 보조 글자를 중립색으로 보정했다. 선택한 중앙 확인의 면·버튼 배치·경계와 계속 작성 우선순위는 유지한다.
- Chrome mock Web에서 계속 작성의 입력 보존과 저장하지 않기의 상세 복귀를 확인했다. 320/390/430 실제 좌표에서 상단 1행 정렬 및 확인창 2조작 영역이 통과했다. Android/iOS 실기기·보조 기술은 미확인이다.

final result: passed (명시한 문구 변경의 mock Web 범위)

---

# 이전 Design QA — 상세 시트 손잡이

2026-10-28 · [실제 검토와 범위](./docs/audits/detail-sheet-drag-2026-10-28/README.md)

- 기존 시안의 손잡이 모양과 시트 구조를 유지하고 아래로 충분히 끌면 기존 닫기 동작을 호출한다. 저장되지 않은 변경은 기존 확인창을 거치며 짧은 드래그는 원위치한다. 드래그 중 Web 텍스트 선택 문제도 수정했다.
- Chrome mock Web 데스크톱 및 390에서 닫기·편집 중 확인을 직접 확인했고, 320/390/430 화면의 실제 좌표는 각각 4행/14조작 검사를 통과했다. 기존 시안과 실제 캡처는 데이터가 달라 구조만 비교했다.
- `npm run validate` 통과: 129 suites/693 tests, opt-in STG 1개 제외. Android/iOS 실기기·보조 기술 및 운영 API는 미확인이다. 미커밋·미푸시.

final result: passed (명시한 R5 mock Web 범위)

---

# 이전 Design QA — 선택1번 일정 전용 편집

2026-10-27 ·34d470c 이후 working tree · [구현 전 검토/계약 발견·실제 단계/한계](./docs/audits/task-schedule-edit-2026-10-27/README.md)

- 원본: 사용자 직접 확인1번에 안내 제거/취소 경계를 반영한 [보정04](./docs/design/task-schedule-edit-2026-10-27/04-focused-editor-refined.png). [최종 실제03](./docs/audits/task-schedule-edit-2026-10-27/03-focused-final-390.jpg)와 [같은 폭/날짜/시각 비교11](./docs/audits/task-schedule-edit-2026-10-27/11-source-comparison.jpg)을 함께 직접 확인했다.853×1844 원본390폭 비율 유지·구현CSS/실제390×844. 필드·버튼을 읽을 수 있어 별도 부분 crop은 추가하지 않았다.
- 다섯 면: 공통 글꼴22/30·18/26·16/24·14/20·13/18, 필드/하단 간격과48px 조작, primary/white/neutral token, 기존 AppIcon·새 자산 없음, 원문 제목/날짜·안내 삭제/취소와 완료 문구를 확인했다. 기존96% 패널/뒤 Today34px·손잡이/목표 경로, 날짜의 YYYY-MM-DD 입력·기존 종일 설명, solid primary는 공통 컴포넌트에 따른 명시한 차이다.
- 초기 자동 초점의 검은 Back 경계를 새 Back의 선택적 focus ring으로 보정했다. 종일의40×20 그림은 전체44px 행을 조작 영역으로 만들고 내부 중복 switch를 aria-hidden 부모에 숨겼다. 최종320/390/430/390×568 모두 새 좌표2행/9조작 통과.
- 기능: 로컬 backend 코드에서 미완료 PUT의 목록 날짜 동시 갱신/DONE 보존·반복 범위 계약을 확인하고 mock 날짜 잔류/알림 누락/반복 삭제를 보정했다. 실제 Web mock 저장으로27일→29일 이동 후 상세·이전 Today 제거·달력29일 새 시각, 복원/취소/dirty/Back·일정 행 초점·종일 시각 보존/오류를 확인했다. 반복 원문/알림 시간차·기간/캐시는 회귀 범위다. 두 API를 연속 호출하지 않는다.
- 공식 GOV.UK 버튼/Todoist 속성 편집 자료 참고이며 경쟁 앱 직접 조작/Figma/외부 전문가 인증은 아니다. Android/iOS/Web 공통 영향이며 실제 native/확대/화면 읽기/dark/운영 API·알림/느린 실패·다중 반복 실사용은 미확인이다. 전체 수정의 실제 반복 규칙 변경 전용 계약 연결은 별도 후속이다. 미커밋·미푸시.

검사 결과: 전체 `npm run validate` 통과(TypeScript/lint/format/문서/출시 정적 검사·129 suites/693 tests, opt-in STG1개 제외). 로그 `/private/tmp/dooit-schedule-20261027.log`. 실제 좌표4개 모두2행/9조작 통과. console error0·기존 shadow/pointerEvents deprecation2종이다.

final result: passed (명시한 R4 일정 전용 편집의 mock Web/회귀 범위)

---

# 이전 Design QA — 오류 복구 외부 기준 재검토

2026-10-27 · `34d470c` 이후 working tree · [새 실제 감사/단계·출처·한계](./docs/audits/task-form-external-recheck-2026-10-26/README.md)

- Product Design audit와 공식 WAI/GOV.UK/Todoist 자료를 대조했다. 경쟁 앱 직접 사용·Figma·외부 전문가 인증은 아니다.
- [동일390×844 실제 전후 비교](./docs/audits/task-form-external-recheck-2026-10-26/07-date-comparison.jpg): 형식은 맞지만 존재하지 않는 날짜에 형식 안내만 보이던 P2를 구체적인 날짜 확인 문구로 수정했다. 일반 형식 오류는 기존 안내를 유지한다. 같은 입력/스크롤/초점 조건에서 문구 외 글꼴/간격/색/자산/기본 구성 유지. 세부 영역은 같은 폭의 입력 바로 아래 문구를 비교판에서 직접 읽을 수 있어 별도 확대 합성을 추가하지 않았다.
- 실제 정상→날짜 오류→320px→접힌 예상 시간/390×568→오류 해제/설명 보존→취소/초점 복귀를 확인했다. 새 좌표 검사3행/13조작·3행/9조작 통과, console error0/기존 deprecation2종.
- Android/iOS 공통 문구 변경이며 실기기/스크린 리더/확대/dark/운영 저장·알림은 미확인이다. 날짜/시각 전용 새 편집은 다음 선택 단계이며 미구현이다. 미커밋·미푸시.

검사 결과: 전체 `npm run validate` 통과(TypeScript/lint/format/문서/출시 정적 검사·126 suites/678 tests, opt-in STG1개 제외). 로그 `/private/tmp/dooit-external-recheck-20261027.log`. 새 실제 좌표 검사2개 모두 통과.

final result: passed (명시한 오류 복구 Web 범위)

---

# 이전 Design QA — TaskForm 첫 오류 위치와 수정 흐름

2026-10-26 · `34d470c` 이후 working tree · [구현 전 검토/실제 단계/수정 이력과 한계](./docs/audits/task-form-errors-2026-10-26/README.md)

- 시각 기준: 사용자 선택01을 유지한 이번 [수정 전 정상390](./docs/audits/task-form-errors-2026-10-26/01-before-normal-390.jpg). 구현 [정상390](./docs/audits/task-form-errors-2026-10-26/03-after-normal-390.jpg)/[날짜 오류390](./docs/audits/task-form-errors-2026-10-26/04-after-date-error-390.jpg). 같은 Chrome mock/light/CSS390×844와390×844 실제 캡처로 밀도 정규화 없이 비교했다.
- [전체 정상/오류와 부분 비교판](./docs/audits/task-form-errors-2026-10-26/09-before-after-comparison.jpg)을 함께 직접 확인했다. 정상 배치/조작 수/글자·간격·기본 색과 값은 유지한다. 오류의 입력 초점/스크롤과 문구 위치만 바뀌므로 오류 상태의 절대 y 차이를 시안 이탈로 판단하지 않는다. 커서 위치 차이는 입력/기하 변경이 아니다.
- 필수 다섯 면: 기존 공통 글꼴/16·14·13 크기·행간, 정상 폭/높이/간격, danger/primary/중립 token, 기존 아이콘/새 이미지 없음, 기본/오류 문구·원문 보존을 확인했다. 시간 오류는 전체 시간 행 아래로 읽히되 오류 경계/설명 ID는 해당 칸에만 연결한다. 새 카드/오류 dialog/추가 버튼/새 의존성/백엔드 변경은 없다.
- P2 오류 위치/초점: 이전은 폼 하단 메시지·저장 초점이었다. 필드별 설명/invalid/화면 순서 검사를 연결했다. 처음 Web 자동 스크롤 뒤 blur되는 문제를 실제 발견하고, RN Web 소스 확인 후 Screen/DetailSheet Web만 none/native on-drag 유지로 수정했다. [수정 후 지속된 활성 날짜/설명 연결](./docs/audits/task-form-errors-2026-10-26/date-error-390.json)과 새 작성의 활성 시각을 확인했다. 반쪽 폭의 오류 문장 끊김은 전체 시간 행 폭으로 보정 후320/430에서 재촬영했다.
- 실제 단계: 날짜·반복 제출, 시작→종료→예상 시간의 복수 오류, 접힌 예상 시간 자동 펼침/390×568에서 입력·문구 모두 보임, 수정 시 강조 해제/다른 입력 유지, 새 작성/기존 수정, 기존 중앙 버리기/초점 복귀. 기본 시각 검사에 스크롤 후 오류 초점 유지 검사를 추가했다. 공식 WAI/GOV.UK 문서 참고이며 Figma/경쟁 앱 직접 사용은 아니다.
- native/화면 읽기/font scale1.5/dark/운영 저장·느린 실패/알림은 미확인이다. 실제 오류 guard 저장 payload는 회귀 범위이며 실제 API 저장은 수행하지 않았다. 영향은 Android/iOS/Web 공통 TaskForm/TextField와 Web 공통 스크롤 화면이다. 새 작업은 미커밋/미푸시다.

검사 결과: 전체 `npm run validate` 통과(TypeScript/lint/format/문서/출시 정적 검사·126 suites/677 tests, opt-in STG1개 제외). 로그 `/private/tmp/dooit-task-form-errors-20261026.log`. 새 실제 기하 검사는 날짜390·종료320/430 각3행/13조작, 짧은 예상 시간390은3행/9조작, 새 작성390은2행/12조작 통과다. console error0이며 기존 deprecation2종은 유지한다.

final result: passed

---

# 이전 Design QA — 선택01 TaskForm 속성 행 구현

2026-10-26 · `e54fdbb` 이후 working tree · [범위/실제 감사/검사와 한계](./docs/audits/task-form-properties-2026-10-26/README.md)

- 시각 원본: 사용자가 첨부 비교 후 진행 승인한 [01-property-rows.png](./docs/design/task-form-density-2026-10-26/01-property-rows.png). 실제 구현: [390×844](./docs/audits/task-form-properties-2026-10-26/03-main-final-390.jpg), mock/light/토익 시험 접수/2026-10-26/14:00–14:30/시작 시각/2주마다. 원본853×1844는390폭으로 비율을 유지해 비교하며 실제 CSS/캡처는1:1이다.
- [전체/알림·반복 부분 비교판](./docs/audits/task-form-properties-2026-10-26/10-source-comparison.jpg)을 함께 직접 확인했다. 두 속성 행·추가 정보 분리와 기본 입력/저장 위계 일치. 기존96% 패널의 오늘 배경34px, 유형의 중립 선택 경계/기존 공통52px 높이, solid primary는 기존 컴포넌트/플랫폼 제약에 따른 명시한 차이다. 새 전역 스타일로 바꾸지 않는다.
- 필수 다섯 면: 공통22/30·16/24·14/20 글자 위계/줄바꿈, 간격·44px 조작/56px 속성 행, 흰 면/중립/primary token, 기존 Feather/AppIcon과 광학/기하 정렬, 기존 기본 입력·요약/추가 정보·저장 문구를 확인했다. 새 raster 자산/폰트/의존성/백엔드 변경은 없다. 생성 gradient/질감의 픽셀 일치를 주장하지 않는다.
- P1 동시15개 선택 노출은 두 현재 값 행→관련 목록으로 수정했다. P2 [초기 저장 하단 잘림](./docs/audits/task-form-properties-2026-10-26/01-main-390.jpg)은 폼 간격 보정 후 최종390에서 전체 버튼을 확인했다. P2 browser Back의 scroll173→0은 commit 이후 복원으로 바꿔 [173→173·원문/초점 유지](./docs/audits/task-form-properties-2026-10-26/restore-back.json)를 확인했다. P2 간격0의 잘못된 요약은 유효한 값에만 표시하도록 바꾸고 최종 오류 캡처에서 확인했다.
- 실제 확인:320/390/430·390×568, 속성 선택/자동 복귀·종일 두 알림과 시간 복원, custom 단위 이동/오류/적용 전 취소, 입력/스크롤/초점·Escape/브라우저 Back/부모 중앙 버리기, 새 작성의 제목/설정 유지. 실제 Task 저장 payload는 회귀로 확인했고 새 운영 저장/알림 전달 검증은 아니다. 콘솔 error0, 기존 deprecation2종이다.
- native/글자 확대1.5/실제 스크린 리더/dark/운영 API·느린 저장·실패·미지원 브라우저 traversal은 미확인이다. 이전 미커밋 ChoiceChips 실험은 제거하고 선택 구조에 필요한 코드만 유지했다. 커밋/푸시는 하지 않았다.

검사 결과: 전체 `npm run validate` 통과(TypeScript/lint/format/문서/출시 정적 검사/126 suites·674 tests, opt-in STG1개 제외). 로그 `/private/tmp/dooit-task-form-properties-20261026.log`. 새 `check:ui-layout`은 기본320/390/430 각3행·13조작, 새 작성2행·12조작, 새 작성 알림2행·8조작, custom3행·6조작, 짧은390은3행·9조작 통과다. plain text 비선택 행에는 아이콘 정렬 표식을 제거했으며 모든44px 조작 검사는 유지했다. 임시 비교 HTML이 첫 format 검사에 걸려 비교 캡처 저장 후 제거하고 전체 검사를 다시 통과했다.

final result: passed

---

# 이전 Design QA — TaskForm 버튼 밀도 재평가

2026-10-26 · `e54fdbb` 이후 working tree · [새 실제 감사](./docs/audits/task-form-density-review-2026-10-26/README.md) · [세 생성 시안/정확한 표시 순서](./docs/design/task-form-density-2026-10-26/README.md)

- 기본 화면과 알림·직접 반복을 펼친 화면을 Chrome mock390×844에서 새로 캡처하고 직접 확인했다. 알림7·반복5·단위3의 동시 노출/스크롤 부담과 기본 화면에서 현재 설정을 읽을 수 없는 문제가 남았다. 이전 표현/키보드 보정만으로 화면 전체가 정돈됐다고 설명한 판정을 정정한다.
- Microsoft To Do·Todoist 공식 문서를 재확인하고 속성별 필요한 순간의 편집을 비교했다. 경쟁 앱 직접 조작·Figma 감사는 아니다. built-in Image Gen으로 실제 캡처를 첨부한 독립3안을 생성했다. 표시 순서와 전체 프롬프트를 저장했다. 추천은 요약 두 행→속성별 선택이며 사용자 미선택/앱 미적용이다.
- 이번에는 앱 코드/테스트를 새로 바꾸지 않았다. 기존 미커밋 선택 UI를 승인/커밋하지 않는다. 정책에 기본/편집 상태의 선택 그룹·노출 수와 탭/스크롤 비용 기록을 추가했다. 구현 후 실제 동작·기하/광학 검사와 native/확대 등 한계 확인이 필요하다.

전체 `npm run validate` 재실행 통과:126 suites /674 tests, opt-in STG1개 제외. 로그 `/private/tmp/dooit-task-form-density-20261026.log`. 이는 기존 코드 회귀/정적 검사 결과이며 새 시안의 동작 검증이 아니다.

final result: needs revision (버튼 밀도와 속성 편집 구조). 첫 오류 초점/R4보다 우선한다. 미커밋/미푸시.

---

# 이전 Design QA — TaskForm 알림·반복 선택 정돈

2026-10-26 · `e54fdbb` 이후 working tree · [새 실제 전후·자료/범위·흐름·검사](./docs/audits/task-form-options-2026-10-26/README.md)

- 입력/유형 변경은 사용자 승인으로 `e54fdbb`에 커밋했다(푸시 없음). 기존 inline 알림/반복/직접 단위의 값·문구·순서/펼침·저장/dirty·중앙 확인을 유지하는 표현 보정이다. 새 화면/선택 단계는 없다. Product Design audit/design-qa와 저장소 정책을 적용했고 저장 context는 없었다.
- Microsoft To Do·Todoist의 공식 알림/반복 안내와 WAI-ARIA Radio를 새로 읽었다. 공식 패턴 참고이며 경쟁 앱 직접 로그인/최신 픽셀 비교·Figma 사용은 아니다. 새 이미지/의존성·백엔드 변경도 없다.
- 실제390 전후를 한 입력의 전체/부분 비교판에서 직접 확인했다. 스크롤44px 차이는 알림 라벨 기준 부분 비교로 분리했다. 폰트/간격/색 token/이미지 품질/문구를 확인했다. 비선택은 중립 면, 선택은 primary와 semibold, 글자14/20·조작44·반경10을 사용한다. 직접 단위는 연결된52px 그룹이라 아래8px 이동은 의도한 여백이다.
- 유형/알림/반복/단위는 공통 단일 선택 동작을 사용한다. 새 실제320/390/430·각 그룹 checked/Tab 하나·방향키 순환/그룹 간 Tab·종일의 두 알림/시각 복원·잘못된 간격 차단/복구·390×568·변경 보호/원문 복귀를 확인했다.
- 새 좌표 검사는320/390/430 각각1행/22·24·25target, 짧은390은1행/11target 통과다. 별도 그룹 단일 선택/Tab·모든 radio44px·가로 영역 검사와 캡처의 글자 중앙·위계 검토도 통과했다. 축소된 초기 캡처와 개발 갱신 표시는 재촬영했다.
- 전체 `npm run validate` 통과:126 suites /674 tests, opt-in STG1개 제외. 실제 native/확대1.5/화면 읽기/dark·운영 알림 전달/반복 실행·느린 저장/실패는 미확인이다. 첫 오류 초점/R4·전역 초점/손잡이·새로고침/미지원 traversal은 남는다.

final result: passed (명시한 inline 선택 표현/실제 Web·회귀 범위). 새 알림/반복 변경은 미커밋/미푸시다.

---

# 이전 Design QA — Task 작성·편집 입력과 유형 정돈

2026-10-26 · `e049f0f` 이후 working tree · [동일390 전후·실제 흐름·검사·한계](./docs/audits/task-form-controls-2026-10-26/README.md)

- 이전 중앙 확인은 사용자 승인으로 `e049f0f`에 커밋했다. 새 작업은 기존 TaskForm의 필드/세 유형/위치를 유지하는 표현 보정이며 새 정보 구조가 아니다. Product Design audit/design-qa와 저장소 정책, WAI-ARIA Radio/Focus Visible 및 RN0.85 outline 문서를 적용했다. 저장 context/Figma/새 이미지 자산/의존성은 없다.
- 실제 수정 전후390을 한 비교판에서 함께 직접 확인했다. 고정된 목표 경로/제목/필드 폭·순서/문구/중앙 확인은 유지했다. 유형 그룹 안쪽4px씩 때문에 그룹 높이44→52와 아래8px 이동은 의도한 보정이다. 폰트/간격/색·token/이미지 품질/문구를 구분해 확인했고, 필드 초점의 글 시작 x37·크기/좌표는 전후 동일하다.
- 공통 TextField로8개 입력의16/24 글자·고정 border1/초점 outline·invalid/disabled를 정리했다. 기존 세 유형은 한 SegmentedControl로 checked·Web 방향키/Space/한 Tab 진입점을 연결했다. Web의 기존 aria-checked 누락을 수정했다. 저장/취소는 선택적 파란 keyboard ring이다.
- 새 실제320/390/430·새 작성·종일/시간 보존·직접 반복·예상 시간 invalid/복구·유형 복원·중앙 확인/편집 취소·390×568 키보드 접근을 확인했다. 처음 offscreen fill이 반영되지 않은 시도는 통과로 쓰지 않고 화면에 표시/값 반영을 확인한 뒤 재검증했다.
- 새 좌표 검사는 기본 세 폭 각1행/11target, 부가320/390은1행/7·9target, 짧은390은1행/11target, 일반 상세는5행/8target 통과다. 별도 단일 checked/Tab·44px 필드·가로 넘침·초점 위치 검사도 통과했다. 실제 캡처의 광학적 정렬/시각 위계도 확인했다.
- 전체 `npm run validate` 통과:126 suites /671 tests, opt-in STG1개 제외. 실제 native/확대1.5/보조 기술/dark·운영 API/실패·느린 저장은 미확인이다. 기존 알림/반복 pill과 상태/키보드·첫 오류 복귀·전역 IconButton/다른 Button 초점, 새로고침/미지원 traversal·R4는 후속이다.

final result: passed (명시한 TaskForm 표현/실제 Web·회귀 범위). 새 폼 작업은 미커밋/미푸시다.

---

# 이전 Design QA — 선택01 중앙 버리기 확인 구현

2026-10-26 · 기준 `1d42148` 이후 working tree · [선택 원본/실제 비교·측정·동작·한계](./docs/audits/discard-confirmation-2026-10-26/README.md)

- 첨부 원본은 정확한01-centered-decision.png로 고정했다. 최신 사용자 선택에 따라 얇은 보조 경계를 보존하며 기존 무경계 제안으로 덮어쓰지 않는다. Product Design audit/image-to-code/design-qa와 WAI-ARIA 공식 지침을 적용했다.
- 공통 ConfirmDialog/AppText/Button과 기존 token을 사용했다. 작은 흰 중앙 면·가로 두 행동·계속 작성 주 행동을 구현하고 기존 편집 폼·Today·탭은 유지한다. 원본/실제는 같은390×844 비교판으로 함께 직접 확인했다. 확인창316×158이며 생성 원본의 임의 y offset 대신 실제 가용 화면 중앙에 둔다. 폼 전체/색 질감의 픽셀 일치는 아니다.
- 실제 Chrome mock390/320/430·390×568·직접 URL·체크리스트 초안·무변경/X/편집 취소/Back/Tab/초점 복귀를 확인했다. 스크롤737.5와 입력값이 보존된다. 계속 작성/안전한 닫기는 초안 유지, 버리기만 원래 취소/닫기 의도를 실행한다.
- 편집320/390/430은 각1행/4target, 일반 상세390은5행/8target 좌표 검사 통과. 아이콘 없는 확인은 별도 실제 보고서에서 두44px target/가로 넘침/배경 inert를 검사했다. 실제 캡처의 시각 위계와 중앙 정렬도 확인했다.
- 전체 `npm run validate` 통과:125 suites /662 tests, opt-in STG1개 제외. 실제 native·font scale1.5·보조 기술·dark·운영 API는 미확인이다. backdrop 취소/native onRequestClose는 회귀 검사 범위다. 기존 새로고침 수동 확인/미지원 traversal 제한도 남는다. 다음은 폼 필드/유형 선택과 공통 focus 표현이다.

final result: passed (선택01의 명시한 실제 Web/회귀 범위). 새 변경은 미커밋/미푸시다.

---

# 이전 시각 비교 — 버리기 확인3안

2026-10-25 · `4c4e11e` 입력 보호 / `1d42148` 디자인 감사 커밋 · [세 생성 시안과 정확한 번호 대응](./docs/design/discard-confirmation-2026-10-25/README.md)

- Product Design get-context/ideate·built-in Image Gen으로 독립된 세 이미지를 생성하고 실제 표시 순서에 따라01/02/03 파일을 고정했다. 실제 편집02/경고05/선택 상세05를 직접 확인해 첨부했다. source를 번호만으로 추정하지 않는다.
- 목표는390×844, 실제 파일은853×1844다. 노란 박스/갈색 선/검은 초점 테두리를 정리하고 계속 작성을 주 행동으로 비교한다. 이번 선택 범위는 확인 위치·구조·행동 위계이며 배경 폼 전체 승인이 아니다.
- 시안 직접 확인 결과: 1의 보조 버리기 경계,1/2의 기존 유형 버튼/폼 표현, 래스터 색·패널 위치의 근사는 선택 후 보정 대상으로 기록했다.3의 넓은 빈 면은 비용이다. 새 앱 코드·동작·native 검증은 진행하지 않았다.
- 사용자 선택 전 구현하지 않는다. 새로고침 수동 확인 등 기존 미확인 경계도 유지한다. 새 시안/문서는 미커밋/미푸시다.

final result: awaiting visual selection (생성 시안 비교). 실제 앱 검증 통과를 뜻하지 않는다.

---

# 이전 Design QA — 편집 폼/확인창 시각 재검토

2026-10-25 · 실제 Chrome 새 감사/문서만 · [캡처·문제·외부 자료·수정 우선순위](./docs/audits/edit-surfaces-review-2026-10-25/README.md)

- 상세→기본 편집→부가 설정→취소 경고→기본 경고→320을 새 캡처로 확인했다. 일반 상세의 정보 행은 유지하고 편집/확인창은 시각 보완 대상으로 판정했다.
- 경고의 노란112px 면/갈색1px 경계·검정2px 초점과 빨간 채움 버튼이 경쟁한다. 이 검은 선은 공통 Button의 focus border이며 실제 computed outline은 none이다. 테두리를 전부 지우는 방식은 추천하지 않는다.
- 추천: 버리기 결정은 작은 흰 확인창으로 분리하고 계속 작성에 주 행동 위계, 버리기는 보조 destructive 표시. 유형은 한 segmented control로, 입력과 부가 선택의 표현은 공통화한다. 새 구조는 시각3안 비교/선택 후 구현한다.
- Things 공식 설명/2017 Mac 공식 이미지, Todoist 공식 동작 설명, Apple Alerts 검색 본문, W3C alertdialog/Focus Visible을 비교했다. 외부 앱 직접 조작/Figma 검증은 아니다. Todoist 모바일 이미지·M3 본문은 확인하지 못해 시각 근거로 쓰지 않았다.
- 새320 기하 검사는5행/8조작 영역 통과지만 폼/확인창 미감 통과가 아니다. 이번 앱 코드는 바꾸지 않았다. R3의 기능 검사 결과와 새로고침/native 미확인 경계는 유지한다.

final result: needs revision (편집 폼/확인창의 시각 위계). 다음은 이 보완의 시각 방향 확인이며 R4 확장보다 먼저 진행한다.

---

# 이전 Design QA — 실제 입력 변경에 따른 작성 보호

2026-10-25 · `2606db3` 이후 미커밋 · [기준/새 실제 흐름/한계](./docs/audits/task-edit-dirty-2026-10-25/README.md)

- Product Design audit와 선택05를 확인하고 화면 스타일을 유지한 R3 보정을 진행했다. 무변경 수정/원문 복원/반복 적용 범위만 선택은 경고 없이 닫힌다. 실제 변경은 기존 notice로 보호하며 취소 확정은 상세에 남고 수정 버튼으로 초점이 복귀한다.
- 새 Chrome mock에서 X/Escape/Chrome Back, 계속 작성/버리기, 취소 대상 구분, 빈/작성 중/기존 제목 체크리스트, 저장 후 새 편집 기준을 확인했다. 입력 비교 기준은 query 갱신에 바뀌지 않으며 invalid 값도 보호한다.
- 실제320/390/430은 각각5행/8조작 영역 기하 검사 통과. 같은390 전후 상세와 수정 폼을 함께 확인했다. 상세 축/아이콘 중심은 유지한다. 폼 하단의 절대 y 차이는 픽셀 일치로 승인하지 않는다. 축소된 초기11 캡처는 같은 Chrome viewport를 복구해 다시 촬영했다.
- 회귀17개 추가. 전체 `npm run validate` 통과:124 suites /660 tests, opt-in STG1개 제외.
- **새로고침의 실제 확인창은 미확인:** 자동 reload는 경고창 없이 재로드되어 임시 입력이 사라졌다. 보호 이벤트 등록/해제는 자동 검사했지만 일반 Chrome 새로고침/탭 닫기 취소 후 보존은 사용자 조작 환경에서 확인해야 한다. native/화면 읽기/확대/운영 API/저장 실패도 미확인이다.

final result: passed (명시한 R3 실제 Web/회귀 범위). 새로고침 수동 확인과 native는 미완료, 전체 UX 승인은 보류. 다음은 R4 일정 전용 편집이다.

---

# 이전 Design QA — 상세 더보기 메뉴의 본문 위치 유지

2026-10-25 · `c5a2362` 이후 미커밋 · [범위·새 실제 캡처·좌표/한계](./docs/audits/task-action-menu-2026-10-25/README.md)

- Product Design의 기존 R2 권고와 정확한 선택05를 확인했다. 작은 관리 팝오버만 공통 overlay로 분리하며 패널·제목 완료 체크·일정/실행일·목표 경로의 큰 틀은 유지한다.
- 같은390 실제 제목 위치가 기존164px 이동에서0px로 유지된다.320/390/430·390×568·직접 URL의 작은/넓은 Web 캡처를 새로 확인했다. 닫힘5행/8조작 영역, 열림 각3행/3조작 영역 기하 검사를 통과했다.
- Escape/바깥 메뉴 backdrop은 메뉴만 닫고 더보기로 복귀한다. 두 번째 Escape는 상세를 닫고 원래 목록 항목으로 복귀한다. Arrow/Home/End·Space/Enter·Tab/Shift+Tab과 기록/연결 관리/삭제 취소를 확인했다. 선택 후 관리의 돌아가기, 삭제 취소 후 더보기 초점도 확인했다. 영구 삭제는 하지 않았다.
- Android/iOS 코드 영향은 있으나 실제 native Back·보조 기술·확대·운영 API는 미확인이다. 위쪽 반전/긴 메뉴의 스크롤은 경계 단위 검사 범위다. R3–R6은 남아 있고 다음은 실제 dirty 판단이다.
- `npm run validate` 전체 통과:121 suites /643 tests, opt-in STG1개 제외. 새 경계 배치/키보드 회귀6개 포함.

final result: passed (R2 명시 범위의 실제 Web 감사). 새 변경은 미커밋/미푸시다.

---

# 이전 Design QA — 상세 목표 경로의 정확한 계획 이동

2026-10-25 · R1 커밋 `81d3d5d` · [범위·새 실제 캡처·좌표/한계](./docs/audits/task-goal-navigation-2026-10-25/README.md)

- R1 목표 경로를 기존 계획의 해당 목표로 연결하고 더보기의 목표 연결 관리는 유지했다. 선택05/같은390 실제 화면과 비교해 제목·정보 행 위치는 동일하다.
- 실제 Chrome mock에서 마지막 선택과 다른 목표 도착, 수동 전환 유지, 직접 URL, 연결 관리/미연결, 없는 목표의 전체 목록 안내, 계획 초안 보존→취소 후 이동을 확인했다. 대상 source 대기/오류/동일 숫자의 Goal·D-Day 분리는 회귀 테스트로 확인하고 실제 운영 결과와 구분한다.
- 상세320/390/430은 새 좌표 각각5행/8조작 영역, 계획390은5행/3조작 영역 검사 통과. 광학적 정렬/실제 JPEG 치수도 확인했다. 초기 축소 캡처는 폐기하고 같은 Chrome viewport를 복구해 재촬영했다.
- `npm run validate` 전체 통과:119 suites /625 tests, opt-in STG1개 제외. 새 이동 판정 회귀 테스트19개 포함.
- Android/iOS·글자 확대·화면 읽기·운영 API·새 Goal Task end-to-end·오류 강제 재현은 미확인이다. R2 메뉴 이동/R3 dirty/R4 날짜 편집/R5 손잡이/R6 초점은 남아 있다.

final result: passed (R1 명시 범위의 실제 Web 검증). 전체 상세 UX 승인은 보류하며 다음은 R2다.

---

# 이전 UX 재검토 — 상세 패널의 예상 동작과 실제 연결

2026-10-25 · Product Design audit · [새 캡처/외부 공식 비교/우선순위](./docs/audits/task-detail-external-review-2026-10-25/README.md)

실제390/320의 아이콘·행/조작 영역 검사와 키보드 복귀는 통과했다. 하지만 목표 경로 목적지, 더보기의 제목164px 이동, 무변경 버리기 확인, 일정 편집 범위, 작동하지 않는 손잡이의 P2 후속이 남았다. 이번은 감사/문서만이며 코드 수정은 하지 않았다. 아래 시안 일치/명시 기능 passed는 당시 한정된 범위의 결과다.

final result: blocked

이는 추가 UX 보완의 판정이다. 앱 접근/캡처가 막힌 상태는 아니다. 자세한 근거는 새 감사의 단계1–7을 따른다.

---

# 이전 Design QA — 선택05 개인 Task 상세 패널

2026-10-24 · 미커밋 working tree · 실제 Chrome 확장 Web/mock/goal-lanes

- Source truth: [05](./docs/design/task-detail-options-2026-10-24/05-context-panel-aligned.png), 853×1844. 동일 내용의 [최종 실제390](./docs/audits/task-detail-panel-2026-10-24/11-final-390.jpg)은390×844다. source를390×844 CSS로 정규화한 [전체/부분 비교 보드](./docs/audits/task-detail-panel-2026-10-24/14-source-comparison.jpg)를 직접 열고 비교했다. 보드 아래는 양쪽 y145부터280px 영역이다.
- Viewport/state: 390×844, light, 토익 목표/일정/실행일/설명/미완료 하위 항목2개. 실제320/430·긴 제목·직접 URL도 확인했다. 최종 캡처의 viewport를 실측과 대조했다.
- Findings/fixes: P2 시작 간격/정보 행 높이/추가 색/체크 축을 초기01→02→03→최종11에서 수정·재비교했다. 기능 검사에서 초점 복귀, Chrome Back 작성 보호, 입력란 Escape 전파를 수정하고 재검사했다. [이력·실제 증거](./docs/audits/task-detail-panel-2026-10-24/README.md).
- Fonts/layout/colors/assets/copy: 공통22/30·16/24·13/18과 역할별 아이콘,84% 패널/카드 없는 배치/블록 중앙, 기존 토큰/파란 수정·추가/원형 체크를 확인했다. 신규 raster는 없고 실제 공통 glyph/wordmark다. 본문은 동일 데이터이며 배경 문구만 기존 영어 순환 기능의 다른 문장이다.
- Intentional/P3: 승인된 작은 실제 헤더 유지, 체크리스트 더보기로 기존 편집/순서/삭제 보존, glyph/폰트 획·수px 간격·추가44px 조작 영역의 차이. 현재 확인 범위에 남은 P0/P1/P2는 없다.
- Interactions: 오늘/계획/달력 열기/닫기/선택/정확한 초점 복귀, Tab/Shift+Tab, 완료/취소, 하위 항목 추가/체크/취소, 수정 저장/취소/입력 보호, 날짜 이동/일정 유지, 기록/목표 목록/삭제 취소, 직접/잘못된 URL. 최종 console error0. 영구 삭제는 하지 않았다.
- Verification: 실제 좌표6개 통과, `npm run validate` 118 suites/606 tests 통과(STG1 제외). native/글자 확대/운영 API/오류 복구·실제 알림은 미확인. Navigation API 미지원/취소 불가 Web traversal에는 추가 Back 보호가 적용되지 않는다.

final result: passed

판정 범위는 위 개인 Task 패널의 실제 Web 확인 조건이다.

---

# 이전 국소 Design QA — 개인 상세 정보·행동 정렬

**2026-10-24 후속 정렬 보정:** 패널 시안의 일정/실행일 아이콘을 전체 정보 블록 중앙으로 맞춘 [05 시안](./docs/design/task-detail-options-2026-10-24/05-context-panel-aligned.png)이 최신이다. 실제 패널은 아직 구현 전이다. 재발 방지를 위해 [필수 기본 시각 검사](./docs/qa/UI_VISUAL_ACCEPTANCE.md)와 공통 개발 Web 측정 표식/`check:ui-layout`을 추가했다. [새 실제 감사](./docs/audits/ui-alignment-regression-2026-10-24/README.md)에서 Chrome 확장 연결을 복구해 오늘320/390/430·계획390의 정렬/영역을 측정하고 캡처를 직접 확인했다. native/확대/새 패널은 미확인이다.

**2026-10-24 추가 재평가:** 아래 passed는 정렬·명시 동작 범위다. [상세 디자인 재검토](./docs/audits/task-detail-design-review-2026-10-24/README.md)에서 정보 순서·관리 행동 비중·완료 진입을 재설계 대상으로 남겼다. 최종 디자인 확정은 보류하며 구조 3안을 비교한 뒤 선택한다.

후속으로 세 시안을 비교하고 사용자 첨부/추천 위임을 반영해 [패널 권장안과04 보정](./docs/design/task-detail-options-2026-10-24/RECOMMENDED_DIRECTION.md)을 정리했다. 새 패널은 아직 구현/실제 감사 전이며 아래 정렬 검사와 구분한다.

2026-10-24 · `5e6463f` 이후 working tree · 미커밋. [범위/실제 전후/전체 흐름/한계](./docs/audits/task-detail-alignment-2026-10-24/README.md).

- 원본의 흰 배경·단순 정보 위계와 승인된 상세 구성을 유지했다. 개인 상세의 grouped 내부 padding을 제거하고 x20 본문 축, 왼쪽 정보 값·공통 추가 행·왼쪽 관리 버튼을 적용했다. 공통 Button 기본 정렬과 다른 outlined 사용처는 유지한다.
- 같은 390px 일정 상세 전후를 직접 열어 비교했다. Web 320/430 긴 제목/체크리스트, 추가·완료·취소, 기록 Enter 접기, 기존 목표 펼침/접기, 삭제/편집 취소, 날짜 내일/오늘 복귀를 확인했다. 체크리스트의 실제 Web checked/expanded 누락도 보완했다.
- 최종 기록 버튼 x20/폭350/높이44와 expanded=false 확인. 임시 제목/체크리스트는 mock reload로 제거하고 기본 데이터·viewport에 복귀했다. 수집한 최종 tab 로그 8개 중 error0이며 기존 deprecation 경고는 남는다.
- 기존 Chrome 탭의 debugger 연결이 끊겨 inventory/troubleshooting 후 같은 Chrome 확장에 새 로컬 탭을 열어 복구했다. IAB/Playwright 전환은 없다.
- `npm run validate`: 116 suites / 597 tests 통과, STG 1개 제외. 영향은 Android/iOS/Web이며 native·확대1.5·dark·보조 기술·실제 서버/실패·반복/DONE/INBOX/Workspace 실사용은 미확인이다.
- 일반 TaskCard/ScheduleCard의 제목 두 줄 제한은 다음 단위다. 새 Goal 연결·UX-14 캐시/반복 폼 개선도 완료로 처리하지 않는다.

final result: passed (개인 상세 정렬, 실제 Web 확인 범위)

---

# 이전 국소 Design QA — 계획 선택 목표 탭

2026-10-23 · `3cd3254` 이후 working tree · 미커밋. [범위/원본/실제 전후/한계](./docs/audits/goal-tab-visibility-2026-10-23/README.md).

- 가로 목표 탭·전체 목표·색상/밑줄/높이·저장 계약을 유지하며 GoalTabs로 측정/노출을 묶었다. 생성 직후/늦은 layout/내용/화면 폭 변경 후 선택 탭을 드러내고 긴 이름은 한 줄 말줄임한다.
- 같은 320px 긴 목표 전후를 직접 비교했다. 새 목표 생성/전체 목록 선택·390/430 변경·기존 목표 마지막 선택 복원을 실제 확인했다. 선택 1개·Tab 진입점 1개·본문 연결을 DOM/AX로 확인했다.
- Web 화살표/Home/End는 초점만 이동, Enter/Space 선택, Tab으로 전체 목표 이동 확인. Space 기본 동작 누락은 보완 후 재검증했다. 편집 중 탭 disabled/tabindex-1 유지.
- 임시 목표는 로컬 mock 메모리만 사용하고 reload로 기본 데이터에 복귀했다. 원래 토익 목표와 기본 viewport로 돌렸다. 최종 tab error 로그 0.
- Android/iOS/Web 영향. native/fontScale1.5/dark/스크린리더/실제 API/오류/계정 전환과 실제 순서 편집 후 재노출은 미확인이다.
- `npm run validate`: 116 suites / 597 tests 통과, STG 1개 제외. 동작 경계 테스트 5개 추가.

final result: passed (계획 목표 탭 노출/상태, 실제 Web 범위)

---

# 이전 국소 Design QA — 공통 버튼 위계와 상태

2026-10-23 · `1192c38` 이후 working tree · 미커밋. [원본/범위/실제 전후/한계](./docs/audits/button-hierarchy-2026-10-23/README.md).

- Button의 일반 16/24·compact 14/20 역할을 정리하고 목표/반복 계획 취소는 ghost로 낮췄다. 오늘 추가·목표 레일·원형 체크·계획 아이콘 중앙·버튼 목적지/위치는 유지한다.
- 테두리 2 공간 고정과 로딩 중 내용 공간/문자열 접근성 이름 유지. loading의 busy/disabled·선택·이름 복구 회귀 테스트를 추가했다. 실제 로딩 폭을 브라우저에서 실측한 것은 아니다.
- 같은 390 목표 작성 전후를 직접 열었다. 저장 전후 316×44, 날짜 작은 버튼 초점 전후 66.6875×44다. Web 320/430·키보드·빈 입력 안내·취소·개인 상세/편집 복귀 확인. 최종 tab error 로그 0.
- 공통 Android/iOS/Web 영향. 실제 확인은 Web light의 명시 화면이며 native/fontScale1.5/dark/스크린리더/반복 계획 폼/실제 로딩과 실패는 미확인이다.
- `npm run validate` 115 suites / 592 tests 통과, STG 1개 제외.

final result: passed (이번 공통 Button, 실제 Web 확인 범위)

---

# 이전 국소 Design QA — 목표 제목과 항목 글자/행

사용자 추가 지적 후 계획의 아이콘 정렬은 [두 줄 전체 중앙](./docs/audits/item-optical-alignment-2026-10-23/README.md)으로 재보정했다. 아래 초기 ‘유형 그림 첫 줄’ 결정은 대체한다. 390 텍스트와 icon slot 중앙 모두 y=225, 같은 상태 전후·다른 목표 320/430·상세/복귀 확인. 오늘 체크와 글자 역할은 유지한다. native/확대는 미확인이다.

2026-10-23 · `f1f07be` 이후 working tree · 미커밋. [원본·범위·실제 전후·남은 차이](./docs/audits/goal-item-typography-2026-10-23/README.md).

- 오늘/계획의 목표 제목 18/26, 본문 16/24·보조 13/18을 공통 AppText/ItemCopy로 공유한다. 유형 그림은 ItemLeading으로 첫 줄에 맞추고, 오늘 체크는 44 이상 터치 영역과 첫 줄 중앙을 함께 유지한다.
- 흰 바탕·레일·체크·4탭·작은 헤더·추가 버튼 유지. 같은 390px 실제 전후를 직접 열어 비교했다. 계획 행 최소 72→64, 제목/목표일/보조 크기를 역할에 맞게 정리했다.
- Web 320px 긴 제목/설명과 기본 계획, 430px 기본 오늘 확인. 완료/취소·상세 이동·기존 수정 UI 저장/원문 복원 확인. 오늘 첫 체크 중앙과 제목 첫 줄 중앙은 모두 y=138이었다.
- 긴 문구 검증은 로컬 mock 일회성 항목을 임시 수정한 뒤 원문과 fixture 상태로 복구했다. 계획 목록에 편집 전 제목이 남는 별도 캐시 경계는 UX-14로 기록했고 해결됐다고 표현하지 않는다.
- Android/iOS/Web 영향. 실제 확인은 Web light이며 native·fontScale 1.5·dark·스크린리더·운영 API·실패 상태는 미확인이다. 새 Goal 반복 목록의 실데이터 편집 상태와 다른 화면/버튼 위계는 후속이다.
- `npm run validate` 114 suites / 591 tests 통과, STG 1개 제외. 최종 tab error 로그 0. source/시각 수치를 복제하는 새 테스트는 추가하지 않았다.

final result: passed (이번 오늘/계획 글자·행 정렬, 실제 Web 범위)

---

# 이전 국소 Design QA — Drawer 아이콘/글자 균형

2026-10-23 · `0702a28` 이후 working tree · 미커밋. [범위·측정·실제 전후](./docs/audits/drawer-icon-alignment-2026-10-23/README.md).

- 공통 `AppIcon`에 메뉴 20px/명시적 줄 높이 역할을 추가하고 Drawer 목록에만 적용했다. 다른 화면·헤더·닫기·탭의 아이콘 크기와 메뉴 글자/행 간격은 유지한다.
- 한 줄 메뉴의 박스와 실제 획 범위 중앙은 기존에도 일치했다. 전역 상하 이동 대신 아이콘/16px 글자의 크기 균형을 보정했고, 두 줄 카테고리는 제목 줄에 폴더와 화살표를 맞췄다.
- 같은 390×844·light·mock·메뉴 상태로 실제 전후를 캡처했다. 320×844에서 label 유지·가로 overflow 없음, 카테고리 펼침/접힘, Web aria-expanded false/true, Escape 후 열기 버튼 초점 복귀, 닫기 44×44 확인. 최종 tab error 로그 0.
- 최초 탭은 종료된 서버의 과거 화면이어서 실제 변경 후 근거로 쓰지 않았다. Expo 서버 복구 후 기준 커밋/변경 코드를 순서대로 같은 데이터로 렌더링해 새 전후를 저장했다. 320 첫 capture는 resize 직후 320×693으로 찍혀 폐기하고 320×844로 재촬영했다.
- 영향 플랫폼 Android/iOS/Web. 실제 확인은 Web 기본 글자 크기이며 native·fontScale 1.5·dark·VoiceOver/TalkBack은 미확인이다. 카테고리 제목 줄 높이는 fontScale을 사용하지만 실제 확대 검증을 대신하지 않는다.
- `npm run validate`: 114 suites / 591 tests 통과, STG 1개 제외. 스타일 수치를 복제하는 새 테스트는 추가하지 않았다.

final result: passed (이번 메뉴 균형 보정, 실제 Web 범위)

---

# 이전 국소 Design QA — 공통 아이콘

2026-10-22 · `20b9211` 이후 working tree · 미커밋. [범위·실제 전후·조작·남은 차이](./docs/audits/common-icons-2026-10-22/README.md).

- 원본 [목표 레일 시안](./docs/design/goal-lanes-correction-2026-10-21/reference.png)을 확인하고 기존 구성 안의 아이콘만 보정. `AppIcon`의 list 24/action 22/meta 14/navigation 28로 연결했다.
- 같은 390px·mock·문구·체크 상태의 계획/Drawer/상세/추가 메뉴/달력/돌아보기 전후, 320px 오늘/계획을 실제 Chrome 확장으로 확인했다. 선택된 해·목표색·원형 체크·탭 순서·본문 간격 유지.
- 닫기 두 버튼 44×44, 메뉴 Escape 초점 복귀, 주/연도 이동 복귀, 개인 상세 편집/취소/복귀, 빠른 작성 닫기 확인. 버튼·탭 접근성 이름/상태 유지, 장식 glyph 숨김.
- native에서는 탭/조작 그림이 공통 폰트 glyph로 바뀐다. 실제 Android/iOS·font scale 1.5·dark·VoiceOver/TalkBack·전체 실패 상태는 미확인이다. legacy 아이콘/체크리스트·제목/행/버튼·달력 구조 등은 후속 범위다.
- `npm run validate` 114 suites / 591 tests 통과, STG 1개 제외. 초기 빠른 작성 테스트의 UI mock 누락을 보완하고 전체 재실행했다. `git diff --check` 통과, 최종 tab error 로그 0.

final result: passed (이번 공통 아이콘 범위, 실제 Web)

---

# 이전 국소 Design QA — 공통 보조 색상

2026-10-22 · `a3943d2` 이후 working tree · 미커밋. [변경 범위·실제 전후·대비](./docs/audits/neutral-text-2026-10-22/README.md).

- 원본 [흰 바탕·목표색 레일](./docs/design/goal-lanes-correction-2026-10-21/reference.png)과 승인된 VC-02 색 역할을 확인했다. light 보조 텍스트/아이콘만 공통 중립색으로 보정했다.
- 같은 390×844·mock·문구·체크 상태의 오늘/계획/달력/돌아보기 전후, 320px 오늘을 실제 Chrome 확장에서 확인했다. 기존 주 텍스트·목표색·브랜드·선택 파랑·크기·구조 유지.
- surface 대비 textSecondary 7.56:1, textMuted 5.01:1. 선택 label의 기존 파랑과 비활성 label의 새 중립색을 computed color로 확인했다.
- 공통 아이콘·글자/행/버튼 규격과 전체 UX 미완료는 유지한다. native/dark/글자 확대/모든 보조 화면 상태는 이번 범위 밖이다.
- `npm run validate` 114 suites / 591 tests 통과, STG 1개 제외. 기존 light/dark 대비 검사와 문서/정적 검사 포함. 최종 tab error 로그 0.

final result: passed (공통 보조 색상, 실제 Web 범위)

---

# 이전 국소 Design QA — 공통 헤더·Today 간격

2026-10-22 · `479ae87` 이후 working tree · 미커밋. [실제 캡처와 변경 범위](./docs/audits/header-alignment-2026-10-22/README.md).

- 원본: [사용자 첨부 시안](./docs/design/goal-lanes-correction-2026-10-21/reference.png), [같은 문구/내용의 이전 실제](./docs/audits/goal-lanes-correction-2026-10-21/12-today-final-390.png), [최종 실제 390](./docs/audits/header-alignment-2026-10-22/05-today-final-390.jpg).
- 헤더/Drawer wordmark 공통화, 헤더 56 + inset·720 최대 폭·메뉴 24/터치 44, Today 위 간격 16. 기존 목표 레일/원형 체크/네 탭 유지.
- 320/390/430/1024px 실제 Chrome 확장 캡처, 문구 수동 순환·숨김/기본 복원·메뉴 Escape 초점 복귀 확인. 긴 명언 잘림은 헤더용 문구 선별로 수정하고 설정 원문/출처 유지.
- 같은 상태 비교에서 원본의 큰 상단 공백은 기존 사용자 결정에 따라 복제하지 않은 차이다. 글꼴 완전 일치는 아니다.
- 남은 공통 UI·전체 디자인 과제는 아래 전체 감사와 로드맵에서 추적한다. native/dark/글자 확대/실제 API 미확인. 이번 국소 판정을 전체 앱의 완성도 승인으로 사용하지 않는다.
- 최종 소스의 [390px 실제 화면](./docs/audits/header-alignment-2026-10-22/15-final-today.jpg), `npm run validate` 114 suites / 591 tests 통과, STG 1개 제외. 같은 tab error 로그 0.

final result: passed (헤더·Today 간격·헤더용 문구, Web 범위)

---

# 전체 디자인 판정 — 후속 개선 필요

2026-10-22 · `479ae87` 이후 동일 working tree. [실제 Web 재감사](./docs/audits/visual-cohesion-2026-10-22/README.md)에서 새 캡처 23장으로 주요 흐름을 재검토했다. 헤더의 글자/아이콘 비율과 최대 폭, 선택 목표 노출, 반복 오류 복귀, 상세 정보 축·달력 공간 배분을 개선해야 한다. 아래 10월 21일 `passed`는 선택 시안의 국소 정합성 결과이며 전체 앱의 전문적인 완성도 승인으로 사용하지 않는다.

- 사용자 승인 fallback: IAB/Chrome 확장 복구 실패 후 로컬 Playwright 1.55.0 / 임시 Chrome 155.0.8059.85.
- 실제 환경: localhost:8082 mock/개발 fixture, 390×844, 오늘 320×844·1024×844. 기존 사용자 profile과 운영 API는 사용하지 않음.
- 이번 작업: 감사·문서만 추가. 앱 소스 변경·커밋·푸시 없음. 발견 사항 VC-01–08은 [개선 기준](./docs/design/VISUAL_COHESION_REVIEW_2026-10-22.md)과 [로드맵](./docs/product/ROADMAP.md)에서 추적한다.
- 한계: native/dark/font scale/보조 기술/실제 API 전체 검증 미완료. 일부 보조 화면 내부는 이번 run 범위 밖이다.

---

# 10월 21일 Design QA — 첨부 원본의 흰 배경·목표 색상 레일

2026-10-21 · `479ae87` 이후 working tree · 아래 판정은 **기존 Task Today의 시각 보정과 공통 탐색** 범위다. 새 Goal 회차/Task 연결/주간 여정 전체 구현 판정과 구분한다. 이전 카드형 시안 연결은 참조 오류로 정정했고 아래 과거 판정은 당시 기록으로 보존한다.

- Source visual truth: [사용자가 첨부한 원본](./docs/design/goal-lanes-correction-2026-10-21/reference.png), 853×1844. 번호 대신 파일 자체를 고정했다.
- Implementation: [최종 실제 오늘](./docs/audits/goal-lanes-correction-2026-10-21/12-today-final-390.png), 390×844 light/mock Web, density 1.
- State: 두 목표·다섯 항목·완료 상태·영문 문구가 동일. 기존 D-Day/Task의 opt-in 개발 fixture이며 운영/새 Goal API 완료의 증거가 아니다.
- Full-view comparison: [최종 비교 보드](./docs/audits/goal-lanes-correction-2026-10-21/16-reference-comparison-final.png), 850×940. 원본을 비율 유지 논리 폭 390/높이 약 843으로 정규화하고 실제는 390×844로 비교했다.
- Focused evidence: [320px 수정 후](./docs/audits/goal-lanes-correction-2026-10-21/11-today-320-fixed.png), [430px](./docs/audits/goal-lanes-correction-2026-10-21/10-today-430.png), [탭 키보드 초점](./docs/audits/goal-lanes-correction-2026-10-21/13-keyboard-tab-focus.png). 원본 크기로 읽혀 별도 crop은 필요하지 않았다.
- Fonts: 목표 18/26, 항목 16/24, 메타 13/18, 탭 14/20. 원본 폰트 파일은 미확인, 기존 플랫폼 sans-serif 사용. 글자 획의 완전 일치는 아니다.
- Layout/colors: 카드/회색 바탕 제거, 흰 배경·4px 목표색 레일·원형 마커·넓은 추가 버튼·탭 밑줄. 기존 목표색을 보존해 sage가 원본보다 차분하며 체크 테두리는 대비를 높였다. 헤더는 기존 52 + native safe area를 유지하고 생성 이미지의 큰 상단 공백은 복제하지 않았다.
- Assets/copy: 기존 Feather/MCI/Ionicons/iOS SF Symbols 사용, 새 이미지/폰트 의존성 없음. 목표/항목/메타/‘할 일 추가’/네 탭 문구를 일치시켰다.
- Comparison history: 첫 비교의 큰 18px 본문을 16으로 줄이고 여분 행 간격 제거. 320px ‘돌아보기’ 잘림을 탭 여백 축소로 수정하고 재캡처했다.
- Primary interactions: 완료 유지/취소/재완료, 추가 메뉴→빠른 입력→닫기, 목표 메뉴 펼침/닫기, 계획→상세 왕복, Tab 초점 확인. 해당 최종 responsive tab의 console errors 0.
- Browser: 내장 surface 미제공으로 기존 Chrome 확장을 이어 사용. evaluate는 DOM 실측만 했으며 상태/데이터를 주입하지 않았다.
- Validation: `npm run validate` 113 suites / 589 tests passed, STG 1개 제외.
- Actionable P0/P1/P2 in this visual correction: none. 미완료 제품 흐름은 아래 별도 경계를 따른다.
- Remaining/limits: native safe area·font scale 1.5·dark·보조 기술·운영 API/실패·긴 목록 미검증. 폰트/아이콘 획 차이는 P3 시각 후속이다. 새 Goal 회차/연결/여정·오늘 작성 목적지·목표 메뉴의 특정 목표 자동 선택은 기존 로드맵의 미완료 기능이며 이번 판정에 포함하지 않는다.
- Detailed evidence: [구현 결정](./docs/design/goal-lanes-correction-2026-10-21/README.md), [실제 감사](./docs/audits/goal-lanes-correction-2026-10-21/README.md).

final result: passed

---

# 과거 Design QA — 잘못 연결한 카드형 시안

아래 원본 연결과 판정은 위 첨부 원본 기준으로 대체됐다. 현재 구현 기준으로 사용하지 않는다.

# 최신 Design QA — 목표 묶음 3번

`479ae87`로 첫 보정을 커밋한 뒤 [계획·상세의 디자인 확장과 실제 흐름](./docs/audits/plan-detail-surfaces-2026-10-21/README.md)을 추가 확인했다. 계획 320/390/430, 상세 320/390에서 빈 정보 축소·체크리스트 저장/취소·기록 펼침·날짜 변경과 상태 표시를 검토했고 `npm run validate` 584개 테스트가 통과했다. 이 국소 확장은 미커밋이다. 아래의 새 Goal 회차/완료 연결에 대한 전체 선택 시안 판정은 여전히 별도 미완료다.

2026-10-21 · `ddde85b` 이후 working tree. 현재 판정은 이 절을 우선하며 아래 과거 `passed`는 당시 변경에 대한 기록이다.

- Source visual truth: [선택한 3번 생성 이미지](./docs/design/soft-goal-surfaces-2026-10-21/selected-today.png), 853×1844.
- Implementation: [실제 오늘 화면](./docs/audits/soft-goal-surfaces-2026-10-21/15-today-final.png), 390×844, light/mock Web, density 1.
- Full-view comparison: [동일 논리 폭 비교 보드](./docs/audits/soft-goal-surfaces-2026-10-21/16-reference-comparison.png). Source 폭 390, 비율 유지 높이 약 843. Browser board 850×940.
- State: 선택 시안은 새 Goal 두 개와 완료 포함 5개 예시, 실제는 기존 mock D-Day/일정/일반 Task. 상태가 달라 전체 1:1 구현 완료 판정은 보류한다.
- Focused evidence: [하단 초점 확대 없이 읽을 수 있는 390px 캡처](./docs/audits/soft-goal-surfaces-2026-10-21/14-tab-focus-fixed.png), [320px 긴 제목](./docs/audits/soft-goal-surfaces-2026-10-21/08-today-320.png). 같은 입력의 전체 비교와 원본 크기 캡처에서 글자/행/탭을 확인했으며 별도 crop은 만들지 않았다.
- Fonts/layout/colors/assets/copy와 P1/P2 수정 이력: [상세 감사](./docs/audits/soft-goal-surfaces-2026-10-21/README.md).
- Fixed: 탭 label 잘림, 사각형 선택 배경, focus outline clipping, 오늘 scrollbar에 의한 폭 축소.
- Remaining P1: 새 Goal 회차와 완료 목록이 오늘에 연결되지 않아 선택 시안의 내용/상태 전체를 재현하지 못한다. 이번은 기존 목록의 시각 보정이며 이를 전체 선택안 구현 완료로 넘기지 않는다.
- Primary interactions: 상세/복귀, 추가 메뉴, 네 탭 이동, Tab 초점. Console errors: 0. Native/실제 API/오류·복구 상태는 미검증.
- Next: 디자인 우선으로 계획·상세·작성 구조를 보정하고, 새 Goal/완료 연결 후 동일 데이터 상태로 전체 시안을 다시 비교한다.

final result: blocked

---

# Task Category Navigation Design QA

## 2026-09-17 재로그인 이메일 유지

- [재로그인 이메일과 삭제 동작 감사](./docs/audits/login-email-prefill-2026-09-17/README.md)
- 등록 계정 세션 만료의 이메일 채움, 44px 삭제 버튼, 삭제 후 포커스 복귀와 최초 로그인 빈 상태를 390×844 Web 화면에서 확인했다.

## 2026-09-17 탭 상단 safe area

- [탭 상단 흰색 구간 원인과 수정 후 감사](./docs/audits/top-content-gap-2026-09-16/README.md)
- 오늘·달력·더보기의 중복 top safe area를 제거하고 콘텐츠 상단 간격을 16px로 통일했다. Web 390×844와 320×844에서 탭 이동, 콘텐츠, 빠른 기록과 하단 탭을 확인했다.

## 2026-09-16 로그인 상태별 문구

- [첫 로그인·세션 만료 문구 감사](./docs/audits/login-copy-2026-09-16/README.md)
- 첫 로그인에는 `로그인해요`, 등록 계정의 세션 만료에만 `다시 로그인해요`가 표시되는 것을 390×844 Web 화면에서 확인했다.

## 2026-09-14 하단 탭 보완

- [하단 탭 높이·safe area 검토와 실제 캡처](./docs/audits/bottom-tab-safe-area-2026-09-14/README.md)
- Web 320/390/430 화면과 탭 이동 확인, 전체 validate 통과. 내장 브라우저가 제공되지 않아 앞선 감사의 Chrome 연결을 이어 사용했다. Android·iOS 홈 제스처 영역과 실제 글자 배율 검증은 새 설치 빌드에서 필요하다.

final result: passed

## 2026-09-21 Task 작성 화면 안전한 복귀

- [직접 진입과 앱 내부 진입 복귀 감사](./docs/audits/task-form-safe-exit-2026-09-21/README.md)
- 작성 화면을 직접 열었을 때 뒤로가기와 취소가 Today로 이동하고, 앱 내부 진입은 기존 history로 돌아가는 것을 Web Chrome에서 확인했다.

final result: passed

## 2026-09-20 Task 작성 기본 정보 우선 노출

- [Task 작성 점진적 공개 검토와 실제 화면 감사](./docs/audits/task-form-progressive-disclosure-2026-09-20/README.md)
- 새 일정과 새 아이디어의 선택 정보를 기본 접힘으로 바꾸고, 유형별 제목 예시와 44px 추가 정보·선택 행동을 적용했다.
- Web Chrome의 390×844와 320×844에서 일정 기본·펼침, 아이디어 기본 상태와 접근성 tree를 확인했다.

final result: passed

## 2026-09-18 Today 하단 작성 진입·브랜드 크기

- Source visual truth: [`docs/audits/today-capture-dock-2026-09-18/reference-before-390x844.jpg`](./docs/audits/today-capture-dock-2026-09-18/reference-before-390x844.jpg)와 사용자의 배치 수정 지시
- Implementation screenshot: [`docs/audits/today-capture-dock-2026-09-18/01-today-dock-390x844.jpg`](./docs/audits/today-capture-dock-2026-09-18/01-today-dock-390x844.jpg)
- Viewport and normalization: source와 implementation 모두 390×844 CSS pixels, density 1
- State: light theme, mock API, 신규 게스트 빈 상태
- Full-view evidence: [`05-comparison.png`](./docs/audits/today-capture-dock-2026-09-18/05-comparison.png)
- Focused evidence: 320px dock·composer와 390px drawer는 audit의 `02`, `03`, `04` 캡처로 확인했다. 글자와 control이 원본 크기에서 읽혀 별도 crop은 만들지 않았다.
- Typography: 독립된 `오늘` display text를 제거하고 header wordmark는 title, drawer wordmark는 display scale로 올렸다.
- Spacing: 작성 진입은 하단 tab 위에 고정하고 scroll content에 144px bottom padding을 제공한다.
- Colors: 기존 surface, border, amber, sage, blue token을 그대로 사용한다.
- Assets: 기존 Material Community Icons와 `SymbolView`만 사용하며 새 raster·SVG asset은 없다.
- Copy: 상단 `오늘`을 제거하고 onboarding 안내를 `화면 아래에서`로 수정했다. 하단 tab과 `오늘 할 일`은 navigation·section 이름으로 유지한다.
- Primary interactions: 일정·아이디어 작성 이동, 할 일 composer open/close, drawer open/close를 확인했다.
- Browser console errors: zero. 기존 React Native Web `shadow*` deprecation warning은 이 변경 밖에 남아 있다.
- Actionable P0/P1/P2: none.
- Remaining P3/device checks: native safe area·keyboard, font scale 1.5, dark theme, screen readers, 긴 목록의 마지막 row.

Comparison history:

1. 이전 구현은 작성 진입이 첫 viewport 상단에 있었다.
2. 작성 진입을 하단 dock으로 이동하고 상단 display text를 제거했다.
3. 390×844와 320×844에서 label, tab, composer, drawer를 다시 캡처해 겹침이 없음을 확인했다.

final result: passed

## Comparison target

- Source visual truth: [`docs/audits/task-categories-2026-09-06/reference-selected-390x844.png`](./docs/audits/task-categories-2026-09-06/reference-selected-390x844.png)
- Implementation: `src/components/navigation/planner-drawer.tsx`
- Implementation screenshot: [`docs/audits/task-categories-2026-09-06/02-expanded-populated-390x844.png`](./docs/audits/task-categories-2026-09-06/02-expanded-populated-390x844.png)
- State: light theme, category drawer expanded, four personal Tasks across three named categories

## Normalization

- Generated source pixels: 853×1844, mechanically normalized to 390×844 for comparison.
- Implementation pixels and CSS viewport: 390×844, device scale factor 1.
- Browser: Chrome with the selected 390×844 viewport.

## Findings

- No actionable P0, P1, or P2 visual mismatch remains.
- Typography intentionally uses the established Dooit `AppText` scale instead of the generated source's oversized type. The parent row, secondary total and nested labels preserve the same hierarchy at the existing drawer density.
- Layout keeps the selected order `오늘 → 달력 → 카테고리 → 기록함 → 오래 미룬 일 → 완료 기록`. The nested list uses a thin guide, 48px rows and right-aligned counts without badges.
- Colors use existing surface, border, primary-soft and text tokens. The category section adds no arbitrary category colors or shadows.
- The folder and disclosure icons use the existing Material Community Icons family. There are no raster placeholders or custom SVG substitutes.
- Copy is limited to the API-provided display name and `taskCount`; Workspace Tasks and unsupported management actions are not shown.

## Focused interaction evidence

- Collapsed state: `00-collapsed-390x844.png`.
- Empty category state: `01-expanded-390x844.png`.
- Populated expanded state: `02-expanded-populated-390x844.png`.
- Named category result: `03-category-results-390x844.png`.
- A separate crop was unnecessary because all category labels, counts, guide, icon and disclosure states are legible in the original 390px capture.

## Comparison history

1. The first populated capture was taken before the Chrome viewport override was restored and was discarded.
2. The viewport was reset to 390×844, the same expanded state was recaptured, and the source and implementation were opened together for comparison.
3. The named `업무` category closed the drawer and opened `/search?browse=categories&category=업무` with two exact-match results. The result-description Korean particle was then replaced with the neutral `기준으로` wording.
4. Final browser console errors: zero.

## Residual contract gap

- `GET /api/v1/tasks/search` cannot currently express `category IS NULL`. `미분류` count is shown from the summary API but its navigation row remains disabled until the backend adds an explicit uncategorized filter.

## Residual device gaps

- 320dp and 430dp, font scale 1.5, dark theme
- Android TalkBack, iOS VoiceOver and native drawer gesture/back behavior
- production API latency, category changes while the drawer is open and offline recovery

## 2026-09-18 Today 유형별 작성 진입

- Source visual truth: [`docs/audits/today-capture-entry-2026-09-18/reference-selected.png`](./docs/audits/today-capture-entry-2026-09-18/reference-selected.png)
- Implementation screenshot: [`docs/audits/today-capture-entry-2026-09-18/01-today-empty-390x844.jpg`](./docs/audits/today-capture-entry-2026-09-18/01-today-empty-390x844.jpg)
- Viewport and normalization: generated source 853×1844, mechanically normalized to 390×844; implementation 390×844 CSS pixels at density 1
- State: light theme, mock API, 신규 게스트 빈 상태
- Full-view evidence: [`04-comparison-full.png`](./docs/audits/today-capture-entry-2026-09-18/04-comparison-full.png)
- Focused header evidence: [`05-comparison-header.png`](./docs/audits/today-capture-entry-2026-09-18/05-comparison-header.png)
- Interaction evidence: 일정은 오늘 날짜가 선택된 `새 일정`, 할 일은 기존 composer, 아이디어는 `새 아이디어`로 진입했다.
- Typography: existing `AppText` scale and weights preserve the selected hierarchy without adding a font dependency.
- Spacing: 320px first pass에서 `아이디어`가 잘려 아이콘, gap, padding과 label size를 줄인 뒤 전체 label을 재확인했다.
- Colors: existing highlight amber, sage and blue tokens map to the three types. Final idle borders blend into `surfaceMuted`.
- Assets: `SymbolView` icons only; no generated runtime asset, placeholder, custom SVG or CSS drawing.
- Copy: recommendation copy and `시작하기` were omitted as requested. Date, `오늘`, `무엇을 남길까요?` and the three type labels remain.
- State difference: source has populated lists while implementation evidence is the mock guest empty state. The focused header is state-equivalent; existing list and empty components were intentionally preserved.
- Browser console errors: zero. Existing React Native Web `shadow*` deprecation warning remains outside this change.
- Remaining P3/device checks: dark theme, font scale 1.5, native Android/iOS and screen readers.

Comparison history:

1. 320px first capture found the `아이디어` label truncated.
2. Icon size, gap, horizontal padding and label size were reduced.
3. 320×844 and 390×844 captures confirmed all three labels and touch targets remain visible.

final result: passed

## 2026-10-18 빠른 기록 STG 연동

[코드·자료 사전 검토와 검증 기록](docs/design/QUICK_CAPTURE_STG_INTEGRATION_2026-10-18.md). Today의 TODO 선택을 저장 유형으로 전달하고 mock도 서버와 맞췄다. 기존 UI 구조와 디자인 토큰은 유지했다. 실제 모바일 client→STG 수용 예시는 통과했다. iab/Chrome 연결 불가로 새 화면 캡처·시각·키보드·보조 기술 감사는 보류이며 통과 판정하지 않는다. Android/iOS 실기기와 PRD 배포도 미확인이다.

# 달력 날짜별 일정 추가 후속 작업

2026-11-03 · 기존 [달력 흐름 감사](./docs/audits/calendar-flow-recheck-2026-11-02/README.md)의 후속 구현

- 범위: 선택 날짜 목록에 항목이 있을 때 공통 추가 행을 제공하고 빈 상태의 기존 동작과 같은 날짜·일정 유형을 전달한다. 달력 배치와 목록 구조는 유지한다.
- Web 전환 시 기존 버튼의 초점을 해제하고 새 일정 제목에 초점을 주도록 조정했다. 경고가 실제로 해소됐는지와 키보드·스크린 리더 사용성은 재확인이 필요하다.
- `npm run validate` 통과: 130 suites/701 tests, opt-in STG 1개 제외. Android/iOS/Web에 목록 행이 적용되며 초점 처리는 Web 한정이다.
- 후속으로 사용자 승인에 따라 로컬 Playwright와 Chrome mock Web 390×844에서 빈 날짜 추가 → 일정 저장 → 목록에서 다시 추가를 확인했다. 선택 날짜와 제목 입력 초점이 유지됐으며 이 흐름에서 기존 `aria-hidden` 경고는 재현되지 않았다. [실제 캡처와 좌표](./docs/audits/calendar-add-action-2026-11-03/README.md). 새 DOM 기하 검사 2행/5조작 통과. 320/430, 키보드·스크린 리더, Android/iOS 및 운영 API는 미확인이다.

## 2026-11-06 오늘 목표 묶음·추가 버튼

- Source: [사용자 선택 1번](./docs/design/today-soft-groups-2026-11-06/selected-reference.png)을 기준으로 사용자가 동의한 옅은 배경과 작은 추가 버튼을 반영한 [보정 시안](./docs/design/today-soft-groups-2026-11-06/refined-reference.png).
- Scope: 오늘의 목표별 배경과 추가 버튼, 그에 영향을 받는 긴 제목·키보드 초점. 시안의 전체 내비게이션 이름이나 일정의 완료 조작 변경은 포함하지 않는다.
- Implementation: [mock Web 화면](./docs/audits/today-soft-groups-2026-11-06/after-390.png), 390×844 CSS px, deviceScaleFactor 1. 원본 852×1846을 390×844로 축소한 [전체 비교](./docs/audits/today-soft-groups-2026-11-06/comparison-390.png)와 [목표 영역 확대 비교](./docs/audits/today-soft-groups-2026-11-06/comparison-detail-390.png)를 열어 확인했다.
- 상태 차이: 두 목표와 주요 항목은 일치한다. 실제 mock에는 시안이 생략한 설명과 완료 문구가 있으므로 그룹 높이가 다르다. 실제 데이터를 숨기지 않는다. 시안의 상단 여백은 과도한 여백을 줄이라는 기존 요청에 따라 재현하지 않았다.
- Typography: 공통 AppText/ItemCopy, 제목 16px·목표 18px 및 시스템 글꼴을 사용했다. 긴 글자 강제 절단을 제거하고 작은 화면에서 읽기를 확인했다. 이미지의 정확한 글꼴은 알 수 없다.
- Spacing/layout: 목표별 옅은 표면·색 레일, 버튼 오른쪽 정렬과 두 목표 그룹의 리듬을 확인했다. 320/390/430px 및 긴 내용의 기하 검사는 [감사 기록](./docs/audits/today-soft-groups-2026-11-06/README.md)에 있다.
- Colors/tokens: 기존 목표색과 낮은 투명도, 테마의 primary·textOnPrimary를 사용한다. 여섯 목표색의 밝은/어두운 토큰상 보조 텍스트 대비를 계산했다. 전체 플랫폼의 실제 색 대비를 증명하지 않는다.
- Assets: 기존 dooit 브랜드와 공통 아이콘을 사용한다. 생성된 시안은 이미지로서의 기준일 뿐 앱의 래스터 자산으로 넣지 않았다.
- Copy: 사용자 데이터와 기존 화면 문구를 보존한다. 순환 문구가 시안과 다를 수 있다.
- Interaction: 추가 메뉴 열기/닫기, Enter·Tab·Escape와 초점 복귀, 완료·완료 취소를 확인했다. mock 페이지 오류는 확인되지 않았다.
- 비교 및 수정: 첫 구현을 캡처하고 메뉴를 클릭했을 때 불필요한 검은 포커스 경계가 보이는 것을 확인해 키보드에만 보이는 ring으로 수정했다. 긴 제목의 두 줄 제한을 제거하고 추가 메뉴에 키보드 진입·Escape 복귀를 연결한 후 화면·동작을 다시 캡처했다.
- 범위 밖 차이: 시안의 ‘목표/기록’ 탭 명칭과 일정 앞 달력 아이콘은 각각 전역 내비게이션·완료 행동의 결정이 필요하므로 실제 앱에서는 기존 ‘계획/돌아보기’와 체크를 유지한다. 이 영역은 이번 단위의 시안 일치 판정에 포함하지 않는다. Android/iOS 실기기, 화면 읽기 도구, 글자 확대와 운영 API는 미확인이다.

final result: passed
