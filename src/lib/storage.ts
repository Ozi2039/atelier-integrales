import type { ChatMessage } from '../types';

const KEY_STORAGE = 'daily-integral:openrouter-key';
const CHAT_PREFIX = 'daily-integral:chat:';
const LEGACY_KEY_STORAGE = 'atelier-integrales:openrouter-key';
const LEGACY_CHAT_PREFIX = 'atelier-integrales:chat:';

export function getStoredKey(): string {
  try {
    const current = window.localStorage.getItem(KEY_STORAGE)?.trim() ?? '';
    if (current) return current;

    const legacy = window.localStorage.getItem(LEGACY_KEY_STORAGE)?.trim() ?? '';
    if (!legacy) return '';
    window.localStorage.setItem(KEY_STORAGE, legacy);
    return legacy;
  } catch {
    return '';
  }
}

/** Returns false when the browser refuses local storage (private mode, quota, etc.). */
export function saveStoredKey(key: string): boolean {
  try {
    window.localStorage.setItem(KEY_STORAGE, key);
    return true;
  } catch {
    return false;
  }
}

export function removeStoredKey(): void {
  try {
    window.localStorage.removeItem(KEY_STORAGE);
    window.localStorage.removeItem(LEGACY_KEY_STORAGE);
  } catch {
    // Nothing to clean up if storage is unavailable.
  }
}

export function chatStorageKey(dateKey: string, problemId: string): string {
  return `${CHAT_PREFIX}${dateKey}:${problemId}`;
}

function legacyChatKey(key: string): string | null {
  if (!key.startsWith(CHAT_PREFIX)) return null;
  return `${LEGACY_CHAT_PREFIX}${key.slice(CHAT_PREFIX.length)}`;
}

export function loadStoredChat(key: string): ChatMessage[] {
  try {
    let raw = window.localStorage.getItem(key);
    let fromLegacy = false;
    if (!raw) {
      const legacyKey = legacyChatKey(key);
      if (legacyKey) {
        raw = window.localStorage.getItem(legacyKey);
        fromLegacy = Boolean(raw);
      }
    }
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const messages = parsed.filter(isChatMessage);
    if (fromLegacy && messages.length > 0) {
      try {
        window.localStorage.setItem(key, JSON.stringify(messages));
      } catch {
        // The legacy conversation stays readable even if migration fails.
      }
    }
    return messages;
  } catch {
    return [];
  }
}

export function saveStoredChat(key: string, messages: ChatMessage[]): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(messages));
  } catch {
    // The conversation still works in memory when storage is unavailable.
  }
}

export function removeStoredChat(key: string): void {
  try {
    window.localStorage.removeItem(key);
    const legacyKey = legacyChatKey(key);
    if (legacyKey) window.localStorage.removeItem(legacyKey);
  } catch {
    // Nothing to clean up if storage is unavailable.
  }
}

function isChatMessage(value: unknown): value is ChatMessage {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<ChatMessage>;
  return (
    (candidate.role === 'user' || candidate.role === 'assistant') &&
    typeof candidate.content === 'string' &&
    candidate.content.length > 0 &&
    typeof candidate.id === 'string' &&
    typeof candidate.createdAt === 'number'
  );
}
