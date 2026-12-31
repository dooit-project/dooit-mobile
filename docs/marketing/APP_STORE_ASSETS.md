# 마켓·소개 이미지 준비 문서

Dooit Mobile을 앱 마켓, 소개 페이지, 발표 자료에 보여주기 위한 이미지와 문구 초안이다. 실제 스토어 제출 전에는 Google Play와 App Store의 최신 이미지 규격을 별도로 확인한다.

현재 상태:

- 마켓 이미지 구성과 문구 초안은 최신 Today, Calendar, Search, Completed 흐름을 기준으로 정리되어 있다.
- `docs/screenshots/`에 mock Web 390×844 기준 원본 화면 캡처를 생성했다.
- 원본 화면의 최신 촬영일은 **2026-12-31**이며 상세 기준은 [`screenshots/README.md`](../screenshots/README.md)에 기록한다.
- 실제 `01_today.png` 같은 마켓용 편집 이미지 파일을 1080×1920 PNG로 생성했다.
- 편집본은 `docs/marketing/marketing-frame.html` 템플릿에서 다시 렌더링할 수 있다.
- 편집본 5장은 **2026-12-31**에 같은 날 촬영한 원본으로 다시 만들었다. 실제 마켓 제출은 별도다.
- 2026-08-01 기준 공식 문서 확인 결과, 현재 1080×1920 편집본은 Google Play phone screenshot 초안으로 사용할 수 있지만 App Store Connect 제출용 최종 이미지는 Apple의 기기별 screenshot size로 별도 export해야 한다.

## 기본 메시지

한 줄 설명:

> 오늘 할 일과 일정을 한 화면에서 정리하고, 끝낸 일을 날짜별로 되돌아보는 모바일 플래너

핵심 가치:

- 오늘 실제로 할 일을 먼저 보여준다.
- 일정과 Task를 구분해 혼란을 줄인다.
- 생각난 일을 빠르게 기록하고 나중에 정리한다.
- 완료한 일을 날짜별 기록으로 남긴다.
- Calendar에서 하루 일정과 여러 날 일정을 함께 확인한다.

## 이미지 세트 초안

```text
docs/marketing/
  01_today.png
  02_quick_capture.png
  03_calendar.png
  04_search.png
  05_completed.png
  marketing-frame.html
```

## 1. Today

이미지 파일: `docs/marketing/01_today.png`

카피:

> 오늘 할 일과 일정을 한눈에

보조 문구:

> 목표에 연결한 일부터 오늘 일정까지 한곳에서 확인하세요.

보여줄 화면:

- Today
- 일정 section
- 오늘 할 일 section
- 빠른 기록 버튼 또는 composer

## 2. 빠른 기록

이미지 파일: `docs/marketing/02_quick_capture.png`

카피:

> 생각난 일은 바로 기록

보조 문구:

> 생각난 일을 바로 적고, 날짜가 정해지면 일정으로 바꾸세요.

보여줄 화면:

- 하단 빠른 기록 composer
- 입력창
- 추가 버튼

## 3. Calendar

이미지 파일: `docs/marketing/03_calendar.png`

카피:

> 앞뒤 일정도 깔끔하게

보조 문구:

> 하루 일정과 여러 날에 걸친 일정을 함께 확인하세요.

보여줄 화면:

- 월간 달력
- 하루 일정 label
- 여러 날 일정 bar

## 4. Search

이미지 파일: `docs/marketing/04_search.png`

카피:

> 지난 기록도 빠르게 검색

보조 문구:

> 검색어와 필터로 할 일, 일정, 완료한 기록을 다시 찾아보세요.

보여줄 화면:

- 검색 input
- filter chip
- 검색 결과 row

## 5. Completed

이미지 파일: `docs/marketing/05_completed.png`

카피:

> 끝낸 일을 날짜별 기록으로

보조 문구:

> 날짜를 골라 그날 끝낸 일을 다시 확인하세요.

보여줄 화면:

- Completed
- 날짜별 완료 count
- 완료 Task list

## 이미지 제작 기준

- 실제 화면 캡처를 기반으로 한다.
- mock 데이터만 사용하고 실제 개인정보를 넣지 않는다.
- 문구는 한 이미지에 1개 핵심 메시지만 사용한다.
- 배경은 앱의 warm paper tone 또는 중립 배경을 사용한다.
- 스토어 규격 이미지를 만들기 전 원본 캡처와 편집본을 분리한다.
- 편집본을 export할 때 이 문서에 export 날짜와 사용한 원본 촬영일을 함께 기록한다.

## 스토어 규격 기준

2026-08-01 확인한 공식 문서 기준:

- Google Play phone screenshot: PNG 또는 JPEG, 지원 기기 유형별 최대 8장, portrait는 9:16 비율, 해상도는 1,080px 이상 범위를 사용한다. 현재 1080×1920 편집본은 이 기준의 초안으로 적합하다.
- Google Play feature graphic: PNG 또는 JPEG, 1024×500 별도 asset이 필요하다.
- App Store Connect iPhone screenshot: PNG/JPG/JPEG, alpha channel 불가, 기기 그룹별 지정 크기가 필요하다. 예: 6.9형 1260×2736 또는 1290×2796 또는 1320×2868, 6.5형 1284×2778 또는 1242×2688, 6.1형 1170×2532 또는 1125×2436 또는 1080×2340.
- App Store는 최소 1장, 최대 10장의 screenshot을 업로드할 수 있고, 가장 높은 해상도 screenshot이 작은 기기 크기로 자동 scale될 수 있다.

공식 문서:

- [Google Play preview assets](https://support.google.com/googleplay/android-developer/answer/9866151)
- [Apple App Store Connect screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/)
- [Apple upload app previews and screenshots](https://developer.apple.com/help/app-store-connect/manage-app-information/upload-app-previews-and-screenshots/)

권장 원본 구조:

```text
docs/screenshots/       # 실제 앱 캡처
docs/marketing/         # 문구와 배경을 얹은 소개 이미지
```

## 실제 제작 전 확인

- [x] 앱 화면이 mock smoke test를 통과했다.
- [x] 캡처에 실제 개인정보가 없다.
- [x] light theme 기준 이미지가 준비됐다.
- [ ] 필요 시 dark theme 이미지를 별도 준비한다.
- [x] Google Play, App Store 이미지 규격을 최신 공식 문서 기준으로 확인했다.
- [ ] App Store Connect용 6.9형 또는 6.5형 iPhone screenshot 크기로 최종 export한다.
- [ ] Google Play feature graphic 1024×500을 별도로 만든다.
