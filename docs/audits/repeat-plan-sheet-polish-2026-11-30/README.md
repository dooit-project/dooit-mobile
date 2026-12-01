# 반복 작성 시트 v3·0px 구현과 자체 비교

2026-11-30. 모바일 기준 커밋 `3f04a79` 이후의 새 보정 단위다. 프론트엔드 구현자의 자체 검사이며 독립 시각·기능 검토나 실기기 완료 판정은 아니다.

이번 단위: 승인된 선택2/v3 작성 시트의 위계·간격 보정.
원본: [v3 HTML](../../design/repeat-plan-input-options-2026-11-21/spacing-refinement-2026-11-30/spacing-preview-v3.html), [07 기준 PNG](../../design/repeat-plan-input-options-2026-11-21/spacing-refinement-2026-11-30/07-whole-sheet-gap0.png), [수용 범위](../../design/repeat-plan-input-options-2026-11-21/spacing-refinement-2026-11-30/IMPLEMENTATION_ACCEPTANCE.md).
유지: 한 문장·선택 최소 실천, 기존 이름/원문/스케줄·저장·취소·버리기·오류·stale/pending 계약.
변경: 제목/목표색 맥락, 별도 속성 요소, 64/64/48px 행과 0px 외부 간격, 이 인스턴스의 70% 높이와 48px CTA.
범위 밖: 백엔드·실DB·테마 설정·다른 시트 기본값·정책·기존 시안·커밋·푸시·배포.
완료 조건: 실제 mock Web의 같은 조건 비교, 관련 동작·공유 회귀·필수 검사와 한계 기록.

## 최종 실제 화면

![현재 light390](./23-final-normal-390.png)

기준 PNG의 제품 영역은 `(20,48)`에서 시작하는 390×844다. 바깥 안내·여백과 배경 목록 데이터는 비교에서 제외했다. 실제 앱은 `http://localhost:8091/plan`, light, 토익 900점 받기, 영단어 30개 외우기, 매일/오늘부터, 추가 설정 접힘, 키보드 없음이다. 원본과 현재 화면을 전체/상세·실제 크기/2배 확대에서 직접 확인했다. 확대용 파생 파일은 임시 폴더에만 만들었고 제출 PNG와 native 원본은 변환하지 않았다.

| 차원      | 직접 관찰과 차이                                                                                                                                      |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| 테마/기준 | 흰 시트와 `#1769E0` CTA. 목표 점은 저장된 블루 `#3B82F6`이며 시안의 예시 파란 점과 차이가 허용된다. 틸 선택도 긴 목표 화면에서 확인했다.              |
| 위계      | 22/30 semibold 제목, 14/20 목표 맥락, 16/24 입력, 13/18 보조 안내. 단일 입력과 하단 저장이 먼저 읽힌다.                                               |
| 타이포    | 기존 플랫폼 sans와 AppText 토큰을 사용했다. 최종 확대 비교 후 화살표를 18px/16px 슬롯, 닫기를 24px로 맞췄다. 글리프의 중심이 행마다 떠 보이지 않는다. |
| 간격/밀도 | 입력72, 바깥20, 속성64/64, 펼치기48. 시작일 bottom과 추가 설정 top이 모두605.203125로 외부 간격0이다. CTA는 y746–794,48px다.                          |
| 정렬      | 별도 아이콘·라벨·값·chevron, 요소 gap12. 라벨 x56, 값 오른쪽342, 화살표 슬롯354–370이 두 행에서 일치한다. 문자열 공백 정렬을 제거했다.                |
| 일관성    | 기존 공통 요소를 재사용했다. shared DetailSheet 기본84%/96%, Task 속성 기본56px와 메뉴 아이콘20px, 접근성/초점 로직을 유지한다.                       |

기준 top252에 비해 실제 top253.203125, 높이590.796875로 정확히 화면의70%다. 약1.2px 차이는 시안의 정수 top과 앱의 비율 계산 차이다. 짧은 높이·추가 설정·설정 편집·기존 계획 수정에서는96%로 확장하고 본문을 스크롤한다. native 하단은 `max(safe-area,20)`을 적용하며 실제 기기 관측으로 주장하지 않는다.

최종 제출 이미지: [320](./26-final-normal-320.png), [430](./27-final-normal-430.png), [390×480](./28-final-short-390.png), [dark](./29-final-dark-390.png). dark는 기존 토큰의 별도 상태 확인이며 light 원본 일치 판정과 구분한다.

## 실제 동작과 검증 범위

- [before](./01-before-light-390.png)를 구현 전에 직접 캡처했다. 기존84% 시트, 작은 제목, 공백 정렬과 가운데 추가 설정을 확인했다.
- 정상320/390/430 및390×480에서 가로 넘침이 없다. 짧은 높이에서는 추가 설정이 본문 스크롤 아래에 있지만 초점·스크롤로 도달하며 CTA는 고정된다.
- [긴 목표·행동320](./16-long-goal-action-320.png): 목표는 줄바꿈, 행동은72px multiline 입력 내부에서 스크롤된다. 텍스트를 자르거나 저장값을 축약하지 않는다.
- [추가 설정 최하단](./21-current-expanded-short.png):390×480에서 마지막 입력으로 이동하고 저장 버튼에 접근했다.
- [빈 입력](./09-empty-error-short.png), [요일 미선택](./10-days-error-short.png), [날짜 오류](./11-date-error-short.png): 저장 시 해당 입력에 초점이 남고 `aria-invalid=true`와 `aria-describedby`가 실제 alert에 연결된다. 오류 설명은 화면 안에 나타났으며 수정 후 저장했다.
- 신규 저장 시 최소 실천을 비워 두고 재열기에서 빈 값임을 확인했다. 기존 수정에서 별도 이름·시작 상황·최소 실천을 저장하고 재열어 보존을 확인했다. 원문을 길게 바꾼 뒤 Escape→계속 작성은 내용을 유지하고, 버리기→재열기는 저장된 원문으로 복귀한다. 변경 없는 Escape는 확인 없이 닫힌다.
- 설정 변경 취소는 원래 요일/날짜를 복원한다. 기존 동작상 요일 오류 뒤 취소하면 오류 문구가 다음 텍스트 수정/제출까지 남는 현상을 관찰했다. 이 이벤트 처리 코드는 변경하지 않았으며 독립 검토에 알린다.
- [공유 Task 폼](./14-shared-task-form.png)의 알림/반복 행과 설정 진입·복귀, [Task 상세 모달](./15-shared-task-modal.png)의84% 높이(708.953125px), Escape 닫기·트리거 복귀를 확인했다.
- 저장 함수의 submitting ref, pending/blocked 잠금, stale snapshot 비교, builder의 name/action/nullable minimum/기존 값 매핑을 diff와 기존 테스트로 확인했다. 실제 API 실패·서버 동시 변경·중복 제출 타이밍을 브라우저에서 강제 주입하지 않았다.

최종 아이콘 크기 보정은 표시만 바꿨다. 위 상호작용과 공유 캡처는 그 이전 단계의 실행 기록으로 보존했고, 최종 snapshot 이미지에는23/26/27/28/29만 제출한다.02는 Fast Refresh 중 잘못 그려진 프레임,03은 값이 초기화된 중간 프레임이며 최종 비교 근거가 아니다. 나머지 중간 PNG도 작업 이력일 뿐 현재 버전 인증으로 사용하지 않는다.

## 검사 결과

- `npm run validate`: 최초 Expo telemetry의 sandbox 쓰기 오류 뒤 `EXPO_NO_TELEMETRY=1`로 재실행. 타입·lint·format·문서 링크 통과, canonical screenshot40일 만료(정책30일)로 중단. 기존 manifest/날짜를 수정하지 않았다. 따라서 전체 validate 통과로 표시하지 않는다.
- `npm test`:131 suites/714 tests 통과, 기존 실서버 통합1개 제외. safe-area 반영 후 관련3 suites/39 tests 재검사 통과. 마지막 아이콘 크기 보정 후 타입/lint와 실제 좌표·광학 비교 재검사 통과.
- `npm run check:release-static`: assets/APK/web fallback/quick capture 통과.
- `check:ui-layout`: [최종390](./layout-final-390.json), [320](./layout-final-320.json), [430](./layout-final-430.json), [short](./layout-final-short.json) 각각3행/6조작 통과. [긴 목표](./layout-long-320.json), [공유 폼](./layout-task-form.json), [공유 모달](./layout-task-modal.json)도 통과했다. [정상 DOM 세부](./normal-dom.json)에0px·폰트·행·CTA 측정을 남겼다. 자동 기하 검사는 미감 판정을 대신하지 않는다.
- 새 source/docs 포맷을 확인하고 `git diff --check`를 수행했다. 불필요한 스타일 미러 테스트는 추가하지 않았다.

## 적용 방법과 한계

공통 frontend 역할 문서와 ai-role-frontend를 읽고 `skill_catalog.py select --role frontend --tag web --tag react-native --tag expo`로 설치 후보를 확인했다. React Native skills `1a2c79d`의 공통 UI/StyleSheet/텍스트·safe-area 원칙, frontend-design `2c5958e` pilot의 승인 기준 우선·위계·직접 캡처 비평, Impeccable `c4cd192`의 polish 문서를 reference-only로 참고했다. 엔진/context launcher/live/hook/설치/추가 위임은 실행하지 않았다. Product Design 전용 플러그인은 이번 세션에 제공되지 않아 실행했다고 주장하지 않는다. 외부 modal 패턴은 [기존 검토의 W3C 근거](../../design/repeat-plan-input-options-2026-11-21/README.md)를 재사용했다.

기본 IAB는 직전 시안 작업의 host unavailable 기록을 재사용해 승인된 Orca fallback을 사용했다. Orca CLI1.4.284의 현재 guide를 읽고 실제 앱 탭을 URL/인벤토리로 확인했다. 정적 시안 탭은 앱 캡처로 사용하지 않았다. viewport는 CSS pixels/scale1, mobile emulation 없는 데스크톱 Web이며 OS 테마는 바꾸지 않았다. Fast Refresh/페이지 이동 후 viewport를 다시 적용했고 pointer 무반응 때 focus+Enter로 조작했다. 합성값만 UI에 입력했다.

실기기·OS 키보드·native 글자확대1.5·운영 API는 미확인이다. 자동 기하·mock 동작·소스 계약 확인을 실기기/연동 완료로 확대하지 않는다. 서버8091은 이 worker가 띄운 mock Expo이며 인계용으로 유지했다. 정확한 PID·terminal·로그·종료 명령과 캡처 원문 영수증/해시, stage 결과는 조율자의 지정 비공개 폴더에 있다. 최종 종료는 조율자 담당이다.

실제 source 변경은 `goal-plan-form`, `goal-plan-list`, `goal-overview`, `task-form-property-row`, `detail-sheet`, `app-icon`의6개다. 예약9파일 밖의 `goal-overview.tsx`와 `app-icon.tsx`를 포함한 전체 경로·SHA256을 비공개 보고서에 별도로 전달한다. 기존 `design-qa.md`와 시안 폴더의 조율자 변경은 보존했다.
