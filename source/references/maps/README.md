# Google Maps references

Street View panoramas of Terra Incognita, used only as visual reference for the floor plan.

The images are **not in the repository**. They are third-party photos (attribution: "From the Owner, Photo by: Cube Online Україна", November 2017) and there is no license to redistribute them. They are listed in `.gitignore` and live only in local checkouts.

## Sources

| What                    | Maps link                                  | IDs                                                                                  |
| ----------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------ |
| Tearoom (view-01)       | https://maps.app.goo.gl/Mn64k4nzKEDxDQMUA  | Maps `CIHM0ogKEICAgIC43b-sKA`, API `CAoSFkNJSE0wb2dLRUlDQWdJQzQzYi1zS0E.`            |
| Shop cabinets (view-09) | https://maps.app.goo.gl/P3JaLGLSdGcLgjqo6  | Maps `CIHM0ogKEICAgIC43dfKJQ`                                                        |

The full connected tour (23 views) is indexed in [captures/panoramas](../../captures/panoramas/README.md). To download it locally, set `GOOGLE_MAPS_API_KEY` in `.env` (Map Tiles API enabled) and run:

```bash
uv tool run --from streetview-dl python tools/capture-reference-tour.py --download
```

## Things learned while downloading

- The IDs in Maps links return 404 from the Street View metadata API. A metadata lookup within ~10 m of the panorama's coordinates (46.4792172, 30.7409716 for the tearoom) returns the API-native ID, and that one works. Its encoded payload contains the Maps ID, so it is the same viewpoint, not a nearby street image.
- `streetview-dl` doesn't parse the `!3m6!1s` URL format; pass the ID through its `panoid` parameter instead.
- The bottom of each panorama is a stretched band and mirrors show reflections. Neither can be used for measurements.
