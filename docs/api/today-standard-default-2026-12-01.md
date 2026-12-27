# 오늘 연결 Task의 평소 행동 기본값

현재·미래의 예정된 PENDING 회차 materialization에서 연결 Task 제목은
`snapshotNextAction ?? snapshotStandardActionText`이며 기존처럼 255자로 제한한다.
신규 생성과 재조회 동기화에 동일하게 적용한다. 최소 행동의 계획 원본·스냅샷·설명과
명시적 MINIMUM 검증은 보존하며 평소 행동을 최소 행동에 복제하지 않는다.
서버의 2026-12-01 계약과 제목 기본값을 맞춘 데이터 경로 변경이다.

`schedule`은 현재·미래 PENDING에만 호출된다. 과거·PRACTICED·RESTED에는
제목 동기화를 호출하지 않으며 complete/rest/reset/suspend 분기는 변경하지 않았다.
일반 Task 완료 UNKNOWN, 명시 STANDARD/MINIMUM, 취소·재개·버전 충돌 및
nextActionPatch 계약은 유지한다. 기존 mock의 schedule updatedAt 갱신과
reset 시 제목을 즉시 다시 계산하지 않는 동작은 이번에 확장하지 않았다.

자체 검사로 실제 mock API와 Task GET 경계 테스트 35개가 새로 통과했다.
추가 5개 사례는 최소 유무, 현재·미래 재동기화와 동일 ID, 긴 평소 행동 255자 제한,
짧고 긴 다음 행동 우선, 전체 스냅샷과 과거·실천·휴식 Task/결과 보존을 검사한다.
기존 테스트의 최소 행동 제목 기대값 한 곳은 새 서버 계약에 따라 평소 행동으로 바꿨다.
기존 결과·소유권·휴식·재개 회귀도 함께 실행했다.

기존 8091 mock 서버와 지정 Orca 탭을 재사용해 UI로 합성 목표 및 세 계획을 만들었다.
390×844, light에서 최소 없음 `최소없음 평소30개`, 최소 있음 `최소있음 평소30개`,
다음 행동 있음 `다음 복습부터`가 오늘 목록 제목으로 나타남을 DOM으로 확인했다.
기본 IAB host unavailable 기록을 재사용하고 허용된 Orca fallback을 사용했다.
서버 재시작이나 API·숨은 상태 주입은 하지 않았다. 이는 데이터 표시 smoke이며
독립 시각 감사·새 UI 품질 판정·실 API·native 검증이 아니다.

오늘 체크의 UNKNOWN 경로와 todayGoalMetadata의 제목 추론은 그대로다.
작은 행동 선택, 명시 결과 완료 연결, 다음 행동과 Task 상세·기록 일치는 후속
상호작용 단위에서 검증해야 한다. 이번 mock 정렬로 전체 오늘 기능 완료를 주장하지 않는다.
전체 validate와 독립 검증 결과는 별도 단계 보고에 기록한다.
