# v3 입력 패딩 V1 수정·자체 검증

2026-11-30 요청의 단일 수정 라운드이며, 재개 후 최종 관측은 2026-12-01 00시대(KST)까지 진행했다. 기존 독립 시각 검토의 `changes_requested / self_test=fail`은 보존한다. 이 문서는 구현자의 수정·자체 검사이며 독립 재검토 통과 판정이 아니다.

## 결함과 수정 범위

[승인 v3 HTML](../../design/repeat-plan-input-options-2026-11-21/spacing-refinement-2026-11-30/spacing-preview-v3.html)의 `.input`은 사방12px이다. 수정 전 실제390×844/light 입력은 상하8px·좌우12px였다([before PNG](./01-before-padding.png), [직접 DOM 측정](./01-before-dom.json)). 공용 `TextField`의 `paddingVertical: spacing[2]`와 폼의 `padding: spacing[3]`가 함께 적용되어 shorthand가 세로 기본값을 덮지 못했다.

이번 source 변경은 `src/features/goals/goal-plan-form.tsx`의 두 명시 속성뿐이다.

```diff
-    padding: spacing[3],
+    paddingVertical: spacing[3],
+    paddingHorizontal: spacing[3],
```

공용 TextField, 나머지 공통 요소, 값/저장/검증 로직은 이번 수정에서 바꾸지 않았다. 원래 source6개 중 이 파일만 이전 hash와 다르며 예약 밖 `app-icon.tsx`, `goal-overview.tsx`를 포함한 전체 경로·SHA256을 조율자에게 전달했다. 기존 시안·캡처·결과·정책·컨트롤러·날짜·lockfile은 보존했다.

## 원본과 현재 직접 비교

![수정된 정상390](./02-normal-390.png)

[원본07 PNG](../../design/repeat-plan-input-options-2026-11-21/spacing-refinement-2026-11-30/07-whole-sheet-gap0.png)의 `(20,48)`390×844 제품 영역과 실제 앱의 동일 조건을 비교했다. light/토익900점/영단어30개/매일·오늘부터/옵션접힘/키보드없음이며, 바깥 캡션·여백과 배경 목록 데이터는 제외한다. [최종 정상 복원 화면](./12-final-normal.png)에서도 같은 제품 상태를 확인했다.

| 차원      | 자체 관찰                                                                                                                                  |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| 테마·기준 | 흰 시트와 파란 CTA가 유지된다. 실제 저장 목표색 #3B82F6은 시안 예시 #1769E0과 사전 허용된 차이다.                                          |
| 위계      | 제목→목표 맥락→한 문장 입력→속성→추가 설정→CTA의 순서와 강조가 유지된다.                                                                   |
| 타이포    | 제목22/30, 목표14/20, 본문16/24의 크기·행간과 기존 글리프를 유지했다. 세로 위치 문제를 글꼴 차이로 처리하지 않았다.                        |
| 간격·밀도 | 입력 사방12px를 직접 읽었다. 정상 입력72px, 속성64/64px, disclosure48px, 외부 gap0, CTA48px 유지. 문장이 위로 치우쳤던4px 차이가 해소됐다. |
| 정렬      | 별도 icon/label/value/chevron과12px gap을 유지했다. 실제 날짜 bottom과 disclosure top이 같으며 반복·시작일 우측 정렬은 변하지 않았다.      |
| 일관성    | 이 폼의 명시 padding만 수정했다. 다른 TextField와 Task/DetailSheet 기본값·공용 ARIA/focus 구현은 이전과 동일한 source다.                   |

전체1배([기준](./reference-full-actual.png)/[현재](./02-normal-390.png)), 전체2배([기준](./reference-full-2x.png)/[현재](./implementation-full-2x.png)), 상세1배([기준](./reference-detail-actual.png)/[현재](./implementation-detail-actual.png)), 상세2배([기준](./reference-detail-2x.png)/[현재](./implementation-detail-2x.png))를 직접 열어 대조했다. 상세 영역은 제품좌표 `(0,270)`390×395다. crop/확대본은 관찰용 파생 자료이며 원본과 native PNG를 변경하지 않았다. 공식 증거는 새 stage에서 캡처한 원본 PNG만 사용한다.

[최종 DOM](./12-final-normal-dom.json): field top381.203125/height72/padding12×4, sheet height590.796875(70%), 반복·시작일64, 날짜 bottom605.203125=disclosure top605.203125, CTA y746–794다. 기준 시트 top252와 실제253.203125의 비율 계산 차이는 유지되며, 이번 V1의8px는 허용 차이로 바꾸지 않았다.

## 실제 UI 재검사

- [320](./03-normal-320.png)·[430](./04-normal-430.png)·[390×480](./05-short.png): 사방12와72px 입력, 가로 넘침 없음, 고정 CTA 확인. 짧은 높이는96% 시트와 본문 스크롤을 사용한다.
- [빈 행동 오류](./06-empty-error.png): 입력 초점, `aria-invalid=true`, `aria-describedby` 연결을 확인했다. 설명 y227.203125–245.203125가 화면 안에 보인다.
- [날짜 오류](./07-date-error.png): 날짜 입력 초점과 오류 연결, 설명 y263.703125–281.703125를 확인했다. 설정 취소로 원래 날짜가 복원됐다. 설정이 열린 동안 측정되는 추가 공간은 설정 편집 영역이며 정상 상태의 외부 gap0과 구분한다.
- [추가 설정 최하단](./08-options-bottom.png): 390×480에서 마지막 입력으로 초점 이동과 본문 스크롤이 작동했다. 마지막 필드 y300.203125–350.203125, CTA y382–430으로 서로 가리지 않는다. 한 줄 옵션은 높이50px, 두 줄 최소 실천은74px이며 사방12px가 적용된다. 기본 행동은72px를 유지한다.
- 신규 저장→재열기→옵션 펼침에서 시작 상황/다음 행동이 보존되고 최소 실천은 빈 값이다([재열기](./10-reopened-options.png), [DOM](./10-reopened-options-dom.json)). Escape→계속 작성에서 입력 보존, 기존 계획의 긴 원문 편집→Escape→버리기에서 저장 없이 목록으로 닫히는 것도 확인했다. 버리기 후 원문 재열기 검증은 이전 검사 기록을 재사용했다.
- [긴 원문320](./11-long-action.png): 행동 필드는72px이고 내부 scrollHeight120/clientHeight70이다. 텍스트 전체는 값에 남아 있으며 본문 가로 넘침이 없다. 고정 multiline 영역 밖 문장은 내부 스크롤 범위다.
- 중간09 캡처는 모달 등장 전환 중 프레임이며 최종 증거 목록에서 제외했다. 재열기 옵션은10의 안정 상태로 다시 확인했다.

이전 공유 Task 폼/84% 상세 모달, 기존 이름·최소 실천 수정, 요일 오류, stale/pending 및 dark 검사는 원래 구현자·독립 검토 기록을 재사용했다. 이번에는 공유 source를 변경하지 않았다. 기존 P3 요일취소 오류 잔류는 여전히 별도 비차단 관찰이며 해결했다고 주장하지 않는다. 실기기/OS 키보드/글자확대1.5/실API 동시성은 미확인이다.

## 검사와 증거 처리

- 직접 실행: `EXPO_NO_TELEMETRY=1 npm run validate`. type/lint/format/doc links는 통과했으나 canonical screenshot40일/허용30일 만료로 실패했다. 이 실행은 11월30일23:55경이며 날짜를 조작하지 않았다. 전체 validate 및 출시 완료를 pass로 보고하지 않는다.
- 직접 실행: goal-plan-form-values와 modal-isolation의 관련2 suites/19 tests 통과. 스타일을 복사한 테스트는 추가하지 않았다.
- 재사용: 이전 전체131 suites/714 tests pass(기존 integration1 skip), 이전 release-static pass. 이번 두 스타일 속성 변경으로 전체 검사를 무의미하게 반복하지 않았다.
- 직접 실행: 새 DOM으로 `check:ui-layout` [390](./layout-390.json)/[320](./layout-320.json)/[430](./layout-430.json) 각3행·6조작, [짧은 높이](./layout-short.json) 화면 내2행·5조작 통과. 아래 disclosure/옵션은 별도 실제 초점·스크롤 검사로 확인했다. 기하 통과는 직접 시각 대조를 대체하지 않는다.
- 새 source/docs 포맷·문서 링크·diff 검사를 수행했다. 공식 screenshot stdout wrapper, 실행id/page/native 경로와 복사본 SHA256은 새 `frontend-fix-capture-manifest.json`으로 전달한다. 공통 캡처 검사는 메타데이터·바이트 대응 검사이며 미감 판정이 아니다.

공통·모바일 지침과 이미 확인한 frontend 역할/설치 스킬을 재사용했다. 새 역할·helper·엔진·설치·모델·전역 설정은 만들지 않았다. 기존 IAB host unavailable/허용 Orca fallback 근거를 재사용해 같은 앱 탭과 mock 서버를 이용했다. 기본 데스크톱 Web viewport/DPR1, 탭의 light만 사용했으며 hidden state/API/token/inert 주입은 없다. 중간 사용량 한도에 따른 자동 승인 검토 실패 후 사용자의 충전·재개 지시로 같은 task/stage를 계속했다.

mock8091/PID63817/keep-open terminal 소유권은 원래 `server.json`대로 조율자에게 유지한다. 최종 탭은390×844/light 정상 작성 상태다. 조율자가 후속 독립 시각·기능 검토를 끝낸 뒤 서버를 종료한다.
