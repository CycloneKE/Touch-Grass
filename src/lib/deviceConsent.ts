export function getOrCreateDeviceId(): string {
  if (typeof window === 'undefined') return 'server-device';
  const key = 'tg_device_id';
  let id = window.localStorage.getItem(key);
  if (!id || !/^[a-zA-Z0-9_-]{8,64}$/.test(id)) {
    const rand =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/[^a-zA-Z0-9_-]/g, '')
        : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
    id = `dev_${rand}`.slice(0, 48);
    window.localStorage.setItem(key, id);
  }
  return id;
}

const AGE_KEY = 'tg_age_18_confirmed';

export function hasConfirmed18Plus(): boolean {
  if (typeof window === 'undefined') return false;
  return window.localStorage.getItem(AGE_KEY) === 'true';
}

export function mark18PlusConfirmed(): void {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(AGE_KEY, 'true');
  }
}
