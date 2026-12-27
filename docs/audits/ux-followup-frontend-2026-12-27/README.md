# 오늘의 체크 표시와 목표 기록 상세 재검사

대상은 `e42ba5d0b38a94e8faa4ae364d392f479cf69b91` 위의 기존 미커밋 작업과 이번 수정이다. 12월 27~28일 KST에 Expo Web의 오프라인 mock을 등록 데모 계정으로 확인했다. 내장 브라우저 연결 호스트를 사용할 수 없어 승인된 Orca 전용 탭 하나를 썼다. 모바일 뷰포트는 320·390·430 × 844 CSS px, DPR 1이다.

## 선택한 기준과 실제 화면

[합의 v2](../../design/today-choice-compact-2026-12-01/v2/prototype-normal-390.png)와 [구현 지침](../../design/DESIGN_IMPLEMENTATION_GUIDE.md)을 유지했다. 12월 25일에 승인한 실제 앱 `02-reload.png`와 [첫 화면](01-master-390.png)을 같은 초기 데이터, light, 최상단, 메뉴 닫힘으로 대조했다. 순환 문구와 미완료 원 5개의 영역을 제외한 픽셀 차이는 0이다. 카드 순서와 레일, 첫 줄 체크의 중심, 생성 버튼, 네 탭의 위치가 유지됐다.

![오늘 기본 화면](01-master-390.png)

## 재현과 판정

- **미완료 원의 대비 부족을 수정했다.** 기존 light 목표·일반 카드에서 약 2.95·2.98이던 대비를 지역 색상 `#7B8797`로 각각 3.45·3.49, [바이올렛 카드](11-ready-390.png)에서 3.47로 확인했다. [비문자 대비 기준](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)을 적용했다. [dark 전환](02-live-dark-390.png)과 [light 복귀](03-live-light-390.png), [320](04-today-320.png)·[430](05-today-430.png), 새로고침한 [dark](06-cold-dark-390.png)·[light](07-cold-light-390.png)를 확인했다. 16px 일반 일정 제목은 light 17.06, dark 11.95였다. 완료색과 dark 원을 유지했다.
- **색상 키보드 선택 누락을 수정했다.** [기본 세이지](08-radio-initial-390.png)에서 Tab 진입 한 번, 방향키 네 방향 순환, Space·Enter·클릭 후 단일 선택과 초점, Tab 이탈·복귀를 [라디오 관례](https://www.w3.org/WAI/ARIA/apg/patterns/radio/)와 대조했다. [390](09-radio-390.png)과 [320 dark](10-radio-dark-320.png)의 44×44 조작 영역과 선택 테두리, 두 번째 줄로 넘어가는 틸, 이름 초안 보존을 확인했다. [서랍](29-drawer-390.png)에서 배경이 접근성 트리와 Tab 순서에서 빠지고 Escape 후 [메뉴 열기로 초점이 복귀했다](30-handoff-390.png).
- **같은 다음 행동도 평소 행동으로 확정되면 자동 설명을 접는다.** 기존 실제 mock 생성 및 상세 렌더링 검사로 동일한 다음 행동과 STANDARD 조합의 실패를 재현하고 다시 통과시켰다. 오늘에서 다음 행동이 있는 회차를 바로 체크하면 [실천 내용 미확인](14-equal-390.png)으로 남는다. 이때는 [320에서도](15-equal-320.png) 예정과 원문을 보존한다. 완료 취소 후 합성 계획의 다음 행동을 비우고 [오늘에서 체크](16-book-done-390.png) → [돌아보기](17-book-week-390.png) → [기록 선택](18-book-390.png) 세 번으로 도달했다. 12월 28일 월요일 기록이 ‘매일 책 읽기’로 분류되고 제목은 한 번 보인다. 한 번 더 누르면 [저장된 설명](19-book-open-390.png)이 보인다. [완료 취소](20-week-undo-390.png) 후 기존 두 기록이 유지됐다.
- **긴 자동 설명의 반복을 수정했다.** [294자 행동](21-long-pending-390.png)에 최소 ‘한 쪽 읽기’를 설정하고 평소 행동으로 완료했다. [주간](22-long-week-390.png)과 [390](23-long-390.png)·[320](24-long-320.png)·[430](25-long-430.png) 상세에서 전체 제목이 한 번 보였다. [최소 실천](26-long-min-390.png)은 기본 표시하고 펼치면 [light](27-long-open-390.png)·[dark](28-long-dark-390.png)에서 255 UTF-16 단위로 저장된 원문도 보였다. 서로 다른 행동, 개인 메모와 오류는 접지 않는다. 두 합성 회차는 모두 완료를 취소했다.

![완료한 독서 행동과 설명 펼치기](18-book-390.png)

## 방법과 한계

Product Design index와 audit, Web Design Guidelines의 [공식 점검 항목](https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md), React Native·Expo의 기존 토큰과 조작 영역, break-ui의 긴 문구·경계 상태를 적용했다. 기존 승인안의 네 국소 문제를 다뤘다. 상태별 같은 이름의 JSON을 `npm run check:ui-layout -- docs/audits/ux-followup-frontend-2026-12-27/*.json`으로 검사했다. 30개 화면의 표시된 185행과 281개 조작 영역이 통과했다. 전 화면을 원본 크기로 보고 기본 화면, 좁은 폼, 짧고 긴 상세와 펼친 원문을 2배로 확대해 확인했다. 확대는 캡처 관찰로 한정했다.

범위 안에 남은 높은 심각도 문제는 관측되지 않았다. 긴 완료 문장은 기존 취소선 때문에 밀도가 높고, 연말 주간 날짜는 430에서 두 줄로 나뉜다. 이 두 가독성 항목은 낮은 우선순위로 남긴다. 기본 글자 크기의 Web 검증이며 실기기, OS 글자 확대, 스크린 리더 음성, 실 API는 확인하지 않았다. 독립 시각·기능 검토는 별도 단계다.
