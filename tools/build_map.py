"""Optional offline map preparation. Run from the repository root.

Reads a pair of small OSM extracts, a local MLIT coast and GSI tiles.
The server and client only need the resulting files in data/.
"""
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
import json
from math import asinh, atan, degrees, floor, hypot, pi, radians, sinh, tan
from pathlib import Path
import os
import struct
from urllib.error import HTTPError
from urllib.request import Request, urlopen
import xml.etree.ElementTree as ET

import mapbox_vector_tile
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates
import shapely as geo
from shapely.geometry import Point, LineString, Polygon, box

CACHE = Path(os.environ.get("TOBA_CACHE", ".cache"))
OUTPUT = Path("data")
ORIGIN = 34.4868, 136.843
# Latitude/longitude to local tangent plane at Toba. X east, Z south, metres.
MX, MZ = 91850, 110930
WALK_AREA = box(-200, -565, 465, 930)
EXTENT = box(-5950, -6100, 7150, 6100)
OSM = "https://api.openstreetmap.org/api/0.6/map?bbox="
GSI = "https://cyberjapandata.gsi.go.jp/xyz/"
WAYS = {}
NODES = {}


def local(lat, lon):
    return round((lon - ORIGIN[1]) * MX, 2), round((ORIGIN[0] - lat) * MZ, 2)


def fetch(name, url, allow_missing=False):
    path = CACHE / name
    if not path.exists():
        path.parent.mkdir(exist_ok=True, parents=True)
        try:
            request = Request(url, headers={"User-Agent": "TobaWalk/1.0 (local map project)"})
            with urlopen(request, timeout=45) as result:
                path.write_bytes(result.read())
        except HTTPError as err:
            if err.code != 404 or not allow_missing:
                raise
            path.touch()
    return path


def parse_osm(name, bounds):
    root = ET.parse(fetch(name + ".osm", OSM + bounds)).getroot()
    for node in root.iter("node"):
        NODES[int(node.get("id"))] = local(float(node.get("lat")), float(node.get("lon")))
    for way in root.iter("way"):
        tags = {tag.get("k"): tag.get("v") for tag in way.findall("tag")}
        points = [NODES[int(n.get("ref"))] for n in way.findall("nd")]
        WAYS[int(way.get("id"))] = (tags, points)


def points(way):
    return WAYS[way][1]


def ring(poly):
    return [(round(x, 2), round(z, 2)) for x, z in list(poly.exterior.coords)[:-1]]


def pieces(geom):
    return [p for p in geo.get_parts(geom) if isinstance(p, Polygon) and p.area > .01]


def coastlines():
    # The lightweight C23 chains prepared for the bay diorama are too coarse
    # for piers. Join them to the OSM trace near the two matching headlands.
    source = Path(os.environ.get("TOBA_MLIT", Path.home() / "toba3d/coastline.json"))
    coast = [[local(lat, lon) for lon, lat in line] for line in json.loads(source.read_text())]
    coast_part = lambda *ids: [p for i in ids for p in coast[i]]
    harbour = [p for i in [343798006, 131049989, 131053410, 131048683,
                          131050391, 131050951, 131051257] for p in points(i)[::-1]]
    west = points(131050701)
    splice = min(range(len(west)), key=lambda i: hypot(west[i][0] + 659, west[i][1] + 1224))
    shore = (coast_part(1, 2, 3, 4, 5, 7, 8) + west[:splice + 1][::-1] + harbour
             + coast[9][52:] + coast_part(10, 11, 12) + [(-12000, 9300)])
    mainland = Polygon(shore).buffer(0).intersection(EXTENT)
    assert mainland.contains(Point(53, 14))
    # OSM relation 9578140 follows the entire coast of Sakatejima.
    sakate = [p for i in [131051034, 799561505, 131049821, 131049878, 131063921,
                          131050702, 131055490, 131048940, 131052224, 131048330,
                          131048853, 131053776, 131050344] for p in points(i)]
    assert sakate[0] == sakate[-1]
    outlines = [points(131049872), sakate, coast_part(20, 21)]
    outlines += [p for tags, p in WAYS.values() if tags.get("natural") == "coastline"
                 and p[0] == p[-1] and p != points(131049872)]
    outlines += [p for p in coast if p[0] == p[-1]]
    port, *outlying = sorted(pieces(mainland), key=lambda p: -p.area)
    polygons = [port]
    for path in outlines:
        polygons.extend(pieces(Polygon(path).buffer(0).intersection(EXTENT)))
    return [p.simplify(.08) for p in polygons + outlying]


def tile_xy(x, z, zoom):
    n = 1 << zoom
    return (n * (ORIGIN[1] + x/MX + 180) / 360,
            n * (1 - asinh(tan(radians(ORIGIN[0] - z/MZ))) / pi) / 2)


def tiles(bounds, zoom):
    west, north, east, south = bounds
    a, b = tile_xy(west, north, zoom)
    c, d = tile_xy(east, south, zoom)
    return [(x, y) for x in range(floor(a), floor(c)+1) for y in range(floor(b), floor(d)+1)]


def gsi(layer, zoom, x, y, ext="png"):
    name = f"{layer}/{zoom}/{x}/{y}.{ext}"
    return fetch(name, GSI + name, True)


@lru_cache(None)
def dem(zoom, x, y):
    path = gsi("dem5a_png" if zoom == 15 else "dem_png", zoom, x, y)
    if not path.stat().st_size:
        return np.zeros((256, 256))
    data = np.array(Image.open(path).convert("RGB"), dtype=np.int32)
    h = data @ np.array([65536, 256, 1])
    h[h == 1 << 23] = 0
    h[h > 1 << 23] -= 1 << 24
    return h / 100


def sample_dem(x, z, zoom):
    n = 1 << zoom
    a = n * (ORIGIN[1] + x/MX + 180) / 360
    b = n * (1 - np.arcsinh(np.tan(np.radians(ORIGIN[0] - z/MZ))) / pi) / 2
    h = np.zeros_like(x, dtype=float)
    keys = a.astype(np.int64) * n + b.astype(np.int64)
    with ThreadPoolExecutor(3) as pool:
        jobs = [(k, pool.submit(dem, zoom, int(k//n), int(k % n))) for k in np.unique(keys)]
        for k, job in jobs:
            used = keys == k
            h[used] = map_coordinates(job.result(), [(b[used] % 1) * 256 - .5,
                                                    (a[used] % 1) * 256 - .5],
                                      order=1, mode="nearest")
    return h


def heights(xz):
    x, z = xz.T
    # Suppress small differences between pavement, reclaimed quays, and
    # surface artefacts on bridges. Preserve the relief of the surrounding hills.
    near = (x >= -650) & (x < 600) & (z > -850) & (z < 1100)
    h = sample_dem(x, z, 13)
    h[near] = sample_dem(x[near], z[near], 15)
    h -= 2.4
    h[near] *= np.clip((h[near]-2.7)/4, 0, 1)
    # Flatten the occupied strip at the Kintetsu embankment and Route 42.
    occupied = ((x > np.interp(z, [-560, -190, -100, 30, 85, 110, 260, 340, 450, 490,
                                   570, 650, 690, 930],
                               [50, -110, -220, -80, 65, 90, 85, 85, 113, 118,
                                160, 208, 230, 217]))
                & (x < 243) & (z > -555) & (z < 940))
    h[occupied] = 0
    return np.maximum(h, 0).round(2)


def terrain(polygons):
    # Intersect with a multiresolution grid *before* triangulation, keeping
    # both the detailed quay outlines and a low-cost mesh in the far hills.
    def axis(steps):
        return np.unique(np.concatenate([np.arange(a, b, step) for a, b, step in steps]))
    xs = axis([(-6100, -2100, 135), (-2100, -500, 40), (-500, 550, 8),
               (550, 2350, 32), (2350, 7400, 98)])
    zs = axis([(-6250, -1900, 114), (-1900, -700, 40), (-700, 1120, 8),
               (1120, 2350, 40), (2350, 6400, 110)])
    tri_points = []
    for area in polygons:
        x1, z1, x2, z2 = area.bounds
        ix = np.where((xs[:-1] < x2) & (xs[1:] > x1))[0]
        iz = np.where((zs[:-1] < z2) & (zs[1:] > z1))[0]
        i, j = np.meshgrid(ix, iz)
        cells = geo.box(xs[i], zs[j], xs[i+1], zs[j+1]).ravel()
        geo.prepare(area)
        full = geo.contains(area, cells)
        base = geo.get_coordinates(cells[full]).reshape(-1, 5, 2)
        tri_points.extend([base[:, [0, 1, 2]], base[:, [2, 3, 0]]])
        edge = cells[~full & geo.intersects(area, cells)]
        cut = geo.intersection(area, edge)
        detail = geo.constrained_delaunay_triangles(cut)
        tri_points.append(geo.get_coordinates(detail).reshape(-1, 4, 2)[:, :3])
    raw = np.vstack(tri_points)
    vertices, ids = np.unique(raw.reshape(-1, 2).round(3), axis=0, return_inverse=True)
    ids = ids.reshape(-1, 3)
    ab, ac = raw[:, 1]-raw[:, 0], raw[:, 2]-raw[:, 0]
    reverse = ab[:, 0]*ac[:, 1] > ab[:, 1]*ac[:, 0]
    ids[reverse] = ids[reverse, ::-1]
    h = heights(vertices)
    pos = np.column_stack([vertices[:, 0], h, vertices[:, 1]])
    # The DEM can meet a cliff or sea wall above quay height. Keep the
    # exposed edges of the clipped mesh, including vertices between survey
    # points. The viewer closes these down to the tops of the revetments.
    edges = ids[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2)
    edges, counts = np.unique(np.sort(edges, axis=1), axis=0, return_counts=True)
    cliffs = edges[(counts == 1) & (h[edges].max(axis=1) > 0)]
    print(f"Terrain: {len(pos)} vertices, {len(ids)} triangles, max {h.max()} m above quay")
    with (OUTPUT / "terrain.bin").open("wb") as out:
        out.write(struct.pack("<II", len(pos), len(ids)))
        out.write(pos.astype("<f4").tobytes())
        out.write(ids.astype("<u4").tobytes())
        out.write(cliffs.astype("<u4").tobytes())
    return pos, ids


def map_shading(polygons, terrain_data):
    """Derive the relief tint on both maps from the very same terrain mesh."""
    xyz, triangles = terrain_data
    cells = xyz[triangles]
    region = box(-1920, -1180, 2100, 1600)
    mainland = geo.union_all(polygons).intersection(region)
    x, h, z = cells.mean(axis=1).T
    near = (abs(x) < 2200) & (abs(z) < 1700)

    def outlines(shapes):
        result = []
        for p in pieces(shapes.intersection(mainland)):
            if p.area < 100:
                continue
            p = p.simplify(3.2)
            holes = [ring(Polygon(r)) for r in p.interiors if Polygon(r).area > 500]
            result.append([ring(p), *holes])
        return result

    cover = []
    for tags, path in WAYS.values():
        if (tags.get("natural") in ("wood", "grassland", "scrub")
                or tags.get("landuse") in ("forest", "grass")) and path[0] == path[-1]:
            cover.append(Polygon(path).buffer(0))
    result = []
    for height in [5, 34]:
        points = cells[near & (h > height)][:, :, [0, 2]]
        hills = geo.union_all(geo.polygons(points))
        # Remove sub-pixel terrain slivers for the small north-up map.
        hills = hills.buffer(11, quad_segs=3).buffer(-11, quad_segs=3)
        result.append(outlines(hills))
    return [result[0], outlines(geo.union_all(cover)), result[1]]


def gsi_buildings():
    """GSI experimental vector building polygons where OSM has no outline."""
    zoom = 16
    region = box(-590, -780, 560, 1080)
    for tx, ty in tiles(region.bounds, zoom):
        path = gsi("experimental_bvmap", zoom, tx, ty, "pbf")
        if not path.stat().st_size:
            continue
        layers = mapbox_vector_tile.decode(path.read_bytes(), default_options={"y_coord_down": True})
        if "building" not in layers:
            continue
        layer = layers["building"]

        def project(p):
            x = (tx + p[0]/layer["extent"]) / (1 << zoom)
            y = (ty + p[1]/layer["extent"]) / (1 << zoom)
            return local(degrees(atan(sinh(pi*(1-2*y)))), x*360-180)

        for item in layer["features"]:
            shape = item["geometry"]
            if shape["type"] not in ("Polygon", "MultiPolygon"):
                continue
            polys = shape["coordinates"] if shape["type"] == "MultiPolygon" else [shape["coordinates"]]
            for part in polys:
                poly = Polygon([project(p) for p in part[0]]).buffer(0).simplify(.3)
                if region.contains(poly.centroid) and poly.area > 22 and poly.geom_type == "Polygon":
                    yield poly, item["properties"]["ftCode"]


def buildings(polys, streets, route):
    mask = box(-680, -820, 1850, 1200)
    records, shapes = [], []
    mainland = polys[0]
    for i, (tags, path) in WAYS.items():
        kind = tags.get("building")
        if not kind or len(path) < 4:
            continue
        shape = Polygon(path).buffer(0)
        if not mask.contains(shape.centroid) or shape.is_empty or shape.geom_type != "Polygon":
            continue
        levels = tags.get("building:levels", "")
        records.append([i, kind, int(levels) if levels.isdigit() else 0, ring(shape)])
        shapes.append(shape)
    osm_count = len(records)
    # The GSI and OSM data have different surveys. Do not duplicate or
    # straddle OSM buildings, cross the walking line or obstruct a street.
    no_fill = [shape.buffer(1) for shape in shapes]
    no_fill += [route.buffer(4), box(-145, -100, 117, 48), box(108, -32, 191, 7)]
    # Blue-tiled annex detailed separately with the aquarium facade.
    no_fill += [box(233, 587, 242, 597)]
    no_fill += [LineString(s[-1]).buffer(1.4 if s[1] in ("footway", "path", "steps") else 3.2)
                for s in streets if s[1] != "rail"]
    occupied = geo.union_all(no_fill)
    geo.prepare(occupied)
    geo.prepare(mainland)
    added = []
    for p, code in gsi_buildings():
        if occupied.intersects(p) or not mainland.contains(p):
            continue
        if any(other.intersects(p) for other in added):
            continue
        added.append(p)
        records.append([-len(added), "gsi", 0 if code == 3101 else 3, ring(p)])
        shapes.append(p)
    print(f"Buildings: {osm_count} OSM and {len(added)} GSI")
    coords = np.array([(p.centroid.x, p.centroid.y) for p in shapes])
    for record, y in zip(records, heights(coords)):
        record.append(round(float(y), 1))
    return records


def paths():
    roads = []
    parks = []
    mask = box(-560, -760, 900, 1120)
    for i, (tags, coords) in WAYS.items():
        kind = tags.get("highway") or tags.get("railway")
        if not kind:
            if tags.get("leisure") == "park":
                kind = "park"
            elif tags.get("amenity") == "parking":
                kind = "parking"
            elif tags.get("man_made") in ("pier", "bridge"):
                kind = tags["man_made"]
            if kind and mask.intersects(LineString(coords)):
                parks.append([i, kind, coords])
            continue
        if tags.get("tunnel") == "yes":
            continue
        if kind == "platform":
            parks.append([i, kind, coords])
            continue
        clipped = LineString(coords).intersection(mask)
        for segment in geo.get_parts(clipped):
            if segment.length > .1:
                roads.append([i, kind, tags.get("bridge") == "yes",
                              [(round(x, 2), round(z, 2)) for x, z in segment.coords]])
    return roads, parks


def itinerary():
    # Surveyed paths in walking order. Use the southern arc around the basin
    # and stay on the public footway along Route 42 at Mikimoto Parking.
    route = []
    for part in (
        [(54.5, 15.35)], points(183569497)[3:8], points(1353174148), [(132, 4.9), (137.3, 1.9)],
        points(183549833)[3::-1], points(183549841), points(183549842)[6:],
        points(183549839)[1:3], [(206.05, 151.9), (205.6, 155.2), (201.1, 158.6)],
        points(464478745)[1:],
        [(166.45, 366.45)], points(1135984217), points(183549837)[1:18],
        [(222.5, 591.5), (227.2, 597.75)]
    ):
        for p in part:
            if not route or p != route[-1]:
                route.append(p)
    line = LineString(route)
    print(f"Waterfront walk {line.length:.1f} m")
    return route


def build():
    OUTPUT.mkdir(exist_ok=True)
    parse_osm("toba", "136.834,34.475,136.855,34.493")
    parse_osm("sakate", "136.855,34.480,136.869,34.492")
    polygons = coastlines()
    mesh = terrain(polygons)
    shading = map_shading(polygons, mesh)
    # Anchor the bay caption to a vertex of the rendered island. The
    # second island after Pearl Island is OSM relation 9578140.
    vertices = mesh[0]
    sakate = vertices[geo.contains_xy(polygons[2], vertices[:, 0], vertices[:, 2])]
    peak = sakate[sakate[:, 1].argmax()].round(3).tolist()
    roads, areas = paths()
    route = itinerary()
    line = LineString(route)
    records = buildings(polygons, roads, line)
    land = polygons[0]
    assert land.contains(line), f"Off shore! {line.difference(land)}"
    print(f"Coast clearance: {land.exterior.distance(line):.2f} m")
    for i, kind, _, outline, _ in records:
        distance = Polygon(outline).distance(line)
        if distance < .8:
            print("Check footprint", i, kind, distance)
    crossings = [i for i, kind, _, _ in roads
                 if kind == "footway" and WAYS[i][0].get("footway") == "crossing"]
    data = dict(origin=ORIGIN, metres=[MX, MZ], route=route,
                shore=points(131053410), land=[ring(p) for p in polygons], shading=shading,
                roads=roads, crossings=crossings, areas=areas, buildings=records,
                fountain=NODES[1939488691], ferry=NODES[2525966140], sakatePeak=peak,
                river=points(183972083), excursion=points(183704422),
                isewan=points(30263603)[:13])
    (OUTPUT / "toba.json").write_text(json.dumps(data, separators=(",", ":"))+"\n")


if __name__ == "__main__":
    build()
