# 작성 시트 보정 프롬프트

도구: built-in ImageGen. 원본04와 실제 light 캡처를 실제 첨부했다. 첫 시안의 비율 오류를 두 번째 호출에서 보정했다.

## 첫 배치 검토

Use case: ui-mockup, selected-image refinement. Create ONE revised production-quality Dooit mobile repeat-plan creation sheet. This is a correction of the already SELECTED visual direction, not new alternatives. Logical viewport 390 x 844 portrait. Single full app screenshot, no device bezel, OS chrome, browser chrome, or multi-screen board. Current date 2026-11-30, do not display dates.

Attached reference FIRST: selected creation sheet 04, preserve its white/light design language, blue brand, simple flat surface, one action sentence, optional extras and bottom sheet. Attached reference SECOND: actual implementation in light mode; this is the BAD before-state showing cramped left-packed property rows and excess blank space. Preserve only the existing compact Dooit header and Plan goal context from that actual screen. Correct its visual defects.

Exact contents: compact header with blue wordmark "dooit" and small muted slogan "작은 행동이 자신감의 재료로"; dim Plan goal context "토익 900점 받기". Overlay a WHITE bottom sheet from about y230 through bottom edge. Keep handle and visible close X. No bottom navigation tabs inside/on top of sheet; all background tabs obscured.

Sheet design constraints:

- Title "반복할 일 추가" at left with real visual hierarchy: approximately 22px/30 semibold, not oversized illustration typography. Under it, a small blue goal-color dot and "토익 900점 받기" in muted 14px/20. Close icon at upper right with44px target and space.
- Main label "할 일"14px/20 above ONE softly tinted neutral textarea, sentence "영단어 30개 외우기" in16px/24; textarea height72px, full available width, subtle neutral border, no strong focus ring.
- Main field group separated from properties by24px.
- Repeat property row and start-date property row each64px with12–16px vertical breathing space. Three columns: familiar thin outline icon at LEFT, field label after12px gap, current value aligned RIGHT with a separate right chevron after12px. Use consistent alignment and ample separation. Labels16px medium; values14px regular/muted. NEVER pack label, value, chevron into one left-justified text string.
  Row1 exact left label "반복", right value "매일".
  Row2 exact left label "시작일", right value "오늘부터".
  Thin light-gray separator only between the two rows; no cards, heavy borders or shadows.
- Below properties,24px separation then a LEFT aligned optional disclosure with down-chevron and exact label "추가 설정 · 선택". Do not center it. No minimum-action field visible while collapsed.
- Primary blue #1769E0 "추가하기" button near bottom, approximately48px height and20px horizontal insets; white medium16px text,10px radius. Place short muted13px note beneath if it fits: "반복과 시작일은 나중에도 바꿀 수 있어요."
- Balance sheet height to content and bottom CTA. Preserve natural20px outer gutters and24px section grouping. No huge empty300px zone between disclosure and CTA, no cramped form contents. Aim about48–80px breathing room above the bottom CTA. Nothing clipped.
- Keep flat white surface, slate/navy text #0F172A, muted slate #64748B, very light gray separators. No gradients, decorative cards, AI badges, scores, progress, timers, new nav or features, duplicate plan-name input, mandatory minimum action, or radio options. Keyboard dismissed. Preserve clear Korean lettering.
  Deliver one faithful polished selected-sheet correction image.

## 세로 비율 보정

Use case: ui-mockup, selected-image refinement. Create ONE revised production-quality Dooit mobile repeat-plan creation sheet. This is a correction of the already SELECTED visual direction, not new alternatives. Logical viewport 390 x 844 portrait. Single full app screenshot, no device bezel, OS chrome, browser chrome, or multi-screen board. Current date 2026-11-30, do not display dates.

Attached reference FIRST: selected creation sheet 04, preserve its white/light design language, blue brand, simple flat surface, one action sentence, optional extras and bottom sheet. Attached reference SECOND: actual implementation in light mode; this is the BAD before-state showing cramped left-packed property rows and excess blank space. Preserve only the existing compact Dooit header and Plan goal context from that actual screen. Correct its visual defects.

Exact contents: compact header with blue wordmark "dooit" and small muted slogan "작은 행동이 자신감의 재료로"; dim Plan goal context "토익 900점 받기". Overlay a WHITE bottom sheet from about y230 through bottom edge. Keep handle and visible close X. No bottom navigation tabs inside/on top of sheet; all background tabs obscured.

Sheet design constraints:

- Title "반복할 일 추가" at left with real visual hierarchy: approximately 22px/30 semibold, not oversized illustration typography. Under it, a small blue goal-color dot and "토익 900점 받기" in muted 14px/20. Close icon at upper right with44px target and space.
- Main label "할 일"14px/20 above ONE softly tinted neutral textarea, sentence "영단어 30개 외우기" in16px/24; textarea height72px, full available width, subtle neutral border, no strong focus ring.
- Main field group separated from properties by24px.
- Repeat property row and start-date property row each64px with12–16px vertical breathing space. Three columns: familiar thin outline icon at LEFT, field label after12px gap, current value aligned RIGHT with a separate right chevron after12px. Use consistent alignment and ample separation. Labels16px medium; values14px regular/muted. NEVER pack label, value, chevron into one left-justified text string.
  Row1 exact left label "반복", right value "매일".
  Row2 exact left label "시작일", right value "오늘부터".
  Thin light-gray separator only between the two rows; no cards, heavy borders or shadows.
- Below properties,24px separation then a LEFT aligned optional disclosure with down-chevron and exact label "추가 설정 · 선택". Do not center it. No minimum-action field visible while collapsed.
- Primary blue #1769E0 "추가하기" button near bottom, approximately48px height and20px horizontal insets; white medium16px text,10px radius. Place short muted13px note beneath if it fits: "반복과 시작일은 나중에도 바꿀 수 있어요."
- Balance sheet height to content and bottom CTA. Preserve natural20px outer gutters and24px section grouping. No huge empty300px zone between disclosure and CTA, no cramped form contents. Aim about48–80px breathing room above the bottom CTA. Nothing clipped.
- Keep flat white surface, slate/navy text #0F172A, muted slate #64748B, very light gray separators. No gradients, decorative cards, AI badges, scores, progress, timers, new nav or features, duplicate plan-name input, mandatory minimum action, or radio options. Keyboard dismissed. Preserve clear Korean lettering.
  Deliver one faithful polished selected-sheet correction image.

CRITICAL SECOND PASS: The attached first generated study is 977x1610, too short for the agreed mobile viewport. Recompose naturally to EXACT TALL PORTRAIT aspect390:844 (0.4621), ideally native1024x2216 or equivalent. Do not crop, stretch, squash, add empty outer bands, or use a desktop panel. This is ONE390x844 app screen. Maintain the attractive separate left labels/right values. With20px logical gutters, make both property rows64 logical px high and12px icon-to-label gaps. Keep all body lettering16 logical px rather than giant bold display. Header22, goal14, labels16, values14. Sheet starts about y215 of844; keep field+labels, two64px rows,24px separation around groups and left optional disclosure. Put bottom CTA at y740..788 and note at y804. Layout must remain comfortably spaced without overlarge blank region. SOLID blue CTA, no gradient. Preserve all exact Korean copy, selected light theme, one field and existing goal context. No added functionality. Reference the selected original04 for tall portrait proportions, not the shorter first study.

## 하단 빈 공간 추가 보정 시도

Refine the attached Dooit selected creation-sheet proposal. Preserve its exact Korean text, white/light palette, title hierarchy, separate left labels/right values, ONE action input, collapsed optional extras, and one bottom blue button. Keep exact native canvas853x1844, corresponding390x844 logical mobile. One app screen only. This is a small spacing/proportion correction, not another design direction.

The remaining defect is excess blank space below optional settings. Correct it by moving the white sheet TOP EDGE DOWN from native y312 to native y480 (logical y220); move the title, goal context, field and rows down naturally with it, while KEEPING primary CTA anchored near native y1600..1704 (logical y731..779). Expand each property row to logical64px/native140px. Keep property row labels at left, values+separate chevrons at right. Optional disclosure should finish near native y1400 (logical640), leaving about90 logical pixels, not200, before the CTA. NO giant blank panel. A smaller bottom sheet with comfortably spaced content is the goal.

Exact text must remain: "반복할 일 추가"; blue dot "토익 900점 받기"; "할 일"; "영단어 30개 외우기"; "반복" at left and "매일" at right; "시작일" at left and "오늘부터" at right; left aligned down-chevron "추가 설정 · 선택"; "추가하기"; underbutton "반복과 시작일은 나중에도 바꿀 수 있어요." Button solid #1769E0, no gradient. Body16 logical px, labels16, values14, title22, small context14.20px outside gutters,12px icon/label and value/chevron separation,24px between major groups. Each text/icon remains clear and uncut,44px minimum controls. Dimmed existing Dooit Plan background, no tabs inside sheet, no new features, no actual OS keyboard, no phone frame. Final canvas must stay853x1844 tall; recompose without stretching or cropping.
