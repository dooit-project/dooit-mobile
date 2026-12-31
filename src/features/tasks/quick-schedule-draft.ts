import type { QuickSchedule } from './quick-schedule';

// The original sentence stays in the mounted Today composer. Only a transient
// handle travels through the router, never the title or a serialized request.
type ScheduleDraft = {
  id: string;
  owner: number;
  schedule: QuickSchedule;
  onSaved: () => void;
};
let pending: ScheduleDraft | undefined;
let sequence = 0;

export function beginScheduleDraft(owner: number, schedule: QuickSchedule, onSaved: () => void) {
  const id = String(++sequence);
  pending = { id, owner, schedule, onSaved };
  return id;
}

export function getScheduleDraft(id: string, owner: number) {
  return pending?.id === id && pending.owner === owner ? pending : undefined;
}

export function releaseScheduleDraft(id: string) {
  if (pending?.id === id) pending = undefined;
}
