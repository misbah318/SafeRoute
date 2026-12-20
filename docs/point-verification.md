# Point Verification (Member D)

Checked against OpenStreetMap on: 15 Dec 2026

| ID | Type | Latitude, Longitude | Map check | Field check | Status | Note |
|---|---|---|---|---|---|---|
| crossing-01 | crossing | 17.6070516, 78.5690131 | Done | Pending | wrong location | Pin is on the temple access road about 40-50 m west of SH1, not on the highway. No crossing visible on the map. SH1 is divided here (two carriageways). |
| crossing-02 | crossing | 17.6062381, 78.5690055 | Done | Pending | cannot tell | Pin is on SH1 southbound carriageway where a small side road joins from the east. No crossing symbol visible on the map. Needs field check: real pedestrian crossing or only a side-road junction? |
| busstop-01 | bus_stop | 17.5961168, 78.5688586 | Done | Optional | confirmed | OSM node 13684639132 (highway=bus_stop, name=Shamirpet) is at these coordinates, on the west side of SH1 beside the carriageway. |
| busstop-02 | bus_stop | 17.5947464, 78.5692136 | Done | Optional | confirmed | Bus stop icon and label "Shamirpet Police station" at this pin, on the west side of SH1 beside the carriageway. SH1 is divided here. |
| curve-01 | curve | 17.590051, 78.574155 | Done | Pending | wrong location | Pin is on a secondary road near Babaguda, about 0.5 km east of SH1, not on SH1. The road has a sharp bend here, but the label says "SH1 bend south of Shamirpet". Either move the point onto an SH1 bend, or relabel it as a bend on this secondary road (outside the SH1 test stretch). |
| junction-01 | junction | 17.58410, 78.57388 | Done | Pending | corrected | Moved from 17.58345, 78.57430, where no junction is mapped. It now sits at the side-road junction on the SH1 northbound carriageway, checked on OpenStreetMap on 20 Dec 2026. Field check pending. SH1 is divided here. |

Missing from the file:
- None found yet. Only the 6 listed points were checked. The map check did not look for schools.

General note for A: SH1 is a divided road (two carriageways) along this stretch, so each point should say which carriageway it is on.

## Road-data cross-check (20 Dec 2026, from data/osm_roads.json)
- crossing-01: the pin is 24 m from the nearest SH1 vertex, which is a junction with an unclassified side road (17.607057, 78.569238). This is consistent with the pin being on a side road. The export has no crossing nodes, so no crossing location can be derived from it.
- crossing-02: the pin is on an SH1 vertex; a side-road junction is 14 m away (17.606354, 78.568951). It may be a side-road junction and not a crossing. Field check still needed.
- junction-01: the pin is 2 m from an SH1 vertex, but the export has no side-road junction near it (nearest listed is about 400 m north). The side road seen in the map check is not in the export. It was later located on the OpenStreetMap map and the pin was moved to it (see the table).
- curve-01: the nearest SH1 vertex is 270 m away. The largest direction change at any SH1 vertex in the export is about 6 degrees, so no sharp SH1 bend was found.
- This cross-check changed no coordinates; junction-01 was moved afterwards, see the table. All six points remain verified = false.

## Final map check (20 Dec 2026, OpenStreetMap, no field check)
- busstop-01, busstop-02: match the map.
- junction-01: moved to the side-road junction on SH1 northbound (17.58410, 78.57388).
- crossing-01: no crossing mapped at the pin; the pin is on the temple access road next to the lake.
- crossing-02: the pin is at a side-road junction; no crossing is mapped.
- curve-01: SH1 only curves gently here (the road data shows at most about 6 degrees at any vertex), so no sharp SH1 bend was found. The point stays a candidate on a secondary road.
- All six points remain verified = false until a field check is done.