import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  hasAndroidNotifications,
  openAndroidNotificationSettings,
  readAndroidNotificationState,
  requestAndroidNotificationPermission,
  syncAndroidReminder,
} from './android';
import { REMINDER_TITLE, buildReminderBody } from './reminder';

function installBridge(state: string) {
  const bridge = {
    verifierMiseAJour: vi.fn(),
    etatNotifications: vi.fn(() => state),
    demanderAutorisationNotifications: vi.fn(),
    enregistrerRappel: vi.fn(),
    ouvrirReglagesNotifications: vi.fn(),
  };
  (globalThis as unknown as { window: unknown }).window = { AtelierAndroid: bridge };
  return bridge;
}

function clearWindow() {
  delete (globalThis as unknown as { window?: unknown }).window;
}

afterEach(() => {
  clearWindow();
});

describe('Android notification bridge', () => {
  it('reports no bridge in a browser', () => {
    (globalThis as unknown as { window: unknown }).window = {};
    expect(hasAndroidNotifications()).toBe(false);
    expect(readAndroidNotificationState()).toBe('denied');
  });

  it('reads the permission state from the bridge', () => {
    installBridge('granted');
    expect(hasAndroidNotifications()).toBe(true);
    expect(readAndroidNotificationState()).toBe('granted');
  });

  it('maps an unknown state to default', () => {
    installBridge('autre');
    expect(readAndroidNotificationState()).toBe('default');
  });

  it('waits for the native permission answer', async () => {
    const bridge = installBridge('default');
    const pending = requestAndroidNotificationPermission();
    expect(bridge.demanderAutorisationNotifications).toHaveBeenCalledTimes(1);
    const hook = (globalThis as unknown as { window: Window }).window.AtelierNotifications;
    hook?.onPermission?.('granted');
    await expect(pending).resolves.toBe('granted');
  });

  it('resolves denied when the user refuses', async () => {
    installBridge('default');
    const pending = requestAndroidNotificationPermission();
    const hook = (globalThis as unknown as { window: Window }).window.AtelierNotifications;
    hook?.onPermission?.('denied');
    await expect(pending).resolves.toBe('denied');
  });

  it('sends the reminder time, title and suggestion to Android', () => {
    const bridge = installBridge('granted');
    syncAndroidReminder(true, '07:30', 'enigme');
    expect(bridge.enregistrerRappel).toHaveBeenCalledWith(
      true,
      '07:30',
      REMINDER_TITLE,
      buildReminderBody('enigme'),
    );
  });

  it('sends the disabled state to cancel the Android alarm', () => {
    const bridge = installBridge('granted');
    syncAndroidReminder(false, '18:00', 'plume');
    expect(bridge.enregistrerRappel).toHaveBeenCalledWith(
      false,
      '18:00',
      REMINDER_TITLE,
      buildReminderBody('plume'),
    );
  });

  it('does nothing without a bridge', () => {
    (globalThis as unknown as { window: unknown }).window = {};
    expect(() => syncAndroidReminder(true, '07:30', 'plume')).not.toThrow();
    expect(() => openAndroidNotificationSettings()).not.toThrow();
    expect(() => requestAndroidNotificationPermission()).not.toThrow();
  });
});
