/** Group boards on this device: which groups it keeps, and talking to the server about them. */
import { GROUP_ID, type GroupBoardRow, type GroupView, type HallOfFameMonth } from '../shared/groups';

const STORAGE_KEY = 'tg_groups_v1';
const NO_CONNECTION = 'Could not reach the game server. Check the connection and try again.';

export interface KeptGroup {
  id: string;
  name: string;
  /** Proves that this device keeps the group. */
  key: string;
}

export function keptGroups(): KeptGroup[] {
  try {
    const list = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(list) ? list.filter((g) => GROUP_ID.test(g?.id) && typeof g.key === 'string' && typeof g.name === 'string') : [];
  } catch {
    return [];
  }
}

function store(list: KeptGroup[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Private browsing: the group still works until this page is closed.
  }
}

export const keepGroup = (group: KeptGroup) => store([group, ...keptGroups().filter((g) => g.id !== group.id)]);
export const forgetGroup = (id: string) => store(keptGroups().filter((g) => g.id !== id));

export const groupUrl = (id: string) => `${window.location.origin}/groups/${id}`;
/** Whoever opens this can run the group. The part after "#" is never sent to the server. */
export const keeperUrl = (g: Pick<KeptGroup, 'id' | 'key'>) => `${groupUrl(g.id)}#key=${g.key}`;

export function keyFromAddress(): string | null {
  return /^#key=([a-f0-9]{32})$/.exec(window.location.hash)?.[1] ?? null;
}

/** The server's answer, or an error whose message can be shown. `status` is 0 when it could not be reached. */
export class GroupError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

async function call<T>(path: string, init: { method?: string; key?: string; body?: object } = {}): Promise<T> {
  let res: Response;
  let data: { error?: unknown };
  try {
    res = await fetch(`/api/groups${path}`, {
      method: init.method ?? 'GET',
      headers: { 'Content-Type': 'application/json', ...(init.key ? { 'X-Group-Key': init.key } : {}) },
      body: init.body && JSON.stringify(init.body),
    });
    data = await res.json();
  } catch {
    throw new GroupError(NO_CONNECTION, 0);
  }
  if (!res.ok) throw new GroupError(typeof data.error === 'string' ? data.error : NO_CONNECTION, res.status);
  return data as T;
}

export interface GroupBoard {
  month: string;
  rows: GroupBoardRow[];
  hall: HallOfFameMonth[];
}

export const readBoard = () => call<GroupBoard>('');
export const readGroup = (id: string, key?: string) => call<GroupView>(`/${id}`, { key });
export const createGroup = (name: string) => call<{ id: string; key: string }>('', { method: 'POST', body: { name } });
export const setGroupPublic = (id: string, key: string, wanted: boolean) =>
  call<GroupView>(`/${id}/public`, { method: 'POST', key, body: { wanted } });
export const deleteGroup = (id: string, key: string) => call(`/${id}`, { method: 'DELETE', key });
export const reportGroup = (id: string) => call(`/${id}/report`, { method: 'POST' });
