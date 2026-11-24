export type PlaceCategory = 'flores' | 'regalos' | 'moteles';

export type Place = {
  id: string;
  name: string;
  category: PlaceCategory;
  lat: number;
  lon: number;
  address: string;
  opening: string;
};

const ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

function categoryOf(tags: Record<string, string>): PlaceCategory | null {
  if (tags.shop === 'florist') return 'flores';
  if (tags.shop === 'gift' || tags.shop === 'jewelry' || tags.shop === 'confectionery') return 'regalos';
  if (tags.tourism === 'motel' || tags.tourism === 'hotel' || tags.tourism === 'guest_house') {
    return 'moteles';
  }
  return null;
}

/** Busca floristerías, tiendas de regalo y moteles cerca usando OpenStreetMap. Gratis y sin clave. */
export async function fetchNearbyPlaces(
  lat: number,
  lon: number,
  radius = 4000,
): Promise<Place[]> {
  const query = `[out:json][timeout:18];
(
  node["shop"="florist"](around:${radius},${lat},${lon});
  node["shop"="gift"](around:${radius},${lat},${lon});
  node["shop"="jewelry"](around:${radius},${lat},${lon});
  node["tourism"="motel"](around:${radius},${lat},${lon});
  node["tourism"="hotel"](around:${radius},${lat},${lon});
  node["tourism"="guest_house"](around:${radius},${lat},${lon});
);
out center 60;`;

  for (const endpoint of ENDPOINTS) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: `data=${encodeURIComponent(query)}`,
      });
      if (!response.ok) continue;

      const json = (await response.json()) as {
        elements?: {
          id: number;
          lat?: number;
          lon?: number;
          center?: { lat: number; lon: number };
          tags?: Record<string, string>;
        }[];
      };

      const places: Place[] = [];
      for (const element of json.elements ?? []) {
        const tags = element.tags ?? {};
        const category = categoryOf(tags);
        const name = tags.name?.trim();
        const point = element.lat !== undefined && element.lon !== undefined
          ? { lat: element.lat, lon: element.lon }
          : element.center;
        if (!category || !name || !point) continue;

        const street = tags['addr:street'] ?? '';
        const number = tags['addr:housenumber'] ?? '';
        places.push({
          id: String(element.id),
          name,
          category,
          lat: point.lat,
          lon: point.lon,
          address: [street, number].filter(Boolean).join(' '),
          opening: tags.opening_hours ?? '',
        });
      }
      return places.sort((a, b) => a.name.localeCompare(b.name));
    } catch {
      // siguiente endpoint
    }
  }
  return [];
}

export const CATEGORY_LABEL: Record<PlaceCategory, string> = {
  flores: 'Flores',
  regalos: 'Regalos',
  moteles: 'Moteles',
};
