# EL6 | Be a Legend — Architecture

Living document. Every new system gets a section here the moment it ships.

## 1. Shape of the app

Static site, no bundler, no build step. Everything is served straight from the
`gh-pages` branch and mirrored into the Android APK assets.

| File | Role |
|---|---|
| `index.html` | The game: menus, career state (`S`), match engine, save/load, most UI |
| `g3d.js` | Three.js renderer for the match: stadium, crowd, players, ball, cameras, goal replay |
| `ui2.js` … `ui8.js` | UI layers added over time (hub, squad, create player, match HUD, builder panels) |
| `cp11.js` | 3D post-match press conference |
| `ui7.js` | 3D negotiation / contract-signing room |
| `life-mode.js` | 3D life world (city, home, club facilities) opened from the hub |
| `career-life-plus.js` | Day-plan / agent / contract panel |
| `career-pro.js` | Manager-style career extras |
| `commentary.js`, `match-sound.js` | Commentary lines and match audio |
| `crests.js` | Generated club crests (all invented, no real badges) |

## 2. Career state and saves

- One career object `S` in `index.html`, persisted in `localStorage['legend_career_v1']`,
  mirrored into three slots (`legend_slot_1..3`) and `web_store.json` inside the APK.
- Every save-shape change ships with a migration that fills missing fields with defaults
  (`S.a`, `S.lifeDay`, …). **Old saves must never break.**
- `window.EL6Career = {get, save}` is the only bridge other modules may use. It is
  guarded: a module writes only when `S` looks like a career (object, numeric `week`,
  has `name`), so an old or foreign save is never overwritten.

## 3. Match engine (inside `index.html`)

State lives in `LM`: players `LM.P`, ball `LM.ball`, clock `LM.t`, stats `LM.stats`.

### 3.1 Ball physics — `BP`

Units: `U = 13` engine units per metre. Constants:

- `G = 127.5` u/s² (9.81 m/s²) — verified: a 2 m drop lands in 0.63 s.
- `DRAG = 0.0006` quadratic air drag.
- `BOUNCE = 0.75` ground restitution — a 2 m drop rebounds ~1.04 m (52% of height).
- `DECEL = 40` u/s² (3.1 m/s²) rolling friction. Real grass is ~0.8–1.5 m/s²; a game
  needs more so passes settle. At 8 m/s the ball now rolls 10.4 m (was 6.4 m at `DECEL 65`).
- `MAXV = 330` u/s speed cap, `STOP = 5` u/s below which a grounded ball stops.
- Curve: `B.cv = {w, t}` rotates the velocity each step (finesse shots, crosses).

`BP.step(ball, dt)` integrates one frame; `BP.sim(...)` runs a headless simulation and
returns travel/apex/bounce data — used for measurements and tests.

### 3.2 Passing

Pass pace is solved from physics, not a linear ramp:
`v = sqrt(vArr² + 2·a·d)` where `a = DECEL/U` and `vArr` is the arrival speed wanted
(4.6 m/s short, 6.4 ground, 7.4 through, 9.5 driven). Measured result: 8/12/18/25 m
passes all arrive at 6.4 m/s (before: 12.7–14.3 m/s — too hot to control).

Pass types: ground, short, lob, high lob, through, driven, **cross** (auto when a wide
carrier has a mate in the box). `PSD`/`PID` hold the table from the brief.

### 3.3 Shooting — eight types

`SHT` + `SID`: normal, power, finesse, chip, low driven, **half-volley**, **volley**,
**header**. The last three are picked automatically from ball height at the moment of
the shot (>0.5 m half-volley, >1 m volley, >2 m header), so the same button covers
ground and air shots.

### 3.4 Skills and the 1–99 rating

`rate(p, kind)` blends the player's attribute with sharpness, form and fatigue:

```
chance = level·0.7 + sharpness·0.2 + form·0.1 − fatigue·0.15     (0.05 … 0.98)
```

Skill moves (`skillMove`) roll that chance minus the move's own difficulty. A failed
move beats nobody and can cough the ball up; a successful one freezes defenders in
front of the carrier. Skills, shooting and passing all grow with real use in matches
(+0.08/+0.06/+0.04 per attempt, capped at 99, persisted).

### 3.5 AI and stamina

- Three difficulty levels scale opponent strength and error (`cfg.diff`, `cfg.diffP`).
- `GP` holds the pure helpers (lane, open, passScore, shotError, saveChance,
  carrierChoice, fatigue) so they can be unit-tested headless.
- Stamina drains with sprinting and effort, and feeds speed, shot error, save chance
  and the AI's shoot/pass choice — it is not just a HUD bar.

### 3.6 Presentation

- Cameras: broadcast, player, tactical; `G.camOv` lets a scene override the camera.
- Goal replay: a 3.4 s ring buffer of player/ball poses is replayed with a cinematic
  camera while the goal screen is up.

## 4. 3D rooms

`cp11.js` (press conference) and `ui7.js` (negotiation) build their rooms from
`assets/rooms/meeting.glb` plus generated textures. Player and staff use
`assets/chars/suit_real.glb`; the created player keeps their skin, hair and kit colour.

## 5. Life world

`life-mode.js` is a separate module: city street, player home (bed, kitchen, TV),
club facilities (locker room, gym, tunnel), missions and first-person view. It reads
and writes the career only through `window.EL6Career`.

## 6. Publishing

- Web: push to `gh-pages` from a clean clone of the branch; every changed JS file gets a
  new `?v=` token in `index.html`, and the version string `vYYYY.MM.DD-N` is bumped.
- Verify from `raw.githubusercontent.com` (the Pages CDN lags a few minutes).
- APK: assets are copied **from the live branch** (never from a stale local tree),
  `versionCode`/`versionName` bumped, built with Gradle, signed with `legend.keystore`,
  uploaded as a GitHub release, and `apk/version.json` on `main` updated.

## 7. Rules that do not change

- Free only, no paid services, no ads.
- No assets ripped from commercial games, no real club badges, kits or faces —
  everything is approximated or invented in-house.
- Never break an existing system or an existing save.
- Must stay fast on a mid-range phone: lazy-load heavy assets, cap pixel ratio, keep
  the main thread free.
