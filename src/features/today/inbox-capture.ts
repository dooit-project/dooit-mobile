import { taskLimits, type TaskUpsertRequest } from '@/types';

/** Keep the exact address (including trailing punctuation in a signed URL). */
export function inboxLink(text: string | null) {
  const address = text?.match(/(?:^|\s)(https?:\/\/[^\s]+)/i)?.[1];
  if (!address || /[\\\u0000-\u001f]/.test(address)) return null;
  try {
    const parsed = new URL(address);
    if (!parsed.hostname || parsed.username || parsed.password) return null;
    return { address, host: parsed.hostname.replace(/^www\./, '') };
  } catch {
    return null;
  }
}

export function buildInboxTask(input: string): TaskUpsertRequest {
  const text = input.trim();
  if (!text) throw new Error('기록할 내용을 입력해 주세요.');
  if (text.length > taskLimits.description) {
    throw new Error('링크를 포함해 300자 이내로 적어 주세요.');
  }
  const link = inboxLink(text);
  const label = link ? text.replace(link.address, '').trim() || link.host : text;
  const compact = label.replace(/\s+/g, ' ');
  const title =
    compact.length <= taskLimits.title
      ? compact
      : compact
          .slice(0, taskLimits.title - 1)
          .replace(/[\uD800-\uDBFF]$/, '')
          .trimEnd() + '…';
  // Explicit undated creation bypasses quick capture's natural language date parser.
  return {
    title,
    description: title === text && !link ? null : text,
    type: 'TODO',
    startAt: null,
    endAt: null,
    allDay: false,
    notificationEnabled: false,
  };
}
