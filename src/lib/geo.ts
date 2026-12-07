import { feature } from 'topojson-client';
import { geoBounds, geoCentroid, geoContains, geoArea } from 'd3-geo';
import type { Feature, Geometry } from 'geojson';
import { COUNTRIES, BY_ID } from './countries';

export interface GeoCountry { id: string | null; name: string; f: Feature<Geometry>; bounds: [[number, number], [number, number]]; centroid: [number, number]; area: number }
export interface GeoData { list: GeoCountry[]; byId: Record<string, GeoCountry>; dots: { id: string; lnglat: [number, number] }[] }

let promise: Promise<GeoData> | null = null;
// крошечные государства рисуем ещё и точкой — по ним иначе не попасть
const DOT_AREA = 2600;
const DOT_POS: Record<string, [number, number]> = { TUV: [179.2, -8.5], KIR: [173, 1.4], MHL: [171.2, 7.1], NRU: [166.93, -0.53], PLW: [134.5, 7.5], FSM: [158.2, 6.9], TON: [-175.2, -21.2], WSM: [-172.1, -13.8], VAT: [12.45, 41.9], MCO: [7.42, 43.74], SMR: [12.46, 43.94], LIE: [9.55, 47.16], AND: [1.55, 42.55], MLT: [14.4, 35.9], MDV: [73.5, 4.2], SYC: [55.45, -4.65], BHR: [50.55, 26.05], SGP: [103.82, 1.35] };

export function loadGeo(): Promise<GeoData> {
  if (!promise) promise = fetch('world-50m.json').then((r) => r.json()).then((topo) => {
    const fc = feature(topo, topo.objects.countries) as unknown as { features: Feature<Geometry, { id: string | null; name: string }>[] };
    const list: GeoCountry[] = fc.features.map((f) => ({ id: f.properties.id, name: f.properties.name, f, bounds: geoBounds(f) as GeoCountry['bounds'], centroid: geoCentroid(f) as [number, number], area: geoArea(f) }));
    // Франция/Норвегия и т.п. — центроид по крупнейшему полигону, чтобы фокус не улетал на заморские территории
    for (const g of list) if (g.id && g.f.geometry.type === 'MultiPolygon') {
      const polys = (g.f.geometry as GeoJSON.MultiPolygon).coordinates.map((coords) => ({ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: coords } }) as Feature<Geometry>);
      const big = polys.reduce((a, b) => (geoArea(b) > geoArea(a) ? b : a));
      if (['FRA', 'NOR', 'NLD', 'USA', 'RUS', 'ESP', 'PRT', 'DNK', 'GBR', 'ECU', 'CHL', 'NZL', 'FJI', 'KIR'].includes(g.id)) { g.centroid = geoCentroid(big) as [number, number]; g.bounds = geoBounds(big) as GeoCountry['bounds']; }
    }
    const byId: Record<string, GeoCountry> = {};
    for (const g of list) if (g.id) byId[g.id] = g;
    const dots = COUNTRIES.filter((c) => c.area < DOT_AREA || !byId[c.id]).map((c) => ({ id: c.id, lnglat: DOT_POS[c.id] || (byId[c.id]?.centroid ?? [c.latlng[1], c.latlng[0]]) }));
    return { list, byId, dots };
  });
  return promise;
}

export function inBounds(g: GeoCountry, [lon, lat]: [number, number]) {
  const [[w, s], [e, n]] = g.bounds;
  if (lat < s - 0.1 || lat > n + 0.1) return false;
  if (w <= e) return lon >= w - 0.1 && lon <= e + 0.1;
  return lon >= w - 0.1 || lon <= e + 0.1; // пересекает 180-й меридиан
}
export function pickAt(data: GeoData, lonlat: [number, number]) {
  for (const g of data.list) if (g.id && inBounds(g, lonlat) && geoContains(g.f, lonlat)) return g.id;
  return null;
}
export function centerOf(data: GeoData, id: string): [number, number] {
  const g = data.byId[id];
  if (g) return g.centroid;
  const d = data.dots.find((x) => x.id === id);
  if (d) return d.lnglat;
  const c = BY_ID[id]; return [c.latlng[1], c.latlng[0]];
}
