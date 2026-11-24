import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import * as SecureStore from 'expo-secure-store';
import { getMeta, getUsage, initDb, setMeta } from '../db/store';
import { hashEmail, parseLicense, type License } from '../license';
import type { PackId } from '../types';

const LICENSES_KEY = 'nn_licenses';
const LEGACY_KEY = 'nn_license';

type LicenseRecord = { raw: string; email: string | null };
export type StoredLicense = License & { email: string | null };

type AppContextValue = {
  ready: boolean;
  vip: boolean;
  licenses: StoredLicense[];
  unlockedPacks: PackId[];
  licenseId: string | null;
  licenseEmail: string | null;
  usage: { count: number; limit: number };
  secretMode: boolean;
  saveLicense: (raw: string, email?: string) => Promise<string | null>;
  removeLicense: (id: string) => Promise<void>;
  removeAllLicenses: () => Promise<void>;
  setSecretMode: (value: boolean) => Promise<void>;
  refresh: () => Promise<void>;
};

const AppContext = createContext<AppContextValue | null>(null);

async function readRecords(): Promise<LicenseRecord[]> {
  const stored = await SecureStore.getItemAsync(LICENSES_KEY);
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) return parsed as LicenseRecord[];
    } catch {
      // Almacenamiento corrupto: se intenta con el formato antiguo
    }
  }
  const legacy = await SecureStore.getItemAsync(LEGACY_KEY);
  if (legacy) return [{ raw: legacy, email: await getMeta('license_email') }];
  return [];
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [licenses, setLicenses] = useState<StoredLicense[]>([]);
  const [vip, setVip] = useState(false);
  const [unlockedPacks, setUnlockedPacks] = useState<PackId[]>([]);
  const [licenseId, setLicenseId] = useState<string | null>(null);
  const [licenseEmail, setLicenseEmail] = useState<string | null>(null);
  const [usage, setUsage] = useState({ count: 0, limit: 3 });
  const [secretMode, setSecretModeState] = useState(false);

  const refreshUsage = useCallback(async () => {
    setUsage(await getUsage());
  }, []);

  const refresh = useCallback(async () => {
    const [records, storedSecret] = await Promise.all([
      readRecords(),
      getMeta('secret_mode'),
    ]);

    const parsed = await Promise.all(
      records.map(async (record) => {
        const hash = record.email ? await hashEmail(record.email) : null;
        const license = parseLicense(record.raw, hash);
        return license ? ({ ...license, email: record.email } satisfies StoredLicense) : null;
      }),
    );
    const valid = parsed.filter((item): item is StoredLicense => item !== null);

    setLicenses(valid);
    setVip(valid.some((item) => item.plan === 'vip'));
    setUnlockedPacks([
      ...new Set(valid.filter((item) => item.plan === 'pack' && item.packId).map((item) => item.packId!)),
    ]);
    const vipLicense = valid.find((item) => item.plan === 'vip');
    setLicenseId(vipLicense?.id ?? null);
    setLicenseEmail(vipLicense?.email ?? null);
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
      if (!license) return null;

      const records = await readRecords();
      const label = license.plan === 'vip' ? 'vip' : license.packId!;
      if (!records.some((record) => record.raw === license.raw)) {
        await SecureStore.setItemAsync(
          LICENSES_KEY,
          JSON.stringify([...records, { raw: license.raw, email: normalized }]),
        );
      }
      await refresh();
      return label;
    },
    [refresh],
  );

  const removeLicense = useCallback(
    async (id: string) => {
      const records = await readRecords();
      const next: LicenseRecord[] = [];
      for (const record of records) {
        const hash = record.email ? await hashEmail(record.email) : null;
        const license = parseLicense(record.raw, hash);
        if (license?.id !== id) next.push(record);
      }
      await SecureStore.setItemAsync(LICENSES_KEY, JSON.stringify(next));
      await refresh();
    },
    [refresh],
  );

  const removeAllLicenses = useCallback(async () => {
    await SecureStore.deleteItemAsync(LICENSES_KEY);
    await SecureStore.deleteItemAsync(LEGACY_KEY);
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
      licenses,
      unlockedPacks,
      licenseId,
      licenseEmail,
      usage,
      secretMode,
      saveLicense,
      removeLicense,
      removeAllLicenses,
      setSecretMode,
      refresh: async () => {
        await refresh();
      },
    }),
    [ready, vip, licenses, unlockedPacks, licenseId, licenseEmail, usage, secretMode, saveLicense, removeLicense, removeAllLicenses, setSecretMode, refresh],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp debe usarse dentro de AppProvider');
  return ctx;
}
