/**
 * How much of the world a map box shows. No phone in here, so it can be tested.
 *
 * Every screen that draws a map says `zoom`: the degrees of latitude the box
 * shows from its top to its bottom (DrawnMarks and the browser's stand-in
 * draw it that way). A phone's map is asked for a region, and shows at least
 * all of it: a square region on a tall box is fitted to the box's WIDTH, so
 * the box shows about twice the latitude that was asked for. The waiting
 * screen moves the map's middle south by a share of `zoom` so that her home
 * sits in the middle of the top part, above the sheet; with twice the
 * latitude on screen her home was drawn half way down instead, under the
 * sheet, and the pin stood far north of where she posted from (the owner's
 * phone, 3 December 2026: a job in E-11 shown in the Margalla Hills).
 *
 * So the region asked for has the box's own shape: `zoom` tall, and as wide
 * as the box is at that latitude (a degree of longitude is shorter than a
 * degree of latitude by the cosine of the latitude).
 */
export type Fit = { latitude: number; longitude: number; latitudeDelta: number; longitudeDelta: number };

export function fitRegion(centre: { latitude: number; longitude: number }, zoom: number, width: number, height: number): Fit {
  const shape = width > 0 && height > 0 ? width / height : 1;
  const shorter = Math.max(0.2, Math.cos((centre.latitude * Math.PI) / 180));
  return { latitude: centre.latitude, longitude: centre.longitude, latitudeDelta: zoom, longitudeDelta: (zoom * shape) / shorter };
}

/**
 * The degrees of latitude a box of this shape shows, top to bottom, when a map is asked for
 * `region` and shows at least all of it. With fitRegion()'s answer this is `zoom`.
 */
export function shownLatitude(region: Fit, width: number, height: number): number {
  const shorter = Math.max(0.2, Math.cos((region.latitude * Math.PI) / 180));
  return Math.max(region.latitudeDelta, (region.longitudeDelta * shorter * height) / width);
}

/**
 * How much latitude the top part of the waiting screen shows. It opens on her own street, as close
 * as a ride app's first view (the owner's reference, 3 December 2026), and draws back evenly, one
 * map zoom step like the next, until the whole of Islamabad shows as the search reaches everyone.
 * `share` is how much of the search's time has gone, 0 to 1.
 */
export const SPAN_STREET = 0.004; // about 450 m: her street and the two or three beside it
export const SPAN_CITY = 0.4; // all of Islamabad
export function waitingSpan(share: number): number {
  const p = Number.isFinite(share) ? Math.min(1, Math.max(0, share)) : 1;
  return SPAN_STREET * Math.pow(SPAN_CITY / SPAN_STREET, p);
}
