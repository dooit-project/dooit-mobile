import { toApiLocalDate } from '@/utils';
import { hasUnsupportedTiming, suggestSchedule } from '../quick-schedule';
import {
  beginScheduleDraft,
  getScheduleDraft,
  releaseScheduleDraft,
} from '../quick-schedule-draft';

const monday = '2026-12-28';
const sunday = '2027-01-03';
const sentence = '일요일 오후 3시 장보기';

test('서울 자정과 연말 경계에서도 당일을 포함하는 다음 요일을 쓴다', () => {
  const before = toApiLocalDate(new Date('2026-12-27T14:59:59Z'));
  const after = toApiLocalDate(new Date('2026-12-27T15:00:00Z'));
  expect(suggestSchedule(sentence, before)?.date).toBe('2026-12-27');
  expect(after).toBe(monday);
  expect(suggestSchedule(sentence, after)).toEqual({
    title: '장보기',
    date: sunday,
    startTime: '15:00',
    label: '일요일 오후 3시',
  });
  expect(suggestSchedule(sentence, sunday)?.date).toBe(sunday);
});

test.each([
  ['오늘 오전 12시 반 회의', monday, '00:30'],
  ['내일 오후 12시 05분 회의', '2026-12-29', '12:05'],
  ['월요일 오후 4시반 회의', monday, '16:30'],
  ['화요일 15:20 회의', '2026-12-29', '15:20'],
  ['수요일 23시 59분 회의', '2026-12-30', '23:59'],
  ['목요일 오전 9:00 회의', '2026-12-31', '09:00'],
  ['금요일 00:00 회의', '2027-01-01', '00:00'],
  ['토요일 오후 1시 회의', '2027-01-02', '13:00'],
])('%s', (text, date, startTime) => {
  expect(suggestSchedule(text, monday)).toMatchObject({ date, startTime, title: '회의' });
});

test.each([
  '일요일 오후 3시 반까지 장보기',
  '일요일 오후 3시 반에 장보기',
  '일요일 오후 3시 반부터 장보기',
  '일요일 오후 3시 반쯤 장보기',
  '일요일 오후 3시 반에는 장보기',
  '',
  '빵 사기',
  '내일 영단어 30개',
  '일요일 장보기',
  '오후 3시 공부',
  '오늘 오후 3시',
  '오늘 오후 3시 ㄱ',
  '오늘 오후 3시 장보ㄱ',
  '오늘 오후 3시 45 장보기',
  '오늘 오후3:20 장보기',
  '오늘 오후 3시 ~4:30 장보기',
  '오늘 오후 3시 매 주 장보기',
  '오늘 오후 3시 반',
  '내일 3시 공부',
  '내일 03:00 공부',
  '오늘 오후 13시 공부',
  '내일 오전 0시 공부',
  '오늘 24:00 공부',
  '오늘 20:60 공부',
  '목요일 오후 3시 60분 공부',
  '일요일 오후 3시부터 5시까지',
  '오늘 오후 3시 30분 후 알림',
  '책 일요일 오후 3시 읽기',
  '일요일의 오후 3시',
  '일요일 오후 3시간 산책',
  '일요일 오후 3시쯤 장보기',
  '매주 일요일 오후 3시 장보기',
  '일요일 오후 3시 매주 장보기',
  '오늘 오후 3시 장보기 내일 회의',
  '오늘 오후 3시 회의 17:00 산책',
  '일요일 오후 3시 1월 4일 일정 검토',
  '다음주 일요일 오후 3시 장보기',
  '오늘 오후 3시 ' + '긴'.repeat(31),
])('추정하거나 제목을 잘라서 전환하지 않는다 [%s]', (text) => {
  expect(suggestSchedule(text, monday)).toBeNull();
});

test.each([
  '반이면 장보기',
  '반이 되면 장보기',
  '반이라면 장보기',
  '반에만 장보기',
  '반이라도 장보기',
  '반이 지나면 장보기',
  '반을 넘어서 장보기',
  '반일 때 장보기',
  '반 이후에 장보기',
  '반 전에 장보기',
  '반이후부터 장보기',
  '반 즈음에 장보기',
  '반 전후로 장보기',
  '반쯤이면 장보기',
  '반 되면 장보기',
  '반 지나서 장보기',
  '반 지나 장보기',
  '반 넘게 장보기',
  '반 안에 장보기',
  '반께 장보기',
  '반 정도에 장보기',
  '반 다음에 장보기',
  '반, 장보기',
  '30분 이후에 장보기',
  '30분 이전까지 장보기',
  '30분 뒤에 장보기',
  '30분 직전에 장보기',
  '30분이 되면 장보기',
  '이후에 장보기',
  '전까지 장보기',
])('시각의 조건이나 범위를 제목으로 잘라서 제안하지 않는다 [%s]', (suffix) => {
  expect(suggestSchedule('일요일 오후 3시 ' + suffix, monday)).toBeNull();
});

test.each([
  '오늘 오후 3시반 이후 장보기',
  '내일 15:30 이전에 전화',
  '화요일 오전 9시 10분 후에 회의',
  '목요일 오전 9시 5분 지나면 등교',
])('시각 형식과 관계없이 상대적인 때를 확정하지 않는다 [%s]', (text) => {
  expect(suggestSchedule(text, monday)).toBeNull();
});

const relativePhrases = ['조금', '바로', '살짝', '십 분', '아주 조금', '한 시간'].flatMap(
  (amount) => ['전에', '후에', '지나서', '넘어서'].map((direction) => amount + ' ' + direction),
);

test.each(relativePhrases)(
  '시각 뒤에 수식어와 상대 표현이 이어지면 확정하지 않는다 [%s]',
  (phrase) => {
    for (const time of ['오후 3시 반', '오후 3시 30분', '15:30', '오후 3시']) {
      expect(suggestSchedule(`일요일 ${time} ${phrase} 출발`, monday)).toBeNull();
    }
  },
);

test.each([
  '반 조금 전',
  '반 훨씬 뒤에',
  '반 약 이십 분 후',
  '반 십분전에',
  '반 십 분전',
  '반 조금지나서',
  '반 바로직후에',
  '반 살짝 넘으면',
  '반 한참 지나',
  '30분 조금 지나면',
  '30분 오 분 뒤',
  '반 조금 있다가',
  '반 조금 뒤',
  '반 5분 뒤',
  '반이 지나서',
  '30분이면',
])('시각과 제목의 경계가 불분명하면 앞 시각으로 돌아가지 않는다 [%s]', (suffix) => {
  expect(suggestSchedule('일요일 오후 3시 ' + suffix + ' 출발', monday)).toBeNull();
});

test.each([
  ['반 전시회 방문', '15:30', '전시회 방문'],
  ['반 조금씩 공부', '15:30', '조금씩 공부'],
  ['반 바로 출발', '15:30', '바로 출발'],
  ['반 조금씩 전화하기', '15:30', '조금씩 전화하기'],
  ['반 십 분 독서', '15:30', '십 분 독서'],
  ['반 전통 시장 방문', '15:30', '전통 시장 방문'],
  ['반 이사 준비', '15:30', '이사 준비'],
  ['반 지난 회의 정리', '15:30', '지난 회의 정리'],
  ['반 장보기', '15:30', '장보기'],
  ['30분 장보기', '15:30', '장보기'],
  ['반찬 사기', '15:00', '반찬 사기'],
  ['반납 도서 확인', '15:00', '반납 도서 확인'],
  ['반려견 산책', '15:00', '반려견 산책'],
  ['반도체 세미나', '15:00', '반도체 세미나'],
  ['반지 찾기', '15:00', '반지 찾기'],
  ['반 전화하기', '15:30', '전화하기'],
  ['반 후원 신청', '15:30', '후원 신청'],
  ['반 이메일 보내기', '15:30', '이메일 보내기'],
  ['반 경로 확인', '15:30', '경로 확인'],
  ['면접 준비', '15:00', '면접 준비'],
  ['반 안내문 확인', '15:30', '안내문 확인'],
  ['반 다음 회의 준비', '15:30', '다음 회의 준비'],
  ['30분 전시회 관람', '15:30', '전시회 관람'],
  ['30분 경기 관람', '15:30', '경기 관람'],
])('시간 뒤의 반과 제목 첫 글자를 구별한다 [%s]', (suffix, startTime, title) => {
  expect(suggestSchedule('일요일 오후 3시 ' + suffix, monday)).toMatchObject({ startTime, title });
});

// Keep the expected time independent of the parser, including the two ways to write :30.
const timePrefixes = [
  ['오후 3시', '15:00'],
  ['오후 3시 반', '15:30'],
  ['오후 3시 30분', '15:30'],
  ['15:30', '15:30'],
];

const relativeNouns = ['전엔', '전에는', '전이면', '전에만', '후엔', '후라도'];
const offsets = ['', '바로 ', '10분 ', '십 분 ', '약 이십 분 '];

test.each([
  ...offsets.flatMap((offset) => relativeNouns.map((noun) => offset + noun)),
  '직전까지는',
  '이후라면',
  '딱 오 분 뒤엔',
  '한 시간 전이거나',
  '조금 지나야',
  '지나면',
  '지나고 나서',
  '지난 뒤',
  '지날 때',
  '조금 지난 다음에',
  '오 분 지났을 때',
  '벌써 지났다면',
  '한참 지남과 동시에',
  '지나기 전',
  '살짝 넘을 때',
  '넘어야',
  '넘는 경우',
  '조금 넘자마자',
  '약 십 분 넘은 직후',
  '이미 넘었다면',
  '넘기 전에',
  '넘음과 동시에',
  '되기 전',
  '되면',
  '될 때',
  '되는 대로',
  '된 뒤',
  '됐을 때',
  '돼야',
  '됨과 동시에',
  '되자마자',
])('조건·경과·상대 시각은 분리하거나 붙여 써도 확정하지 않는다 [%s]', (phrase) => {
  const variants = new Set([phrase, phrase.replace(/\s/g, '')]);
  const inputs = timePrefixes.flatMap(([time]) =>
    Array.from(variants, (variant) => `일요일 ${time} ${variant} 출발`),
  );
  expect(inputs.filter((input) => suggestSchedule(input, monday) !== null)).toEqual([]);
});

test.each([
  '반십분전엔',
  '반 조금지나야',
  '반 살짝넘을 때',
  '반 조금 지난다음에',
  '반이됐을 때',
  '반을넘긴 뒤',
  '반 약이십 분후라도',
  '반 십 분전엔',
  '반이 될 무렵',
  '반이되기직전에',
])('반 뒤의 경계를 붙여 써도 정시로 돌아가지 않는다 [%s]', (suffix) => {
  expect(suggestSchedule(`일요일 오후 3시 ${suffix} 출발`, monday)).toBeNull();
});

test.each([
  '전시회 방문',
  '전화 걸기',
  '후원 신청',
  '경기 관람',
  '반찬 사기',
  '반납 도서 확인',
  '반려견 산책',
  '조금씩 공부',
  '조금씩공부',
  '지난 회의 정리',
  '된장 사기',
  '전통 시장 방문',
  '오 분 독서',
])('시간 어휘와 글자가 겹치는 제목을 보존한다 [%s]', (title) => {
  for (const [time, startTime] of timePrefixes) {
    expect(suggestSchedule(`일요일 ${time} ${title}`, monday)).toEqual({
      title,
      date: sunday,
      startTime,
      label: '일요일 ' + time,
    });
  }
});

test('계정이 다르거나 취소한 양식·이전 전환 기록은 열 수 없다', () => {
  const schedule = suggestSchedule(sentence, monday)!;
  const first = beginScheduleDraft(1, schedule, jest.fn());
  expect(getScheduleDraft(first, 2)).toBeUndefined();
  const second = beginScheduleDraft(1, schedule, jest.fn());
  releaseScheduleDraft(first);
  expect(getScheduleDraft(first, 1)).toBeUndefined();
  expect(getScheduleDraft(second, 1)?.schedule).toEqual(schedule);
  releaseScheduleDraft(second);
  expect(getScheduleDraft(second, 1)).toBeUndefined();
});

test.each(['1:1 미팅', '비율 2:3 확인', '내일 1:1 면담', '오후 3개 정리'])(
  '일반 제목은 기존 요청으로 보낸다 [%s]',
  (text) => {
    expect(hasUnsupportedTiming(text)).toBe(false);
  },
);
