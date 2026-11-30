# TeaHouse

A 3D recreation of Terra Incognita, a tea house in Odesa, that you can walk around in the browser with friends: sit on the couch, pick up a cup, talk.

The building is described once in a runtime-agnostic JSON spec (rooms, doorways, steps, seats, props, lights), and each runtime renders that spec. The web runtime in `runtimes/web-r3f` is the one that's built: a React Three Fiber client and a Colyseus game server.

**Status:** the rooms are placeholder geometry generated from the spec. Walking around together and spatial voice work. Seats and cups are claimed on the server, but nothing moves yet: the avatar doesn't snap onto the seat and the cup stays on the table. The real 3D model, that missing animation and drinking tea are next. See [ROADMAP.md](ROADMAP.md).

## Stack

- **Client:** React 18, TypeScript, React Three Fiber + drei, Rapier physics, zustand, Vite
- **Server:** Node.js, Colyseus 0.18 (authoritative room state), Express, LiveKit for optional voice
- **Shared:** zod schemas for every message and the Colyseus state schema, used by both sides
- Vitest, ESLint, Prettier, GitHub Actions, Docker

## Running it

Needs Node 22 and pnpm (`corepack enable` gives you the version pinned in `package.json`).

```bash
pnpm install
pnpm dev
```

Open http://localhost:5173, enter a name, and open a second browser window to join as another player.

Controls: click the scene to capture the mouse, WASD or arrows to walk, Shift to run, Space to jump, click a ring on the floor to take a seat, click a cup to take it.

### Voice (optional)

Voice is off until the server has LiveKit credentials. Copy `runtimes/web-r3f/apps/server/.env.example` to `.env` and fill it in, either from a free [LiveKit Cloud](https://cloud.livekit.io) project or a local dev server:

```bash
docker run --rm -p 7880:7880 -p 7881:7881 -p 7882:7882/udp livekit/livekit-server --dev --node-ip 127.0.0.1
# LIVEKIT_URL=ws://localhost:7880  LIVEKIT_API_KEY=devkey  LIVEKIT_API_SECRET=secret
```

### Checks

```bash
pnpm test           # unit + integration tests
pnpm lint
pnpm typecheck
pnpm validate:spec  # spec/teahouse.room.json against spec/room.schema.json
```

## How it works

- **One spec, two consumers.** The client builds the rooms, walls with doorway cut-outs and stairs from `spec/teahouse.room.json`. The server reads the same file for the spawn point, the seats and props that exist, and the building's bounds.
- **The server decides.** Clients send their pose 15 times a second, plus sit, stand and interact requests. Every message is checked against a zod schema (a malformed one disconnects the client), positions are clamped to the building, and the server decides who gets a seat or a cup. Colyseus sends state patches to everyone 20 times a second.
- **One state definition.** The Colyseus schema lives in `packages/shared`, and the client decodes into the same classes, so the state callbacks on the client are typed.
- **Spatial voice.** On join, the server issues a LiveKit token whose identity is the player's session id. The client routes every remote voice through a `PannerNode`, and each frame moves it to that player's avatar, so voices come from where people are standing.
- **Game rules are plain functions** (`apps/server/src/rooms/rules.ts`) operating on the state, so they're tested without a server. The integration tests then boot the real server and connect SDK clients.

## Layout

```
spec/                     room descriptor + JSON Schema
runtimes/web-r3f/
  apps/client/            React Three Fiber app
  apps/server/            Colyseus server (+ Dockerfile)
  packages/shared/        message schemas, state schema, spec types
runtimes/hubs, spatial,   notes for other runtimes (not built yet)
  vrchat-unity/
source/                   floor plan and reconstruction notes
tools/                    spec validation, Blender export scripts
```

The floor plan was reconstructed from photos and old Street View panoramas; see [source/ASSETS-PLAN.md](source/ASSETS-PLAN.md). The panoramas themselves aren't in the repo, because they're third-party images ([why](source/references/maps/README.md)).

## Known limitations

- The client bundle is one 3.9 MB chunk (1.3 MB gzipped). Splitting out three.js, Rapier and LiveKit is on the roadmap.
- Taking a seat or a cup only changes the server state; nothing moves on screen yet.
- Everyone spawns on the same spot.
- On exFAT or FAT32 drives `pnpm install` fails because those file systems have no symlinks; `tools/setup-dev.sh` copies the project to your home directory.

## License

Code: MIT. 3D assets and my own photos: CC-BY-NC-4.0 (non-commercial, since this recreates a real place).
