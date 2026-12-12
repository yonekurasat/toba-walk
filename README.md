# Toba Walk · 鳥羽

A first-person walk from Toba Station to Toba Aquarium in Mie, Japan. The 780 m route crosses the station forecourt, curves around the dolphin fountain, follows Kamome Promenade beside the bay and passes the entrance to Mikimoto Pearl Island. The map also lets you visit both ferry terminals.

## Run locally

From this directory, start the server with `python3 app.py` and open [localhost on port 8009](http://localhost:8009/). Use Python 3.9 or newer and a browser with WebGL 2. The Python server uses the standard library. Three.js, the fonts, the textures and the prepared geographic data are included. There is no installation step, API key or runtime dependency on a map service.

For a background start, use a shell on the host with port 8009 free.

```sh
cd ~/toba-walk
nohup python3 app.py </dev/null >server.log 2>&1 &
echo $! >server.pid
curl -sS --retry 4 --retry-connrefused -o /dev/null -w 'HTTP %{http_code}\n' http://127.0.0.1:8009/
```

To restart, stop the existing `python3 app.py` process serving 8009, then repeat the command above. Use Ctrl+C for a foreground server. For a background server, check the process and port on the host first. A saved process ID can be stale or belong to another container. Port 8008 belongs to the separate bay diorama.

## Walk

You start looking towards the station entrance. **Turn right** to face the orange arrow and head across the forecourt towards the dolphin fountain. The next leg turns south with the sea on your left. The small map is north-up. Its teal pointer shows your direction and the dashed orange line follows the footpath. The number above the street is the distance to the next stop along the route. If you leave the path, the indicator points back towards it.

| Control | Action |
| --- | --- |
| W A S D | Walk forward, left, back and right relative to your view |
| Click the scene, then move the mouse | Look around with pointer lock. Use Esc to release the mouse |
| Drag the scene or use the arrow keys | Look around with the pointer free |
| Shift | Run or speed up the guide |
| G or **Guided walk** | Join the nearest point on the route, pause or resume. After arrival or at a ferry stop the button returns you to the station |
| M or the round map | Open the route map. Select a name or a numbered pin to jump to its viewpoint |
| R | Return to the station |
| H | Hide or restore the interface |
| F | Toggle full screen where the browser allows it |
| ? or / | Show the controls |
| Speaker icon | Toggle wind, surf, fountain, footsteps and gulls. Sound starts muted |

**On touchscreens**, drag the left stick to move. Push it to the edge to go faster. Swipe the scene with another finger to turn. Tap the map or the guide button to travel without a keyboard.

The guide takes about 3 minutes 47 seconds, or 1 minute 53 seconds with Shift. The arrow fades briefly when the guide turns to show a landmark. Look across the water from the middle of Kamome Promenade to see **Sakate Island (坂手島)** labelled on its ridge. The label follows the highest terrain sample inside the island's mapped shoreline.

You can look around as the guide goes. Moving with the keys or stick takes over immediately. Opening the map or help pauses the walk. The system reduced-motion preference disables head bob and most automatic sightseeing turns.

## Where the walk is

The route was checked against the [aquarium's access information](https://aquarium.co.jp/eigyo/), [Toba City's waterfront description](https://www.city.toba.mie.jp/soshiki/kanri/gyomu/2/1276.html) and the street and building geometry in OpenStreetMap. The aquarium describes the real walk as about ten minutes. The scene uses faster walking speeds.

The supplied coordinates were treated as starting references. In the downloaded data the station is farther north, and the route heads east to the bay and then mostly **south**. The original three coordinates and their mapped counterparts are listed in latitude, longitude order. For buildings, the reference point below is the footprint centroid.

| Place | Supplied position | Mapped reference and position |
| --- | --- | --- |
| Toba Station | 34.4842, 136.8443 | [Kintetsu station](https://www.openstreetmap.org/node/332578744) at 34.4867812, 136.8430635, about 308 m away. [JR station](https://www.openstreetmap.org/node/265822795) at 34.4864552, 136.8427403 |
| Dolphin fountain | — | [Sculpture and fountain](https://www.openstreetmap.org/node/1939488691) at 34.4868807, 136.8446070 |
| Toba Aquarium | 34.4817, 136.8455 | [Main wing](https://www.openstreetmap.org/way/183967154) at 34.4819291, 136.8454135, about 27 m away. The entrance is between this building and the [south wing](https://www.openstreetmap.org/way/183967144) |
| Ise Bay Ferry | 34.4810, 136.8450 | [Ticket office](https://www.openstreetmap.org/node/6215361885) at 34.4804757, 136.8468131, about 176 m away. The [ferry berth](https://www.openstreetmap.org/node/2525966140) is at 34.4808650, 136.8470858 |
| Toba Marine Terminal | — | The separate [northern terminal](https://www.openstreetmap.org/way/183719455) is at 34.4903319, 136.8449451 |

The camera starts on the forecourt of the [station building](https://www.openstreetmap.org/way/183309090) at **34.486662, 136.843593**. The endpoint is outside the aquarium entrance at **34.481411, 136.845474**. Each map choice puts the camera at a pedestrian viewpoint looking towards the landmark.

The route uses the [forecourt path](https://www.openstreetmap.org/way/183569497), [crosswalk](https://www.openstreetmap.org/way/1353174148), fountain paths, seafront deck, [Route 42 footway](https://www.openstreetmap.org/way/464478745) and [aquarium approach](https://www.openstreetmap.org/way/183549837). Short manually aligned segments join the mapped ways and provide clearance at the fountain, bends and doors. The resulting polyline is 782 m. Rounding the immediate corners for the camera gives 780 m.

## Map sources and credits

- **© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)**. The OSM-derived geographic database is available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Two small [Toba](https://api.openstreetmap.org/api/0.6/map?bbox=136.834,34.475,136.855,34.493) and [Sakate](https://api.openstreetmap.org/api/0.6/map?bbox=136.855,34.480,136.869,34.492) extracts from the OSM map API supplied 737 building outlines, 320 street, path and rail segments, shorelines, piers and other features. Both on-screen maps use the prepared geometry.
- **Geospatial Information Authority of Japan (国土地理院)**. The terrain is processed from [GSI elevation tiles](https://maps.gsi.go.jp/development/ichiran.html) using `dem5a_png` at zoom 15 near town and `dem_png` at zoom 13 farther out. The relief also shades the maps. A further 434 footprints come from the [GSI experimental vector map](https://maps.gsi.go.jp/development/vt.html) building layer, `experimental_bvmap` at zoom 16. These fill gaps in OSM after filtering out overlaps with buildings, streets and the walk. [GSI usage information](https://maps.gsi.go.jp/help/use.html).
- **Ministry of Land, Infrastructure, Transport and Tourism (国土交通省)**. The outer coast and islands use [National Land Numerical Information, coastline C23](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-C23.html), processed from the existing `~/toba3d/coastline.json`. This project only read that file. The more detailed [local quay](https://www.openstreetmap.org/way/131053410), [Pearl Island](https://www.openstreetmap.org/way/131049872) and [Sakatejima](https://www.openstreetmap.org/relation/9578140) outlines come from OSM.
- **Buildings across the bay**. The sloping hotel wings use OSM footprints and GSI elevations, with the silhouettes informed by the published [Ocean Wing](https://www.tobahotel.co.jp/facility/) and [Harbor Wing](https://www.tobahotel.co.jp/facility/harbor/) plans and the [Toba Seaside Hotel facilities](https://www.tobaseasidehotel.co.jp/facilities/).
- **Art and code**. Buildings, dolphin sculptures, visitors, boats, vehicles, trains, gulls and street furniture are original 3D models generated in JavaScript. The [surface artwork notes](tools/artwork.md) document the generated sky, foliage, paving, wood and otter poster. Signs are typeset locally. Audio is synthesized in the browser. Three.js r170 is included under the [MIT license](vendor/three.LICENSE.txt). [Outfit](assets/fonts/Outfit-OFL.txt) and a Japanese subset of [Noto Sans JP](assets/fonts/NotoSansJP-OFL.txt) use the SIL Open Font License.

## Scope and approximations

- The detailed walking area follows the mainland waterfront from the Marine Terminal to the Ise Bay Ferry. Building interiors, stairs up to the platforms and aquarium, the Pearl Island bridge and offshore islands are scenery. The route ends at the aquarium steps. A land test, district boundary, railings and collision shapes keep the walker out of the sea and most solid objects. Small decorations and some street edges are passable.
- The site plan comes from mapping. Landmark silhouettes, colours, signs, clocks, ornamentation, facade dimensions, tree positions and street furniture are visual interpretations of reference photographs. Ordinary buildings use mapped footprints with estimated heights, windows and roofs where records lack detail. Visitors, boat and vehicle types, routes within the harbour, traffic signals, schedules, sound and lighting are illustrative. Walking visitors and moving cars slow down for the player. This is an exploration scene. Use current local information for real travel.
- Coordinates use a local tangent approximation centred on 34.4868, 136.8430, with 91,850 m per degree of longitude and 110,930 m per degree of latitude. One scene unit represents one metre. X points east, Z south and Y up. Pavements and quays are levelled for walking, with the sea 2.4 m below the walking plane. Terrain is resampled more coarsely in the distance, and forests are stylized.
- Desktop browsers with graphics acceleration work best. On detected software WebGL, the scene lowers its resolution during movement and restores multisampling when still. Slow graphics drivers can cause input lag. Image quality and frame rate vary with the device.

## Development and verification

The browser loads `index.html` and ES modules from `src/`. The committed `data/toba.json` includes route points, local geometry and map shading. Positive building IDs are OSM ways and negative IDs mark supplementary GSI buildings. The `crossings` array identifies ways tagged `footway=crossing`. The scene uses the road centre lines and estimated carriageway widths to place the stripes. `data/terrain.bin` contains the terrain vertices, triangle indices and elevated coastline edges. A fresh checkout can serve these files directly.

Run the geometry and movement tests from the project directory with Node.js 22.7 or newer.

```sh
node --test tests/*.test.mjs
```

The optional browser checks need Playwright and a running server. Set `CHROMIUM_EXECUTABLE` if using your own Chromium binary. Set `TOBA_SCREENSHOTS` to a directory to save screenshots.

```sh
npm install --prefix /tmp/toba-browser playwright
/tmp/toba-browser/node_modules/.bin/playwright install chromium --no-shell
export NODE_PATH=/tmp/toba-browser/node_modules
node tests/browser.cjs
TOBA_FULL_WALK=1 node tests/browser.cjs
TOBA_FULL_WALK=touch node tests/browser.cjs
TOBA_FULL_WALK=manual node tests/browser.cjs
```

The first browser run checks desktop and touch controls, map buttons and pins, graphics recovery, the WebGL requirement message and local asset loading. The next two travel the entire route in real time at running and normal guide speeds, verify arrival and return to the station. The last run keeps the guide off. It holds W and Shift, reads the direction arrow, and sends synthetic relative mouse movements through the pointer-lock handler. It releases W on the arrival frame, checks the stopping distance and resets with R.

The tests use the full Playwright Chromium binary in headless mode with software graphics. The standalone headless shell can generate spurious mouse events during long pointer captures. Touch emulation cannot verify the performance of a physical phone.

### Optional map rebuild

The preparation script has separate Python dependencies. To regenerate the two data files, use Python 3.12, a copy of the prepared MLIT coastline file and internet access on the first run.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r tools/requirements.txt
TOBA_MLIT="$HOME/toba3d/coastline.json" .venv/bin/python tools/build_map.py
node --test tests/*.test.mjs
```

Downloaded extracts and tiles are cached under `.cache/` by default. Set `TOBA_CACHE` to reuse another cache. The script and the model details use specific OSM way IDs and vertex ordering from this snapshot. Review upstream edits and visually check the route after a rebuild.

### History in the supplied workspace

The workspace mounted the original `.git` as read-only. The commits for this delivery are in a separate Git directory, `.history`, in the same project. To inspect them here, run `git --git-dir=.history --work-tree=. log --oneline`. The accompanying `toba-walk.bundle` contains the same commits. To get an ordinary Git checkout in a new directory, run the following command from this workspace.

```sh
git clone ./toba-walk.bundle ../toba-walk-history
```
