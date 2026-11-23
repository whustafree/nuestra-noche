import { Alert, Linking } from 'react-native';
import Constants from 'expo-constants';
import { dayKey, getMeta, setMeta } from './db/store';

const RELEASES_URL = 'https://api.github.com/repos/whustafree/nuestra-noche/releases?per_page=10';

export type UpdateInfo = {
  version: string;
  url: string;
  notes: string;
};

function toNumbers(version: string): number[] {
  return version
    .replace(/^v/i, '')
    .split('.')
    .map((part) => Number.parseInt(part, 10) || 0);
}

export function isNewer(remote: string, local: string): boolean {
  const a = toNumbers(remote);
  const b = toNumbers(local);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    if (x > y) return true;
    if (x < y) return false;
  }
  return false;
}

function localVersion(): string {
  return String(Constants.expoConfig?.version ?? '0.1.0');
}

/** Consulta GitHub Releases. Si falla la red, simplemente no hay actualización. */
export async function checkForUpdate(): Promise<UpdateInfo | null> {
  try {
    const response = await fetch(RELEASES_URL, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!response.ok) return null;

    const releases = (await response.json()) as {
      tag_name?: string;
      body?: string | null;
      draft?: boolean;
      assets?: { name?: string; browser_download_url?: string }[];
    }[];

    let best: UpdateInfo | null = null;
    for (const release of releases) {
      if (release.draft || !release.tag_name) continue;
      const apk = release.assets?.find((asset) => asset.name?.toLowerCase().endsWith('.apk'));
      if (!apk?.browser_download_url) continue;

      const version = release.tag_name.replace(/^v/i, '');
      if (!isNewer(version, localVersion())) continue;
      if (best && !isNewer(version, best.version)) continue;

      best = {
        version,
        url: apk.browser_download_url,
        notes: (release.body ?? '').slice(0, 220),
      };
    }
    return best;
  } catch {
    return null;
  }
}

/** Muestra el aviso como máximo una vez al día por versión. */
export async function maybePromptUpdate(force = false): Promise<boolean> {
  const info = await checkForUpdate();
  if (!info) return false;

  const stamp = `${dayKey()}|${info.version}`;
  if (!force && (await getMeta('last_update_prompt')) === stamp) return true;
  await setMeta('last_update_prompt', stamp);

  Alert.alert(
    'Hay una versión nueva',
    `Versión ${info.version} disponible.\n\n${info.notes || 'Mejoras y correcciones.'}\n\nSe descargará el APK desde GitHub.`,
    [
      { text: 'Ahora no', style: 'cancel' },
      { text: 'Descargar', onPress: () => void Linking.openURL(info.url) },
    ],
  );
  return true;
}
