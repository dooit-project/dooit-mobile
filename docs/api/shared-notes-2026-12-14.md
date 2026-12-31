# 공유 노트 모바일 연결

2026-12-14 · 기존 Workspace에 날짜 없는 노트 탭을 추가한다. 서버의 [승인 계약](https://github.com/dooit-project/dooit-backend/blob/main/docs/contracts/shared-notes-2026-12-13.md)과 [구현 메모](https://github.com/dooit-project/dooit-backend/blob/main/docs/contracts/shared-notes-implementation-2026-12-13.md)를 소비한다. 실 API·DB·배포는 실행하지 않았다.

## 요청과 데이터

기준 경로는 `/api/v1/workspaces/{workspaceId}/notes`다. 기존 `ApiResponse`에서 추출한 data를 검사한다.

| 요청                                   | 입력                                                        | 반환           |
| -------------------------------------- | ----------------------------------------------------------- | -------------- |
| POST                                   | title, body?, items?: [{title}]                             | 전체 노트      |
| GET 목록                               | 없음                                                        | 전체 노트 배열 |
| GET /{noteId}                          | 없음                                                        | 전체 노트      |
| PUT /{noteId}                          | expectedVersion, title, body?, items: [{id?,title,checked}] | 전체 노트      |
| PATCH /{noteId}/items/{itemId}/checked | expectedVersion, checked                                    | 전체 노트      |
| DELETE /{noteId}                       | query expectedVersion, body 없음                            | null           |

제목만으로 생성할 수 있다. 길이는 trim 전 UTF-16 단위로 제목100·본문4000·항목 제목120, 항목100개까지다. 생성 항목은 모두 false, version은1이다. 본문은 plain text이고 비어 있으면 null이며 나머지 공백·줄바꿈은 보존한다. PUT의 body 생략/null은 삭제, items는 필수이며 제외 ID 삭제·ID 없는 항목 생성·배열 순서 저장을 뜻한다. 기존 ID와 checked를 편집 초안에 유지한다. 현재 버전의 같은 PUT/checked는 no-op, 오래된 버전은 같은 값이어도409다. Note와 항목은 Task·Today·달력에 저장하지 않는다.

새 DTO의 양의 safe integer ID/version, 문자열·bool·배열·순서와 scoped 응답을 런타임 검사한다. mock은 기존 계정·Workspace·멤버 helpers에 연결한 별도 router/store를 사용하며 여섯 경로, 현재 ACTIVE 권한, 오류 코드·원자적 입력 검증·삭제 정리를 재현한다. mock 데이터는 메모리 안의 검토 fixture이며 운영 기록이 아니다.

## 권한과 복구

ACTIVE OWNER/EDITOR는 편집 가능, VIEWER는 읽기 전용이다. 읽기와 쓰기 권한은 현재 서버 membership으로 판단한다. 요청 role을 신뢰하지 않는다. 미인증401, 쓰기 거절403, 비활성/외부 공간404/50001, 노트404/50003, 항목404/50004, 충돌409/50005, 빈 목록200/[]를 구분한다.

노트 전용 query key는 accountId+workspaceId 범위다. 권한 조회도 같은 범위를 사용하며 기존 다른 Workspace cache를 재설계하지 않았다. committed 화면의 owner ref를 API 전후·cancelQueries 전후·캐시 변경 전에 확인하고, 이전 범위의 읽기/쓰기 결과를 폐기한다. 범위 변경 시 작업을 취소하고 노트 cache를 제거한다. 권한 변경 시 표시 데이터를 숨기고 다시 읽는다. 401/403/404는 쓰기 UI와 로컬 노트 데이터를 숨긴다. 초안·선택 sheet는 범위 key로 격리한다.

쓰기에는 동기 중복 guard와 노트별 잠금을 사용하고, 사용자가 본 expectedVersion을 보낸다. mutation retry는 false이며 모든 노트 mutation은 기존 request-local `skipAuthRefresh:true`를 사용한다. notes POST를 멱등성/timeout replay 대상으로 추가하지 않았다. 다른 transport 정책은 그대로다.

409는 초안/체크 의도를 보존하고 목록을 재조회한다. 확인 전 재전송을 막고, 최신 내용을 본 뒤 사용자가 명시한 새 작업만 허용한다. 편집 초안에 새 version을 자동 삽입하지 않는다. timeout·network·해석 불가 응답·5xx는 commit 여부 불명으로 취급해 GET 성공과 명시 확인 전 쓰기를 막는다. POST 재작성에는 중복 생성 가능성을 표시한다. 일반 입력 실패는 원문을 보존하고 명시 재시도를 제공한다.

## 화면과 검증

[선택된 보정](../design/shared-notes-2026-12-13/refined-inline.png)과 기존 토큰/공통 UI를 사용한다. 일정 기본 선택과 기존 일정·D-Day·멤버 흐름을 유지한다. 노트에서만 compact capability를 표시하고, 제목 상세 보기와 별도44px 펼침을 분리한다. 메모는 펼침 화살표가 없다. 체크는 explicit checked이며 Native role/state와 Web ARIA를 함께 선언한다.

기존 DetailSheet/TextField/ConfirmDialog를 수정 없이 재사용한다. 제목 입력, 선택 본문·항목, dirty 닫기·계속 작성·버리기·원복 닫기, 첫 오류 초점/설명 연결과 trigger 복귀를 검사한다. 공유 UI·theme·global navigation·auth-global·새 의존성은 변경하지 않았다.

모의 앱에서 작성과 편집, 항목 체크와 삭제를 확인했다. 생산 hook+real QueryClient의 지연 owner/workspace·권한/충돌/불명 응답·중복 검사와 실제 브라우저 smoke는 별도 근거다. Native 실기기·OS 키보드·스크린리더·글자 확대·live API는 미검증이다. 이후 [기능 검토](../audits/shared-notes-functional-fix2-2026-12-22/README.md)에서 빠진 빈 목록은 별도 모의 공간에서 추가 폼을 열고 입력 없이 취소해 빈 상태 복귀를 확인했다.
