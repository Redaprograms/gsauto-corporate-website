/**
 * The map projection used by the tracking map (Mercator, like most web maps),
 * shared by the page and by scripts/build-world-map.ts, which draws the
 * countries into public/images/maps/world.svg in the same coordinates.
 */

/** Width of the whole world in map units (360° of longitude). */
export const MAP_W = 1000;
/** Latitudes shown: Antarctica and the far Arctic are left out. */
export const MAP_NORTH = 84;
export const MAP_SOUTH = -58;

const mercator = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * (MAP_W / (2 * Math.PI));
const TOP = mercator(MAP_NORTH);
export const MAP_H = TOP - mercator(MAP_SOUTH);

/** [x, y] in map units for a longitude/latitude (longitude may run past ±180 on a route). */
export function project(lon: number, lat: number): [number, number] {
  const clamped = Math.max(MAP_SOUTH, Math.min(MAP_NORTH, lat));
  return [((lon + 180) / 360) * MAP_W, TOP - mercator(clamped)];
}

/** Distance in km between two points (great circle). */
export function distanceKm([lon1, lat1]: readonly [number, number], [lon2, lat2]: readonly [number, number]): number {
  const r = Math.PI / 180;
  const a = Math.sin(((lat2 - lat1) * r) / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(((lon2 - lon1) * r) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(a)));
}
