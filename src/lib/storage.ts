import type { ChatMessage } from '../types';

const KEY_STORAGE = 'atelier-integrales:openrouter-key';
const CHAT_PREFIX = 'atelier-integrales:chat:';

export function getStoredKey(): string {
  try {
    return window.localStorage.getItem(KEY_STORAGE)?.trim() ?? '';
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
  } catch {
    // Nothing to clean up if storage is unavailable.
  }
}

export function chatStorageKey(dateKey: string, problemId: string): string {
  return `${CHAT_PREFIX}${dateKey}:${problemId}`;
}

export function loadStoredChat(key: string): ChatMessage[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isChatMessage);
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
