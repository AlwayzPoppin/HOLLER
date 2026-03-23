/**
 * Shared neighborhood coordinates for Fayetteville, NC.
 * Used by both the Map view (pin placement) and Request form (location dropdown).
 * Single source of truth — adding a neighborhood here automatically adds it everywhere.
 */
export const NEIGHBORHOODS: Record<string, [number, number]> = {
  'Haymount': [35.0563, -78.8920],
  'Jack Britt': [35.0150, -78.9510],
  'Westover': [35.0580, -78.9370],
  'Terry Sanford': [35.0480, -78.8580],
  'Seventy-First': [35.0100, -78.9100],
  'Pine Forest': [35.0750, -78.9600],
  'E.E. Smith': [35.0620, -78.8650],
  'Douglas Byrd': [35.0380, -78.9210],
  'Cape Fear': [35.0850, -78.8450],
};

export const NEIGHBORHOOD_NAMES = Object.keys(NEIGHBORHOODS);

/** Find the closest preset neighborhood to the given coordinates using Haversine distance */
export function findNearestNeighborhood(lat: number, lng: number): { name: string; distanceKm: number } {
  const toRad = (deg: number) => deg * Math.PI / 180;
  let closest = { name: NEIGHBORHOOD_NAMES[0], distanceKm: Infinity };

  for (const [name, [nLat, nLng]] of Object.entries(NEIGHBORHOODS)) {
    const dLat = toRad(nLat - lat);
    const dLng = toRad(nLng - lng);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat)) * Math.cos(toRad(nLat)) * Math.sin(dLng / 2) ** 2;
    const km = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    if (km < closest.distanceKm) closest = { name, distanceKm: km };
  }

  return closest;
}
