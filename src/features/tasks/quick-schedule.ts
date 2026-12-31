import { taskLimits, type LocalDateString } from '@/types';
import { shiftLocalDate } from '@/utils';

const weekdays = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
const dayAndHour = /^(오늘|내일|[일월화수목금토]요일)\s+((오전|오후)?\s*(\d{1,2})(?:시|:(\d{2})))/;
const minutePart = /^\s*(?:(\d{1,2})분|반(?=\s|$))/;
const conflictingTime =
  /오늘|내일|모레|낼|요일|이번\s*주|다음\s*주|매\s*(?:일|주|달|월|년)|격주|주말|평일|반복|마다|오전|오후|새벽|저녁|아침|점심|자정|정오|\d\s*(?:[년월일시분:]|[-/])|^(?:반|또는|혹은|\d+)(?:\s|$)|^[~–-]/;

// Compare stems as jamo so a final consonant does not hide a contraction
// (에 → 엔) or conjugation (지나 → 지날, 지났, 지남). Never normalize the draft.
function startsWithStem(text: string, stems: string[]) {
  const decomposed = text.normalize('NFD');
  return stems.some((stem) => decomposed.startsWith(stem.normalize('NFD')));
}

// A half hour and a relation can carry the same particle (반까진, 전까진).
// Require a boundary for short particles that also begin nouns, e.g. 반도체.
function hasTimeEnding(ending: string) {
  return (
    /^(?:$|[\s,.(~–-]|[쯤께을은]|[는만도를의과와든](?=\s|$))/.test(ending) ||
    startsWithStem(ending, [
      '에',
      '이',
      '라',
      '로',
      '여',
      '예',
      '야',
      '부터',
      '까지',
      '보다',
      '으로',
      '처럼',
    ])
  );
}

function isRelativeNoun(word: string) {
  const noun = /^(?:전후|[이직]?[전후]|뒤|이내|사이|즈음|무렵|정도|가량)/.exec(word);
  return !!noun && hasTimeEnding(word.slice(noun[0].length));
}

// Anchor a joined quantity on the unit, not a list of Korean numeral spellings.
// A unit alone (십 분 독서) is not enough to infer a relative time.
const joinedQuantity = /^.*(?:시간|분|초)반?(?:쯤|가량|정도)?/;
const joinedAdverbs = /^(?:(?:아주|약간|약|딱|조금|좀|바로|살짝|한참|이미|벌써|훨씬|거의|더)만?)+/;

function isTimePredicate(word: string, next: string) {
  // Past attributives need a temporal complement: 지난 다음 vs 지난 회의.
  const past = /^(?:지난|된)/.exec(word);
  if (past) {
    const complement = word.slice(past[0].length) || next;
    return /^(?:뒤|후|이후|직후|다음|때|경우|시점|순간|지|즉시|무렵|다[면가])/.test(complement);
  }
  return startsWithStem(word, ['지나', '넘', '되', '돼']) || word.startsWith('있다가');
}

function hasTimeModifier(title: string) {
  const suffix = title.startsWith('반') ? title.slice(1) : title;
  const condition = /^(?:이면|이라면|이니까|일\s*(?:때|경우)|인\s*경우)/;
  const particle =
    /^(?:부터|까지|보다|쯤|께|[~–-]|경(?=에|\s|$)|(?:안|다음)에|(?:면|에|에서|에는|에도|으로|로)(?:\s|$))/;
  return (
    (title.startsWith('반') && hasTimeEnding(suffix)) ||
    condition.test(suffix) ||
    particle.test(suffix) ||
    suffix.split(/\s+/).some((word, index, words) => {
      const marker = word.replace(joinedQuantity, '').replace(joinedAdverbs, '');
      return (
        isRelativeNoun(marker) ||
        isTimePredicate(marker.replace(/^[이가을를]/, ''), words[index + 1] ?? '')
      );
    })
  );
}

export type QuickSchedule = {
  date: LocalDateString;
  startTime: string;
  title: string;
  label: string;
};

// Avoid saving a plain TODO for timing that the quick-capture API would
// silently ignore. Keep the API's own errors for recognized times and weekly rules.
export function hasUnsupportedTiming(text: string) {
  if (/\d{1,2}시|\b\d{1,2}:\d{2}\b|매주\s*[월화수목금토일]/.test(text)) return false;
  const recurrence = /(?:^|\s)(?:매일|매달|매월|매년|격주|매주)(?:\s|$)/;
  const spokenTime = /(?:^|\s)(?:한|두|세|네|다섯|여섯|일곱|여덟|아홉|열|열한|열두)\s*시(?:\s|$)/;
  const incompleteTime = /(?:오전|오후)\s*\d{1,2}(?:\s|$)|(?:오늘|내일|요일)\s+\d{2}:\d(?:\s|$)/;
  return recurrence.test(text) || spokenTime.test(text) || incompleteTime.test(text);
}

// Only preview an unambiguous prefix. The server still parses all submitted TODOs.
export function suggestSchedule(text: string, today: LocalDateString): QuickSchedule | null {
  const input = text.trim();
  const match = dayAndHour.exec(input);
  if (!match) return null;
  const [, day, hourText, meridiem, hours, colonMinutes] = match;
  const rest = input.slice(match[0].length);
  // Commit to the minute token before checking for a title. A failed boundary
  // must never turn "30분이면" into a title at the top of the hour.
  const minutes = colonMinutes === undefined ? minutePart.exec(rest) : null;
  const minuteText = minutes?.[0] ?? '';
  const time = hourText + minuteText;
  const remainder = rest.slice(minuteText.length);
  if (!/^\s/.test(remainder)) return null;
  const title = remainder.trimStart();
  if (
    title.length > taskLimits.title ||
    /[\r\n]/.test(title) ||
    hasTimeModifier(title) ||
    conflictingTime.test(title) ||
    /[ㄱ-ㅎㅏ-ㅣ]/.test(title) ||
    (colonMinutes && /^(?:오전|오후)\d/.test(time)) ||
    !/[가-힣a-zA-Z0-9]/.test(title)
  )
    return null;

  let hour = Number(hours);
  const minute = minutes ? Number(minutes[1] ?? 30) : Number(colonMinutes ?? 0);
  if (minute > 59 || hour > 23) return null;
  if (meridiem) {
    if (hour < 1 || hour > 12) return null;
    hour = (hour % 12) + (meridiem === '오후' ? 12 : 0);
  } else if (hour >= 1 && hour <= 7) {
    // The API shifts these to PM even in HH:mm. Don't guess the user's intent.
    return null;
  }
  const weekday = new Date(today + 'T00:00:00Z').getUTCDay();
  const offset =
    day === '오늘' ? 0 : day === '내일' ? 1 : (weekdays.indexOf(day) - weekday + 7) % 7;
  const date = shiftLocalDate(today, offset);
  if (!date) return null;
  const startTime = String(hour).padStart(2, '0') + ':' + String(minute).padStart(2, '0');
  return { date, startTime, title, label: day + ' ' + time.replace(/\s+/g, ' ') };
}
