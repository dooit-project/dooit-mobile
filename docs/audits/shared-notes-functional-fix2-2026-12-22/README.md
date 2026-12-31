# 공유 노트 최종 독립 기능 검증

원래 entry F1~F6, 승인된 refined-inline 방향, backend 기술 계약, 최초 V1/V2 실패를 기준으로 판정한다. 구현자·디자이너의 pass 문장은 판정 근거로 사용하지 않는다.

| 기준 | 독립 판정 조건                                                                                                                                     | 확인 방식                                                                                                      |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| F1   | 기존 Workspace 안 네 탭·평평한 목록·하나만 펼침·독립 제목/44px 화살표·메모 화살표 없음과 고정 세 노트 상태                                         | 현재 실제 mock 정상 및 조작 직접 관찰, 변경 없는 경계 캡처와 소스 대조 후 재사용                               |
| F2   | 날짜 없는 제목만 생성과 본문/항목/checked/편집/삭제, 원문 보존, 실제 필드 오류, 취소·버리기와 초점 복귀                                            | 실제 앱의 별도 폐기용 노트 직접 CRUD/초안 조작, 렌더 테스트, 한도·ID·순서는 API/mock 검사                      |
| F3   | 서버 현재 ACTIVE 권한과 account/workspace별 격리, 늦은 성공·실패·취소가 현재 UI/cache에 영향을 주지 않음, 409/응답 불명 후 재조회와 별도 명시 행동 | production hook + real QueryClient 기존 테스트 직접 실행, API/소스 대조, 제어 renderer는 표시·행동만 확인      |
| F4   | 정확한 6 route/타입·버전·no-op·범위·정리, 이중 쓰기와 자동 replay 없음, 실패 초안 보존                                                             | production API/mock/transport 직접 실행, V1 복구 전·중·후·명시 완료 직접 관찰                                  |
| F5   | 테스트가 실제 production 경계를 사용하고 실패를 구분함, 현재 소스에 validate가 바인딩됨, 실제 앱 smoke와 변경 부분 회귀                            | 관련 5 suites 직접 실행, 최종 validate846/1skip 원 로그·43 source binding 재사용, 공통 회귀는 변경·의존성 대조 |
| F6   | 32+11 source와 이전42/허용3 변경·backend508 보존, 공식 원본 캡처/receipt 일치, 권한·도구·환경·서버 소유권 경계                                     | 직접 hash/receipt 검사, 첫 현재 실제 캡처 exactset1 즉시 확인, 현재 결과는 별도 manifest                       |

V1은 320/390에서 안내와 복구 버튼이 읽을 수 있어야 하며 전·중·후 잠금·이름 있는 loading·명시 완료와 권한/서버 재시도가 성립해야 한다. V2는 일반 오류 안내가 한 번만 노출되고 유효 제목에 invalid/잘못된 설명이 없어야 하며, 실제 빈 제목/항목의 연결 오류·첫 오류 초점과 깊은 저장 실패 안내 도달·초안·명시 재시도가 유지되어야 한다.

8091은 실제 제품 mock 앱, 8092는 제품 컴포넌트에 선언적 controller를 전달하는 제어 renderer다. 후자를 production hook 또는 실제 서버 권한/지연의 관찰로 확대하지 않는다. Native/실기기/OS 키보드·스크린리더/live API/MySQL은 이 실행의 확인 범위 밖이다. 기존 증거를 재사용한 경우 촬영자·원래 시점·stage를 유지한다.

IAB inventory `browsers=[]`, browser host unavailable 및 직접 IAB 재연결 실패를 관찰해 프로젝트 허용 Orca embedded fallback을 사용한다. 공식 CLI fresh refs·일반 조작·읽기 전용 DOM/AX만 사용하며, 제품·테스트·기존 증거·Controller/Entry/guard는 수정하지 않는다.

## 최종 결과

전체 fail, F1/F2/F3/F4/F6 pass·F5 unverified다.직접 제품 실패는 없고 필수 실제 빈 목록 관찰의 native 원본 재사용 불가/현재 미관찰1건을 남겼다.관련5suites58tests와 새 기하14행27targets는 통과했다.원래 세 노트와 두 기존 서버/탭은 복원·보존했다.

최종 보고·정확결과·원문 영수증은 지정 W의 functional-report.md / functional-stage-result.json / functional-capture-manifest.json에 있다.

![복원한 실제 mock 앱](actual-stable-handoff-390.png)
