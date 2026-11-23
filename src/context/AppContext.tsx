import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import * as SecureStore from 'expo-secure-store';
import { getMeta, getUsage, initDb, setMeta } from '../db/store';
import { hashEmail, parseLicense } from '../license';

const LICENSE_KEY = 'nn_license';

type AppContextValue = {
  ready: boolean;
  vip: boolean;
  licenseId: string | null;
  licenseEmail: string | null;
  usage: { count: number; limit: number };
  secretMode: boolean;
  saveLicense: (raw: string, email?: string) => Promise<boolean>;
  removeLicense: () => Promise<void>;
  setSecretMode: (value: boolean) => Promise<void>;
  refresh: () => Promise<void>;
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [vip, setVip] = useState(false);
  const [licenseId, setLicenseId] = useState<string | null>(null);
  const [licenseEmail, setLicenseEmail] = useState<string | null>(null);
  const [usage, setUsage] = useState({ count: 0, limit: 3 });
  const [secretMode, setSecretModeState] = useState(false);

  const refreshUsage = useCallback(async () => {
    setUsage(await getUsage());
  }, []);

  const refresh = useCallback(async () => {
    const [raw, storedSecret, storedEmail] = await Promise.all([
      SecureStore.getItemAsync(LICENSE_KEY),
      getMeta('secret_mode'),
      getMeta('license_email'),
    ]);
    const license = raw ? parseLicense(raw, storedEmail ? await hashEmail(storedEmail) : null) : null;
    setVip(Boolean(license));
    setLicenseId(license?.id ?? null);
    setLicenseEmail(storedEmail);
    setSecretModeState(storedSecret === '1');
    await refreshUsage();
  }, [refreshUsage]);

  useEffect(() => {
    let alive = true;
    (async () => {
      await initDb();
      await refresh();
      if (alive) setReady(true);
    })().catch(() => {
      if (alive) setReady(true);
    });
    return () => {
      alive = false;
    };
  }, [refresh]);

  const saveLicense = useCallback(
    async (raw: string, email?: string) => {
      const normalized = email?.trim().toLowerCase() || null;
      const expectedHash = normalized ? await hashEmail(normalized) : null;
      const license = parseLicense(raw, expectedHash);
      if (!license) return false;
      if (normalized && license.version === 'v2' && license.emailHash !== expectedHash) return false;
      await SecureStore.setItemAsync(LICENSE_KEY, license.raw);
      if (normalized) await setMeta('license_email', normalized);
      await refresh();
      return true;
    },
    [refresh],
  );

  const removeLicense = useCallback(async () => {
    await SecureStore.deleteItemAsync(LICENSE_KEY);
    await setMeta('license_email', '');
    await refresh();
  }, [refresh]);

  const setSecretMode = useCallback(async (value: boolean) => {
    await setMeta('secret_mode', value ? '1' : '0');
    setSecretModeState(value);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      ready,
      vip,
      licenseId,
      licenseEmail,
      usage,
      secretMode,
      saveLicense,
      removeLicense,
      setSecretMode,
      refresh: async () => {
        await refresh();
      },
    }),
    [ready, vip, licenseId, licenseEmail, usage, secretMode, saveLicense, removeLicense, setSecretMode, refresh],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp debe usarse dentro de AppProvider');
  return ctx;
}
