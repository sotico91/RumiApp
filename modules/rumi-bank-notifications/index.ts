import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

/** A notification that looked like a payment or a deposit, as Android showed it. */
export type RawBankNotification = {
  id: string;
  /** Package of the app that posted it (a bank, a wallet, the SMS app…). */
  pkg: string;
  title: string;
  text: string;
  /** Epoch milliseconds. */
  postedAt: number;
};

type NativeBankNotifications = {
  hasAccess(): boolean;
  openAccessSettings(): boolean;
  setActive(active: boolean): void;
  takePending(): RawBankNotification[];
};

// Android only. Missing on iOS, web, Expo Go and the simulator build.
const native =
  Platform.OS === 'android'
    ? requireOptionalNativeModule<NativeBankNotifications>('RumiBankNotifications')
    : null;

export function bankNotificationsSupported(): boolean {
  return native != null;
}

/** Rumi has notification access (granted in Android settings). */
export function hasNotificationAccess(): boolean {
  try {
    return native?.hasAccess() ?? false;
  } catch {
    return false;
  }
}

/** Opens Android's notification access screen, on Rumi's switch when the phone allows it. */
export function openNotificationAccess(): boolean {
  try {
    return native?.openAccessSettings() ?? false;
  } catch {
    return false;
  }
}

/** Turns the listener's capture on or off; off also drops what was waiting. */
export function setNotificationCapture(active: boolean): void {
  try {
    native?.setActive(active);
  } catch {
    // Nothing to do: without the module there is nothing to capture.
  }
}

/** Captured notifications, oldest first. The native queue is emptied. */
export function takeCapturedNotifications(): RawBankNotification[] {
  try {
    return native?.takePending() ?? [];
  } catch {
    return [];
  }
}
