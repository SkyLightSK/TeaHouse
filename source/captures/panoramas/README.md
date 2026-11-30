# Terra Incognita reference panorama tour

23 Street View panoramas, all 10000 x 5000 pixels. Capture date: November 2017. Attribution: From the Owner, Photo by: Cube Online Україна. These are historical visual references, not a surveyed current floor plan.

The images (`view-NN.jpg`, `terra-incognita-tearoom-2017-11.jpg`, `contact-sheet-NN.jpg`) are third-party and can't be redistributed, so they are in `.gitignore`. Only the metadata (`tour-manifest.json`, `terra-incognita-tearoom-2017-11.json`) and these notes are committed. See [Repeat or resume](#repeat-or-resume) to download the images locally.

[![Proposed blueprint with estimated room dimensions](../../floorplan/blueprint-proposal-v3.png)](../../floorplan/blueprint-proposal-v3.png)

[Blueprint assumptions and suggested dimensions](../../floorplan/blueprint-proposal-v3.md). LH is the enclosed lecture-hall entrance room (references 20-23); the signed door is visible in view 23. View 19 is the outside street, OUT.

Contact sheets: `contact-sheet-01.jpg` (views 01–06, tearoom, tea bar, vestibule, shop), `-02` (07–12, shop and lower corridor), `-03` (13–18, entrance lobby, stairs, bookshop), `-04` (19–23, street and rear bookshop).

## Views and connections

[Floor-plan comparison](../../floorplan/panorama-comparison.md) | [Full metadata and link graph](tour-manifest.json)

[Space code register](../../floorplan/space-codes.json): codes identify places; numbered views identify camera positions.

Room names below are visual interpretations. IDs identify camera positions, not rooms. Neighbours are API tour links; they are not automatically doorways.

| View | Space code | Observed area | Linked views |
|---|---|---|---|
| view-01 | TR | Tearoom: seating and mirror | view-02, view-03 |
| view-02 | TB | Tea bar: opening toward tearoom | view-01, view-04 |
| view-03 | TR | Tearoom: sofa and carved screen | view-01 |
| view-04 | TB | Tea bar: counter and vestibule doorway | view-02, view-05 |
| view-05 | PV | Pre-bar vestibule: shop doorway and curtained opening | view-06, view-04 |
| view-06 | AS | Accessories shop: doorway back to vestibule | view-05, view-07 |
| view-07 | AS | Accessories shop: central displays | view-06, view-08 |
| view-08 | AS | Accessories shop: display counters | view-09, view-07 |
| view-09 | AS | Accessories shop: original requested cabinet viewpoint | view-10, view-08 |
| view-10 | AS | Accessories shop: stair threshold | view-09, view-11 |
| view-11 | LC | Lower corridor: three steps up to shop | view-12, view-10 |
| view-12 | LC | Lower corridor: toward entrance lobby | view-13, view-11 |
| view-13 | LB | Entrance lobby: corridor threshold | view-12, view-14 |
| view-14 | LB | Entrance lobby: bookshop and street-stair branch | view-15, view-16, view-13 |
| view-15 | ST | Entrance stair passage | view-14, view-17 |
| view-16 | BK | Bookshop: entrance from lobby | view-14, view-18 |
| view-17 | ST, OUT | Exterior entrance: top of stair passage | view-19, view-15 |
| view-18 | BK | Bookshop: central counters and shelving | view-20, view-16 |
| view-19 | OUT | Street outside venue | view-17 |
| view-20 | BK | Bookshop: inner circulation | view-18, view-21 |
| view-21 | BK | Bookshop: rear doorway/threshold area | view-22, view-20 |
| view-22 | LH | Lecture-hall entrance room: lanterns and shelving | view-21, view-23 |
| view-23 | LH | Lecture-hall entrance room: recessed door with Lecture hall sign | view-22 |

## Coverage and limits

The crawl followed the seed panorama links, accepting the same date and attribution within 65 metres and at most 30 metadata requests. It reached 23 views with no queued links left. The actual camera locations are within about 35 metres of the seed. This is the connected tour, not proof of complete coverage of the building or business gallery.

The toilet, corridor 2, and lecture hall beyond the signed door remain unobserved. LH is the enclosed entrance room, which the sign in view 23 confirms. View 19 is outside street (OUT); view 17 documents the exterior entrance.

The full image bottoms contain stretched bands; mirrors contain virtual reflections. Neither should be used as real floor/wall measurements. GPS and compass values are not indoor survey control points.

The original shop link is now recovered in view-09. Maps-facing IDs initially returned 404; API-native IDs obtained from location metadata and links succeeded. No API keys or session credentials are stored in the manifest.

## Repeat or resume

From the repository root, with GOOGLE_MAPS_API_KEY set locally or in the ignored .env file:

```powershell
uv tool run --from streetview-dl python tools/capture-reference-tour.py --download
```

The script verifies existing images, keeps viewpoint IDs stable across reruns, and rejects tile failures rather than silently saving black gaps. The images stay local (see `.gitignore`); metadata and observations are committed as small text files. The images are not used in runtime exports.
