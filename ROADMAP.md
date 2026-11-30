# Roadmap

## Where it is now

| Part                        | State                                                                     |
| --------------------------- | ------------------------------------------------------------------------- |
| Room spec + JSON Schema     | Done. `spec/teahouse.room.json` validates against `spec/room.schema.json` |
| Web runtime (R3F)           | Runs end to end: Vite client + Colyseus server                            |
| Geometry                    | Placeholder rooms built from the spec (12 rooms, doorways, steps)         |
| First-person controls       | WASD, mouse look, jump, sprint, Rapier collisions                         |
| Multiplayer presence        | Capsule avatars with name tags, pose sync at 15 Hz                        |
| Sit / stand                 | Server decides who sits where                                             |
| Voice (LiveKit)             | Optional, off until `LIVEKIT_*` env vars are set                          |
| Tea cups                    | Pick up / put down only. No drinking yet                                  |
| Real 3D assets              | Not started, see `source/ASSETS-PLAN.md`                                  |

## Next: drinking tea together

The goal is that two people can walk up to the table, each pick up a cup and drink, and see each other do it.

Done when:

- Every cup has server state: `level` (0..1), `heldBy`, `lastDrinkAt`
- `E` drinks a sip: `level` drops by ~0.2, with a 1 s cooldown
- A teapot can refill a held cup
- Empty, untouched cups refill after `respawnAfter` seconds
- Other players see the cup tilt, and hear a positional sip sound
- Steam fades as the cup empties
- Walking, sitting and presence still work

Not in this step: spilling, different teas, holding more than one thing, saving cup state between sessions.

## After that

1. Real geometry: build the room in Blender from the floor plan, export `exports/web/teahouse.glb`, swap `<StubRoom>` for a glTF loader
2. Ready Player Me avatars instead of capsules (the join screen already asks for the URL)
3. Upgrade Colyseus 0.16 → 0.18 (0.16 still depends on nanoid 2)
4. Split the client bundle (three.js, Rapier and LiveKit are all in one 3.9 MB chunk)
5. Second runtime (Spatial.io) to check that the spec really is portable
