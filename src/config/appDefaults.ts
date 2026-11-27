export const APP_NAME = 'Bookworm';
export const APP_SLUG = 'bookworm';
export const APP_VERSION = '1.0.1';

export interface AppSettings {
  soundEnabled: boolean;
  relaxedMode: boolean;
  wordHintsEnabled: boolean;
  unlockAllCosmetics: boolean;
  parentWebhookUrl: string;
  parentEmail: string;
  parentPin: string;
}

const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};

export const APP_DEFAULT_SETTINGS: AppSettings = {
  soundEnabled: true,
  relaxedMode: false,
  wordHintsEnabled: true,
  unlockAllCosmetics: false,
  parentWebhookUrl: env.VITE_PARENT_WEBHOOK_URL ?? '',
  parentEmail: env.VITE_PARENT_EMAIL ?? '',
  parentPin:
    env.VITE_PARENT_PIN && env.VITE_PARENT_PIN.trim().length >= 4
      ? env.VITE_PARENT_PIN.trim()
      : '1234',
};
