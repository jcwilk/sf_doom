# 16th Street Mission BART — level layout spec

Private level-design reference only. Do not ship Subwaynut images or other reference photos as game assets.

**Sources:** [OSM] = tagged or measured from `osm_16th_mission.json`. [Stills] = photos in `stills/` or previously collected photos in the parent `refs/` folder. [Guess] = estimated or proposed game dimension. No video frames were available: YouTube returned HTTP 429 and a bot check, so nothing below is derived from video.

## 1. Coordinates

- Origin: intersection of the Mission St and 16th St centerlines, **37.765052, -122.4196893** (OSM node 65345359). [OSM]
- World coordinates: **(X, Z)** in meters, **+X east, +Z north**. Height is Y: street = 0.
- The streets are almost axis-aligned. Mission St runs **4.4° west of true north**; 16th St is perpendicular to it. [OSM]
- This spec mostly uses street-aligned **[u, v]**: u = east across Mission, v = north along Mission. Convert with:
  - `X = 0.99706·u − 0.07665·v`
  - `Z = 0.07665·u + 0.99706·v`
  - For a simpler first level, build the whole station axis-aligned: the maximum offset is only about 4 m at 50 m from the origin.
- Vertical levels: street **Y=0**, mezzanine **Y=−8 m**, platform **Y=−13.5 m**. [Guess] OSM confirms two underground levels (−1 and −2) and marks the entrance stairs as two flights (0 → −0.5 → −1).

## 2. Streets and sidewalks

| Street | Layout |
|---|---|
| **Mission St**, u≈0 | Two-way asphalt, overhead trolleybus wires. Usually **3 lanes**: 1 northbound and 2 southbound, including a designated bus lane. Near the intersection (v≈−72 to +27) OSM marks **4 lanes**; just north of 16th, 1 northbound + 3 southbound. [OSM] |
| **16th St**, v≈0 | Two-way asphalt, trolleybus wires. **3 lanes** near Mission: 2 westbound and 1 eastbound. East of u≈100 it becomes 4 lanes, 2 each way. [OSM] |
| Sidewalks | Concrete on both sides of both streets, mapped as separate ways. Mission sidewalk centerlines are at u≈−11 and +9 to +10; 16th sidewalk centerlines are at v≈+11 to +12 and −9. Four signalized zebra crosswalks surround the intersection. [OSM] |

- OSM has **no road or sidewalk width tags**. Building faces put Mission's property lines roughly **24–25.5 m apart** (u≈−12.5 and +12.5) and 16th's roughly **23–24 m apart** (v≈−10.3 and +13.4). [OSM]
- Recommended cross-section for both streets: **curb-to-curb roadway 16 m** (curbs at ±8 m from the centerline), **3.1–3.3 m travel lanes**, and **3.5–4.5 m sidewalks** between curb and normal building fronts, merged into the wider plazas. Curb height 0.15 m. [Guess]
- Asphalt is gray with white crosswalk bars and yellow or red curb-lane markings; use a lighter diagonal band of paving along the plaza–sidewalk transition. [Stills]

## 3. Plazas

OSM does not contain plaza polygons. The extents below are inferred from the setbacks between buildings and the mapped paved paths. [OSM + Guess]

- **Northeast plaza:** approximately rectangular, **u 7.5 to 39, v 7.5 to 37**, about **31 × 30 m including sidewalk strips (~940 m²)**. North edge is the low building at v≈37–39. OSM shows open space to the east as well; treat u≈39 as a soft edge or add a fence. Paved paths run along its east and north sides. [OSM + Guess]
- **Southwest plaza:** approximately rectangular, **u −43.5 to −7.5, v −41.5 to −7.5**, about **36 × 34 m including sidewalk strips (~1,200 m²)**. Wells Fargo closes the west side; low buildings close the south side. A broad paved path wraps around the back of the entrance. [OSM + Guess]
- Paving: large alternating **light-gray and dark-gray checkerboard squares**, roughly 1.2–1.5 m; some areas are plain light concrete. Two-tier concrete seat ledges wrap around the entrance perimeter. [Stills; square size Guess]
- Mission Pit Stop public toilet: small structure at the north edge of the SW plaza, **[−34.6, −9.4]**, about 4.5 × 2.6 m. [OSM]

## 4. Entrance pits

Both entrances have **three parallel lanes: two concrete/tile stair flights and one escalator**, separated by heavy concrete dividers. The upper flight is open to the sky; the lower flight continues under the plaza. [OSM, Stills]

### Northeast entrance — recommended starting entrance
- Open pit: **u 21.1 to 33.7, v 17.9 to 26.7 → 12.5 m long × 8.7 m wide**. Top/open end is on the **east**, near OSM node **(X=31.8, Z=24.8)**. [OSM]
- Descend **west**, toward Mission St (bearing 266°). [OSM]
- From south to north: **down escalator at v≈20.1**, stair at **v≈22.3**, stair at **v≈24.6**. [OSM]
- Covered lower flight: u 21.1 → 12.4, about **8.7 m**. Total horizontal run **≈21 m**. A short corridor then turns west into the unpaid mezzanine at **[6.8, 22–25]**. [OSM]

### Southwest entrance
- Open pit is diagonal, about **15.5 m long × 8.5 m wide**. Top/open end is at the southwest, around **(X=−32, Z=−34)**. [OSM]
- Descend **northeast toward the intersection** (bearing ≈41.5°), passing under the plaza at about **[−23.3, −20.7]**. [OSM]
- **Up escalator on the northwest side**; two stair flights to its southeast, one with a bicycle ramp. [OSM]
- Covered lower flight **≈5.5 m**, reaching the mezzanine around **[−18 to −21, −15.5 to −18.8]**. Total horizontal run **≈21 m**. [OSM]
- OSM repeats `step_count=54` on several SW stair segments. Don't build 54 steps per flight. Use about **46–48 steps total** across both flights for an 8 m drop. [OSM tag; step count Guess]

### Shared entrance construction
- Individual widths: stairs about **2–2.5 m**, escalator about **1–1.2 m**, concrete dividers 0.4–0.6 m. Stairs are red-brown treads with yellow nosing; escalators have stainless-steel sides and black handrails. [Stills; widths Guess]
- Walls: raw gray concrete in the open pit, angled retaining walls beside the stairs. In the covered section, gray fluted walls carry **cream geometric relief sculptures** (circles, rectangles, overlapping panels). [Stills]
- **Railing:** surrounds both long sides and the far/lower end; the top end stays open. Black metal frame with **bright blue top rail**, concrete posts with rounded blue caps, and cut-metal **papel-picado panels** in yellow, orange, green, red, blue, pink and purple. Height about 1.1–1.2 m; panels about 1.5–2 m wide. [Stills; dimensions Guess]
- **Mosaic band:** across the **far/lower end of the open pit**, on the vertical fascia where the stairs go underground, spanning the full opening. In `entrance_transitwiki.jpg` this is a wide figural mosaic of tan, brown, gray and muted blue tiles, about **5–6 m wide × 1.5–2 m tall**, flanked by narrow fluted borders. The NE entrance photos from 2020 show a blue advertising panel in the same position. [Stills; dimensions Guess]
- **Street elevator:** OSM places a **3.2 × 2.8 m** elevator building in the NE plaza at **(X=12.3, Z=31.8)**, northwest of the pit, connecting directly to level −1. Subwaynut's text instead says the NW corner; follow the mapped footprint. [OSM, Stills]

## 5. Building street walls

Frontages and heights are from OSM footprints; stories are estimated as roughly 3.5–4 m per floor unless levels are tagged. Colors and materials are from stills where identified. Businesses are historical records or photo observations, not a current directory.

### Northwest block
- **Mission west side:** 3000–3008 16th St corner building, v 13.4–31.9 (**18.5 m**), 17 m (~4 stories). In the NE entrance photos this is the blue-gray, white-trimmed corner building with regular rectangular windows and a cornice. Next, 1968–1984 Mission, v 31.8–62.7 (**31 m**), 8 m (~2 stories). Then v 65.5–123 (**58 m**), height untagged; use 2–3 stories. [OSM, Stills; last stories Guess]
- **16th north side:** 3000–3008 16th corner, then u −49.2 to −31.4 (**18 m**, 10 m, ~3 stories), u −59.4 to −42.1 overlap/adjacent (**~17 m**, 10 m), u −69 to −59.3 (**~10 m**, 12 m). Ground floor toward the west: Eco Wireless, Casa Latina Market, Dollar On Up, **Taqueria Los Cayotes** near **[−64, 15]**. [OSM]

### Northeast block
- Mission east side and north side of NE plaza: one large low building, v 37.3–87 (**~50 m**), u 12.5–38.8, **6 m high (~1–2 stories)**. Gray walls and a yellow corner structure with multicolored glass panels appear behind the intersection. **Walgreens**, with big red script signage on gray walls, is probably this building; exact footprint assignment is a guess. [OSM, Stills; assignment Guess]
- Further north on Mission east side: v 92–101 (**8 m** frontage, 8 m high), v 100–116 (**16 m**, 12 m), v 115–131 (**~14 m**, 12 m); Fida Market and MediThrive near v≈109. [OSM]
- 16th north side east of the NE plaza: no nearby building frontage is mapped in this OSM extract. Don't invent a detailed block there; a simple backdrop is enough. [OSM]

### Southeast block
- **Mission east side:** 2017 Mission / Berek Winter corner, v −40.7 to −10.3 (**30 m**), 14 m (~3–4 stories). Ground floor: U.S. Bank at the corner, Cricket Wireless, Smoker Friendly, Great Image Salon, Kitava Kitchen. [OSM]
- Mission Plaza, v −101.4 to −40.5 (**61 m**), 14 m (~4 stories): Bank of America ATM, Mi Tierra Market, The Sandwich Place, clothing and hair salons. [OSM]
- v −124.4 to −101.3 (**23 m**), 11 m, **3 tagged levels**; v −132 to −124 (**8 m**), 12 m. [OSM]
- **16th south side:** Berek Winter corner u 11.7–45.3, then 2973 16th u 45.2–60.4 (**15 m**, 19 m), Victoria Theatre u 60.3–76.8 (**16.5 m**, 13 m). [OSM]

### Southwest block
- **16th south side:** west of the SW plaza, **Wells Fargo**, 3027 16th, u −61.8 to −43.3 (**18.5 m**), extending v −39.9 to −10.5 (**29 m facing the plaza**). 6 m high: low beige facade with red Wells Fargo sign and recessed windows/doors. [OSM, Stills]
- **Mission west side**, moving south from the plaza: small buildings at v −41.4 to −48.5 (**7 m**, 7 m high), −48.3 to −55.6 (**7 m**, 7 m), Union Hotel −55.4 to −62.7 (**7 m**, 13 m), −62.6 to −70.2 (**8 m**, 10 m), −70.1 to −76.9 (**7 m**, 5 m). Ground floors include Aramex, **Vallartas Taco Bar**, Yangtze Market and Western Donut. [OSM]
- Further south, mostly **7–8 m frontages**, 6–12 m high, including Castillito Yucateco near v≈−102. A more distant taqueria, New Castillito, is near v≈−160. [OSM]

**Facade treatment:** continuous street wall with little or no gap between lots. Mix flat stucco facades in salmon, purple, orange, cream, blue-gray and dusty pink with a few Victorian bay-window fronts and cornices. Ground floors: ~4 m high, glass storefronts, awnings, projecting signs, and some gray roll-down shutters. The generic Mission Street color photos aren't precisely located; use them for palette rather than exact placement. [Stills; exact placement and heights where not tagged Guess]

## 6. Street furniture

- **Palms:** tall, slender Mexican fan palms and shorter, thicker Canary-type palms around both plazas, especially beside entrance pits. Heights vary widely; use ~8–15 m. [Stills; heights Guess]
- **Trees:** broadleaf street trees with green canopies in metal tree grates, plus a few smaller palms in planters. Only four trees are mapped in OSM, all farther east, so place plaza trees by eye. [Stills, OSM]
- **Bus shelters:** four mapped shelters, each **~4 m long × 1.8 m deep**:
  - NE plaza, Mission side: u 6.0–7.9, v 24.5–28.4.
  - NE plaza, 16th side: u 23.2–27.1, v 7.8–9.7.
  - SW plaza, Mission side: u −9.7 to −7.8, v −26.4 to −22.6.
  - SW plaza, 16th side: u −26.8 to −22.6, v −6.8 to −5.0. [OSM]
  - Appearance: dark gray/black metal frame, clear panels, bench, and a **red wavy/scalloped roof**, about 2.7–3 m high. Muni buses are silver/gray with red lower bodies. [Stills; height Guess]
- **Plaza streetlights:** **bright blue poles**, twin or triple arms, wide shallow white/silver lamp shades, some with vertical banners. Use poles about 5–7 m tall, spaced ~10–15 m. **Road traffic lights and mast arms:** dark gray/black, with overhead trolley wires. [Stills; heights and spacing Guess]
- Other props: cylindrical gray bollards with blue bands, parking meters, inverted-U bike racks, Bay Wheels dock just west of the SW plaza, temporary fences and planters. [Stills, OSM]

## 7. Underground mezzanine

- **Route:** either entrance → unpaid fare lobby at the **south end, under/just south of the intersection** → one fare-gate bank → long paid mezzanine north under Mission → stairs down to platform. Both entrances feed the **same single bank of fare gates**. [OSM, Stills]
- Unpaid corridor: from the SW entrance bottom eastward along **v≈−14**, from u≈−17 to +6.5, then north along **u≈6.7** to the NE entrance at v≈20–25. Build this as a connected **~16–18 m wide** southern lobby extending roughly **v −18 to −10**, with an eastern side passage for the NE entrance. [OSM centerlines; lobby width and extent Guess]
- **Fare gates:** centered on OSM ticket-gate node **(X=0.3, Z=−10.7)**, i.e. **[−0.5, −10.7]**, running across the hall (east–west). Place a bank about **8 m wide**, roughly 6–7 narrow lanes plus one wider accessible gate. Agent booth: glass-walled kiosk with a larger glass upper section, at the end of the bank; in the 2020 photo looking south toward the exits, the booth is on the **left (east)**. [OSM position; dimensions and orientation from Stills/Guess]
- Gate appearance: older stainless cabinets with **yellow/orange swinging paddles**. Taller next-generation gates began installation in October 2024; either version can be used, but keep one consistent set. [Stills]
- Ticket machines line the walls of the unpaid lobby; add a vending machine near the mapped point **[−0.6, −17.4]**. [OSM, Stills]
- **Paid mezzanine:** OSM maps its central footprint from a pointed south end at **[−0.4, −6.1]** to **v=72.8**, about **79 m long**, only **6.3 m wide** (u −3.1 to +3.2). Build the visual hall wider, about **15–17 m**, because the photos show broad walkways on both sides of the central stair openings. [OSM; full hall width Guess]
- **Ceiling:** repeated angular **vaulted arches**, like a faceted barrel vault. Arch ribs are **cream/off-white to warm beige**, depending on photo and lighting; recessed ceiling panels between them are brown-gray narrow slats with linear fluorescent lights. Ribs come down the side walls at an angle. Use an arch every **3–4 m**, springing from walls ~2.5 m up, with crown ~4.5–5 m above the floor. [Stills; dimensions Guess]
- **Walls:** large square tiles in **cream/off-white**, with vertical pixel-like clusters of **blue, light blue, green, olive and yellow**. Lower wall section is a slightly darker band. [Stills]
- Floor: glossy **red-brown/orange rectangular tiles**, matching the platform. Stair openings have low concrete parapets with sloped tops. [Stills]
- Platform elevator at the north end of the mapped mezzanine: **[0, 77.4]**. [OSM]

## 8. Platform

- **Single island platform under Mission**, two tracks. OSM maps it **212.2 m** long, from **v=−72.3 to v=+140.0**: mostly **north** of the intersection. [OSM]
- OSM platform lines are about **4.4 m apart** (u≈−2.2 and +2.2); track centerlines are about **10 m apart** (u≈−5 and +5.1). The photos make the platform look somewhat wider. Keep the OSM positions for alignment, or widen the platform modestly for playability; any widening is a guess. Put concrete track walls about 2–2.5 m beyond each track center. [OSM; wall distance Guess]
- **Build only 60 m: v=−12 to +48.** This includes the southern fare-lobby area above, the closest escalator, and the first platform stairs. End with darkness, tunnel mouths, or closed barriers. [Guess, based on OSM]
- Mezzanine → platform connections, all centered near u=0 and **descending northward**:
  1. **Reversible escalator**, v **11.9 → 22.5**, 10.7 m horizontal. [OSM]
  2. Stairs, v **38.1 → 48.7**, 10.7 m. [OSM]
  3. Stairs, v **59.6 → 70.3**, 10.7 m. [OSM]
  - Use about **2.4–3 m clear width** for the central stairs and **1.2–1.5 m** for an escalator, adjusting to the chosen platform width. The real photos also show adjacent stair/escalator arrangements that OSM simplifies to single lines. [Stills; widths Guess]
- **Floor:** red-brown rectangular tiles, roughly 0.3 × 0.15 m. Along both edges: a **bright yellow tactile strip ~0.6 m wide**, then a narrow gray metal edge. Track bed ~1 m below platform. [Stills; dimensions Guess]
- **Ceiling:** low, flat, **warm off-white grid panels** separated by dark gray/brown beams; dark conduits run lengthwise. Clear height ~3–3.5 m. The ceiling is noticeably lower and darker than the mezzanine. [Stills; height Guess]
- **Track walls:** gray concrete columns alternating with recessed **white/cream panels**, some carrying “16th St Mission” text and others advertising posters. [Stills]
- **Columns and stair sides:** cream square tiles with geometric patches of **blue, green and yellow**; some platform columns are wrapped entirely in these colors. [Stills]
- Props: concrete benches, trash bins, an enclosed emergency-exit kiosk in the middle of the platform, stainless elevator, white BART trains with blue nose panels. [Stills]

## 9. Signage

- **Street:** tall blue poles with illuminated triangular/inverted BART roundels and blue “16th St Mission” sign panels; green street-name blades for Mission St and 16th St. [Stills; exact street-name text partially Guess]
- **Mezzanine:** green overhead exit signs reading **“16th & Mission NE”** and **“16th & Mission SW”**, with elevator/accessibility symbols. Blue signs with white **BART** lettering. Other signs: “To All Trains”, “Elevator to Street”. [Stills]
- **Platform:** modern illuminated white signs with black **“16th St Mission”**; older black signs with white **“16 STREET MISSION”**; green exit signs; red **EXIT / Emergency Exit** signs; hanging digital arrival displays (older red LED, newer LCD). [Stills]
- Mount most overhead signs 2.5–3 m above the floor, perpendicular to the direction of travel. [Guess]

## 10. Lighting by area

For the Doom look, use flat, stepped light bands rather than smooth modern lighting. [Guess for implementation]

| Area | Lighting |
|---|---|
| Streets and plazas | Bright daytime sky, crisp shadows from palms and buildings; warm orange light possible for evening. At night, pools of warm-white light from the blue plaza poles. [Stills for daytime; night Guess] |
| Open entrance pits | Daylight at the top, falling off toward the tunnel mouth. [Stills] |
| Covered entrance flights | Dim and warm, with a strong contrast just below the mosaic/fascia; wall reliefs pick up side lighting. [Stills] |
| Fare lobby and mezzanine | Even, fairly bright warm-neutral fluorescent light; glossy floor reflects the fixtures; darker recesses between arch ribs. [Stills] |
| Platform stairs | Lit at both ends, darker beneath the sloping mezzanine slab. [Stills] |
| Platform | Cooler, slightly dimmer fluorescent strips in parallel rows; shadows under ceiling beams; track-wall panels appear softly lit. Distant ends fade to dark. [Stills] |

## 11. Twelve best reference images

Paths are relative to `/workspace/sf_doom/refs/`.

1. `entrance_transitwiki.jpg` — Entrance pit with the figural mosaic band over the underground opening, blue railings and surrounding storefronts.
2. `stills/commons_27_Northeast_entrance_to_16th_Street_Mission_station_December_2020.jpg` — Looking down the NE entrance; concrete dividers, railings, and the NW corner buildings across Mission.
3. `stills/commons_03_16thMission_BART_station.jpg` — Checkerboard plaza paving, tiered concrete seating, palms, blue streetlights and Wells Fargo.
4. `plaza_ml_2026.jpg` — Red wavy bus shelter, tall palms, streetlights and a brick building across the street.
5. `stills/commons_22_Muni_route_14_trolleybuses_at_16th_Street_November_2011.jpg` — Walgreens exterior, trolley wires, signals and Muni buses.
6. `stills/commons_29_Northeast_exit_from_16th_Street_Mission_station_December_2020.jpg` — Full NE entrance flight looking back up: two stairs, escalator and sculpted wall panels.
7. `stills/commons_38_Unpaid_mezzanine_at_16th_Street_Mission_station_December_2020.jpg` — Unpaid fare lobby, ticket machines, fare gates and direction signs.
8. `stills/commons_16_Faregates_and_booth_at_16th_Street_Mission_station_December_2020.jpg` — Complete fare-gate bank and agent booth, with exit signs beyond.
9. `stills/commons_18_Mezzanine_at_16th_Street_Mission_station_facing_north_December_2020.jpg` — Long arched mezzanine facing north, with tiled walls and central stair openings.
10. `stills/commons_28_Northeast_entrance_to_16th_Street_Mission_station_June_2019.jpg` — Bottom of the NE entrance and its sculpted concrete hall.
11. `stills/commons_05_BART_16th_Street_Mission_platform_January_2026_2.jpg` — Overall platform: red floor, yellow edges, grid ceiling, track walls, stairs and signs.
12. `stills/commons_09_Colored_tiles_at_16th_Street_Mission_station_December_2020.jpg` — Close view of the blue, green, yellow and cream tile pattern on platform stair sides and columns.

Image sources and available license information are in `stills/manifest.json`.

In this copied pack, the twelve images above are in `best/`, prefixed `01_` through `12_` in the same order.
