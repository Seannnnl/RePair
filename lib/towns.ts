// Singapore towns with a reference point, for distance scoring (SPEC §7) and
// map links (§10a). Task B6. Used instead of postal-code geocoding (OneMap is
// optional, see SPEC §7 and §16 #3).
//
// Each point is the town's main MRT station (approximate), which is close
// enough for "which town is nearer" scoring.

export interface Town {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

export const TOWNS: readonly Town[] = [
  { id: "ang_mo_kio", name: "Ang Mo Kio", lat: 1.37, lng: 103.8496 },
  { id: "bedok", name: "Bedok", lat: 1.324, lng: 103.93 },
  { id: "bishan", name: "Bishan", lat: 1.351, lng: 103.8485 },
  { id: "bukit_batok", name: "Bukit Batok", lat: 1.349, lng: 103.7496 },
  { id: "bukit_merah", name: "Bukit Merah", lat: 1.2896, lng: 103.8168 },
  { id: "bukit_panjang", name: "Bukit Panjang", lat: 1.3784, lng: 103.7618 },
  { id: "bukit_timah", name: "Bukit Timah", lat: 1.3412, lng: 103.7758 },
  { id: "central", name: "City / Central", lat: 1.2931, lng: 103.852 },
  { id: "choa_chu_kang", name: "Choa Chu Kang", lat: 1.3854, lng: 103.7443 },
  { id: "clementi", name: "Clementi", lat: 1.3151, lng: 103.7652 },
  { id: "geylang", name: "Geylang", lat: 1.3164, lng: 103.8829 },
  { id: "hougang", name: "Hougang", lat: 1.3712, lng: 103.8925 },
  { id: "jurong_east", name: "Jurong East", lat: 1.3332, lng: 103.7423 },
  { id: "jurong_west", name: "Jurong West", lat: 1.3386, lng: 103.7058 },
  { id: "kallang", name: "Kallang / Whampoa", lat: 1.3196, lng: 103.8617 },
  { id: "marine_parade", name: "Marine Parade", lat: 1.3027, lng: 103.9055 },
  { id: "pasir_ris", name: "Pasir Ris", lat: 1.373, lng: 103.9493 },
  { id: "punggol", name: "Punggol", lat: 1.4052, lng: 103.9024 },
  { id: "queenstown", name: "Queenstown", lat: 1.2944, lng: 103.806 },
  { id: "sembawang", name: "Sembawang", lat: 1.4491, lng: 103.8201 },
  { id: "sengkang", name: "Sengkang", lat: 1.3917, lng: 103.8954 },
  { id: "serangoon", name: "Serangoon", lat: 1.3498, lng: 103.8737 },
  { id: "tampines", name: "Tampines", lat: 1.3536, lng: 103.9452 },
  { id: "toa_payoh", name: "Toa Payoh", lat: 1.3327, lng: 103.8474 },
  { id: "woodlands", name: "Woodlands", lat: 1.437, lng: 103.7865 },
  { id: "yishun", name: "Yishun", lat: 1.4295, lng: 103.835 },
];

// Map centre when we don't know where the user is (SPEC §4.2).
export const SINGAPORE_CENTRE = { lat: 1.3521, lng: 103.8198 };

export function getTown(id: string | null | undefined): Town | null {
  if (!id) return null;
  return TOWNS.find((t) => t.id === id) ?? null;
}

/** Straight-line distance in km between two points (haversine formula). */
export function distanceKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const R = 6371; // Earth radius, km
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Distance in km between two towns by id, or null if either is unknown. */
export function townDistanceKm(fromId: string, toId: string): number | null {
  const from = getTown(fromId);
  const to = getTown(toId);
  if (!from || !to) return null;
  return distanceKm(from, to);
}

/**
 * Find a town named in free text, e.g. "Tampines MRT exit A" → Tampines.
 * A fallback for when the AI doesn't return a town id. Longest names are
 * checked first so "Jurong West" wins over "Jurong".
 */
export function findTownInText(text: string): Town | null {
  const lower = text.toLowerCase();
  const byLength = [...TOWNS].sort((a, b) => b.name.length - a.name.length);
  for (const town of byLength) {
    const names = town.name.toLowerCase().split(" / ");
    if (names.some((n) => lower.includes(n))) return town;
  }
  return null;
}