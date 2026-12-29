import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  hasAndroidNotifications,
  openAndroidNotificationSettings,
  readAndroidNotificationState,
  requestAndroidNotificationPermission,
  syncAndroidHistory,
  syncAndroidReminder,
} from './android';

function installBridge(state: string) {
  const bridge = {
    verifierMiseAJour: vi.fn(),
    etatNotifications: vi.fn(() => state),
    demanderAutorisationNotifications: vi.fn(),
    enregistrerRappel: vi.fn(),
    enregistrerHistorique: vi.fn(),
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

  it('sends the reminder switch and time to Android', () => {
    const bridge = installBridge('granted');
    syncAndroidReminder(true, '07:30');
    expect(bridge.enregistrerRappel).toHaveBeenCalledWith(true, '07:30');
  });

  it('sends the disabled state to cancel the Android alarm', () => {
    const bridge = installBridge('granted');
    syncAndroidReminder(false, '18:00');
    expect(bridge.enregistrerRappel).toHaveBeenCalledWith(false, '18:00');
  });

  it('sends the completion history as compact JSON', () => {
    const bridge = installBridge('granted');
    syncAndroidHistory([
      { date: '2026-12-27', activities: ['integrale', 'plume'] },
      { date: '2026-12-28', activities: ['enigme'] },
    ]);
    expect(bridge.enregistrerHistorique).toHaveBeenCalledWith(
      JSON.stringify([
        { date: '2026-12-27', activities: ['integrale', 'plume'] },
        { date: '2026-12-28', activities: ['enigme'] },
      ]),
    );
  });

  it('does nothing without a bridge', () => {
    (globalThis as unknown as { window: unknown }).window = {};
    expect(() => syncAndroidReminder(true, '07:30')).not.toThrow();
    expect(() => syncAndroidHistory([{ date: '2026-12-28', activities: ['plume'] }])).not.toThrow();
    expect(() => openAndroidNotificationSettings()).not.toThrow();
    expect(() => requestAndroidNotificationPermission()).not.toThrow();
  });
});
