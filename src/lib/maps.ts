/**
 * Links that open a place in the visitor's map app, from its coordinates
 * (GCJ-02, the system Chinese maps use) and name.
 */
export type MapApp = "apple" | "google" | "baidu" | "amap";

export interface MapPlace {
  lat: number;
  lng: number;
  name: string;
  /** The place's own Apple Maps link, when there is one (opens its page). */
  appleUrl?: string;
  /**
   * The place's Chinese name. Amap searches for it around the coordinates and
   * opens its page; Baidu (where the place is not listed) labels the pin with it.
   */
  chineseMapsName?: string;
}

export function mapLink(app: MapApp, place: MapPlace): string {
  const { lat, lng } = place;
  const name = encodeURIComponent(place.name);
  switch (app) {
    case "apple":
      return place.appleUrl ?? `https://maps.apple.com/?ll=${lat},${lng}&q=${name}`;
    case "google":
      return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
    case "baidu": {
      // A pin, not a search: the company is not listed on Baidu Maps (checked 2026-12-02).
      // coord_type=gcj02: Baidu converts to its own system, so the pin lands on the spot.
      const title = encodeURIComponent(place.chineseMapsName ?? place.name);
      return `https://api.map.baidu.com/marker?location=${lat},${lng}&title=${title}&content=${title}&output=html&coord_type=gcj02&src=webapp.gsauto.website`;
    }
    case "amap":
      // callnative=1 opens the Amap app when it is installed.
      if (place.chineseMapsName) {
        return `https://uri.amap.com/search?keyword=${encodeURIComponent(place.chineseMapsName)}&center=${lng},${lat}&view=map&coordinate=gaode&callnative=1&src=gsauto`;
      }
      return `https://uri.amap.com/marker?position=${lng},${lat}&name=${name}&coordinate=gaode&callnative=1&src=gsauto`;
  }
}

/** Android's own chooser: offers every map app installed on the phone. */
export function geoLink(place: MapPlace): string {
  return `geo:${place.lat},${place.lng}?q=${place.lat},${place.lng}(${encodeURIComponent(place.name)})`;
}
