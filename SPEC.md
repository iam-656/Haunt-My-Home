# Haunted Home - Project Specification

**Project**: Haunted Home Browser Game  
**Hackathon**: Kiroween 2026  
**Timeline**: 1-day sprint  
**Tech Stack**: Next.js (App Router), TypeScript, Tailwind CSS, HTML5 Canvas, Web Audio API

---

## 1. Project Overview

### Vision
A browser-based first-person survival horror game where players upload photos of their own home rooms, which are then transformed into haunted environments. Players must survive by finding weapons and defeating ghosts before their health depletes.

### Core Loop
1. **Setup**: Upload 1–4 room photos (or use fallback sample rooms)
2. **Play**: Navigate rooms, find weapons, defeat ghosts
3. **Win/Lose**: Victory when all ghosts eliminated, Game Over when health ≤ 0

---

## 2. Architecture Overview

### Directory Structure
```
/src
  /app
    layout.tsx
    page.tsx
  /components
    GameContainer.tsx       # Main game wrapper
    StartScreen.tsx         # Upload & start UI
    GameHUD.tsx             # Health, ghost count, room indicator
    GameOver.tsx            # Loss screen with replay
    VictoryScreen.tsx       # Win screen with replay
    RoomCanvas.tsx          # Canvas renderer wrapper
    ItemDisplay.tsx         # First-person hand/weapon overlay
  /game
    engine.ts               # Core game state & logic
    audio.ts                # Web Audio initialization & effects
    renderer.ts             # Canvas drawing & effects
    physics.ts              # Ghost movement, collision detection
    types.ts                # TypeScript interfaces
  /utils
    imageProcessing.ts      # Image haunting effects (darkening, vignette, etc.)
    constants.ts            # Game balance tuning
  /public
    /audio
      ambient.mp3
      whisper1.mp3, whisper2.mp3, whisper3.mp3
      pickup.mp3
      swing.mp3
      hit.mp3
      damage.mp3
      ghostKill.mp3
    /images
      sampleRoom1.jpg, sampleRoom2.jpg, sampleRoom3.jpg, sampleRoom4.jpg
```

### Core Modules

#### `game/types.ts`
Centralized TypeScript interfaces:
- `GameState` (health, ghostsRemaining, currentRoom, items held, etc.)
- `Ghost` (position, health, state: idle/chasing/attacking)
- `Item` (type: knife/stick/prop, position, grabbed: boolean)
- `Room` (image, items list, ghosts list)
- `AudioContext` wrapper for Web Audio

#### `game/engine.ts`
Main game logic controller:
- Initialize game from uploaded images
- Update ghost positions & behaviors
- Detect collisions (player swing vs. ghost)
- Manage health, ghost elimination
- Transition game states (START → PLAYING → WIN/LOSS)

#### `game/renderer.ts`
Canvas rendering:
- Draw haunted room image with effects
- Render ghost sprites/silhouettes
- Draw interactive items with hover highlights
- Apply visual effects: damage flash, hitstop shake
- Render HUD elements on canvas or overlay

#### `game/audio.ts`
Web Audio management:
- Initialize Web Audio on first user click
- Load audio files
- Play ambient loops
- Spatial audio: pan whispers left/right/distance
- Play SFX on demand (pickup, swing, hit, etc.)

#### `utils/imageProcessing.ts`
Photo transformation:
- Darken image (reduce brightness 40–50%)
- Apply color grading (increase saturation, shift hue toward cool/blue tones)
- Add vignette (darkened edges)
- Add fog/flicker overlay (subtle animated fog effect)

---

## 3. Feature Breakdown

### 3.1 Home Photo Upload & Transformation

**Input**:
- 1–4 images via file upload input
- Fallback: 4 sample room images baked into `/public/images/`

**Processing**:
- Read each image as canvas data
- Apply haunting effects: darken, vignette, color shift, fog overlay
- Store haunted image + original metadata

**Output**:
- Playable game initialized with haunted rooms

**Constraints**:
- Max file size: 5 MB per image (browser memory)
- Supported formats: JPEG, PNG, WebP
- No server-side processing; all in-browser with Canvas API

---

### 3.2 Grabbable Objects & Weapons

**Interactive Items**:
- **Knife**: High damage (15 HP per hit), short range (40px)
- **Stick**: Medium damage (10 HP per hit), medium range (60px)
- **Prop Items** (optional): Low/no damage, ambient flavor only

**Mechanics**:
- Not every pixel is interactive; only designated items are grabbable
- Items are placed at spawn positions (hardcoded per demo room, or detected via ML in future)
- On hover: highlight with glow + prompt text ("Click or Press E to Grab")
- On grab: item moves to player hand; can hold only one weapon at a time
- Hand overlay at bottom-right: idle sway animation, grab feedback, swing/stab animation

**First-Person Feel**:
- Render held item in first-person hand overlay (canvas or DOM overlay)
- Idle: gentle bob/sway (sine wave over time)
- Grab: quick popup animation (scale + translate)
- Swing/Stab: quick arc animation + hitstop (freeze frame 2–3 frames)
- Screen shake on hit: 5–10px offset for 100ms
- Audio: pickup sound, swing whoosh, impact thud

---

### 3.3 Ghosts & Combat

**Ghost Spawning**:
- Per-room ghost count (difficulty tuning): 3–8 ghosts per room
- Spawn at random positions within room bounds, out of immediate player view
- Each ghost has health (20–30 HP) and damage output (5–10 HP per attack)

**Ghost AI**:
- **Idle**: Wander slowly in room
- **Chasing**: Move toward player when player is within detection range (200px)
- **Attacking**: Close to player (<50px), attack every 1–2 seconds, deal damage

**Combat**:
- Player clicks/attacks with held weapon
- Ray/circle collision check: weapon hit zone vs. all ghosts in range
- Ghost takes damage; if health ≤ 0, disappear + play kill sound + increment kills
- Visual feedback: damage flash on ghost, hitstop on player screen

**Balance**:
- Each room can be cleared in 2–5 minutes
- Total game: 10–20 minutes (4 rooms × 2.5 min avg)

---

### 3.4 HUD & Game States

**Start Screen**:
- Title: "Haunted Home"
- Two buttons:
  - "Upload Photos" → file input, process, start game
  - "Play Demo" → load fallback sample rooms, start game
- Atmospheric background (dark, spooky)

**Game HUD** (fixed at top):
```
┌─────────────────────────────────────────┐
│ ❤️ Health: 85 / 100  |  Ghosts: 6  │  🔑 Room 1 / 4
│ [Press E to grab items] [WASD to move]
└─────────────────────────────────────────┘
```

**Game Canvas** (main view):
- 1920×1080 (responsive, scales to window)
- Renders haunted room, ghosts, items, visual effects

**Item Hand Overlay** (bottom-right):
- 200×200px area showing held weapon in first-person view
- Animated idle sway, grab feedback, swing/stab action

**Victory Screen**:
- "All Ghosts Defeated! You Survived!"
- Room progression indicator (Rooms 1–4 completed)
- Buttons: "Play Again", "Change Photos"

**Game Over Screen**:
- "Game Over - Health Depleted"
- Current room, ghosts remaining
- Buttons: "Retry Room", "Start Over"

---

### 3.5 Spatial Audio & Sound Design

**Audio Initialization**:
- Wait for first user click before creating Web Audio context (browser policy)
- Load all audio files on startup

**Audio Effects**:

| Event | Sound | Spatial? | Loop? |
|-------|-------|----------|-------|
| Ambient | Eerie background tone | No | Yes |
| Ghost whisper | Random voice pans left/right/distance | Yes | No |
| Pickup item | Metallic/wooden click | No | No |
| Swing weapon | Whoosh sound | No | No |
| Hit ghost | Impact thud + scream | No | No |
| Player damage | Pain/scream + red flash | No | No |
| Ghost killed | Yowl/fade-out | Yes | No |

**Spatial Panning**:
- Use `StereoPanner` node for left/right positioning
- Use `GainNode` for distance attenuation (farther = quieter)
- Whispers emit from random ghost positions each 2–3 seconds

---

## 4. Technical Constraints & Decisions

### 4.1 Browser-Only, No Backend
- **Why**: Reliability, zero API dependencies, works out of the box
- **Trade-off**: Image processing done on client (CPU-intensive but tolerable for 1–4 images)
- **Scaling**: For >4 images or real-time multiplayer, would require backend

### 4.2 60fps Target
- **Canvas rendering**: Optimize drawing order (bg, ghosts, items, effects, HUD)
- **Physics**: Simple distance-based AI, not complex pathfinding
- **Audio**: Lazy-load and cache audio buffers; don't create new contexts per sound

### 4.3 Modular Architecture
- **Game Logic** (engine.ts) decoupled from **Rendering** (renderer.ts)
- **Game Logic** decoupled from **Audio** (audio.ts)
- Allows testing, swapping renderers (Canvas → Three.js), audio backends (Web Audio → Tone.js)

### 4.4 Progressive Enhancement
- **Phase 1 (MVP)**: Core loop, 1 room, 1 weapon type, basic ghosts
- **Phase 2**: Multi-room, weapon variety, visual effects
- **Phase 3**: Spatial audio, particle effects, polished animations

---

## 5. Implementation Strategy (Kiro-Focused)

### 5.1 Spec-Driven Development
- **This spec** is the source of truth; each feature is mapped to a spec section
- **Steering docs** will clarify game balance tuning (damage, spawn rates, health values)
- **Hooks** will automate Tailwind builds and asset optimization pre-commit

### 5.2 Custom Agents & Workflows
- **Game Engine Builder**: Implements core game loop (engine.ts, physics, state management)
- **UI/UX Builder**: Implements React components (HUD, screens, overlays)
- **Audio Specialist**: Implements spatial audio (Web Audio API, panning, effects)
- **Polish Pass**: Visual effects, animations, performance optimization

### 5.3 Testing Strategy
- **Unit tests**: Game logic (damage calculation, ghost spawning, state transitions)
- **Integration tests**: Canvas rendering pipeline, audio initialization
- **Manual testing**: Gameplay feel, responsive design, edge cases (empty room, rapid clicks, etc.)

### 5.4 Kiro Powers & Tools
- **Steering**: Game balance parameters (health, damage, spawn rates, detection ranges)
- **Hooks**: Pre-commit asset optimization, Tailwind builds
- **MCP**: Image processing API (if leveraging external image transformations in future)
- **Property-Based Testing**: Verify ghost spawning logic (always spawns correct count, no duplicates)

---

## 6. Constraints & Limitations

### 6.1 Known Limitations

| Constraint | Reason | Mitigation |
|-----------|--------|-----------|
| Single-player only | Multiplayer would require real-time sync (backend/WebSocket) | Out of scope for 1-day sprint |
| No save/load state | Would require persistent storage (localStorage or server) | Intentional: single-session gameplay |
| Ghost AI is simple | Complex pathfinding (A*, steering behaviors) would exceed perf budget | Simple distance-based chasing sufficient for horror feel |
| Image processing is CPU-heavy | Client-side Canvas manipulation; large images can stutter | Optimize: downscale, limit to 4 images, cache processed data |
| Audio sync can drift | Web Audio timing isn't sample-perfect; long loops may desync | Acceptable for horror ambiance; loop audio files <30 seconds |
| Mobile support limited | Small touch screen, keyboard input, audio context restrictions | Optimize for desktop; mobile is secondary |

### 6.2 Browser Compatibility
- **Target**: Chrome, Firefox, Safari, Edge (last 2 versions)
- **Canvas API**: Full support in all modern browsers
- **Web Audio**: Full support in all modern browsers
- **File Upload**: Standard HTML5, all browsers
- **Fallback**: If browser doesn't support required feature, show error + demo link

### 6.3 Performance Targets
- **Image loading/haunting**: <2 seconds per 4 images
- **Canvas rendering**: 60fps maintained (target: <16ms per frame)
- **Audio initialization**: <1 second (lazy-load on first user click)
- **Memory**: <200 MB for 4 high-res images + all game state

---

## 7. Success Criteria

### 7.1 MVP (Playable)
- ✅ Upload or demo 1–4 room images
- ✅ Rooms are visibly haunted (darkened, vignette, effects applied)
- ✅ Ghosts spawn and chase player
- ✅ Player can grab 1 weapon (knife or stick)
- ✅ Clicking attacks nearby ghosts
- ✅ Health decreases when ghosts hit, game over at 0
- ✅ Ghosts eliminated when health reaches 0, victory when all gone
- ✅ HUD shows health, ghost count, room number
- ✅ Audio: ambient + pickup/swing/hit effects

### 7.2 Polish (Competitive)
- ✅ Smooth 60fps gameplay
- ✅ First-person hand overlay with idle sway, grab feedback, swing animation
- ✅ Screen shake on weapon hit, hitstop effect
- ✅ Spatial audio: whispers panned left/right/distance
- ✅ Smooth room transitions
- ✅ Responsive design (scales to window size)
- ✅ Victory/Game Over screens with replay option

### 7.3 Kiro Integration (Hackathon Prize Qualification)
- ✅ Spec-driven development documented (this file + steering docs)
- ✅ Kiro hooks used for pre-commit automation
- ✅ Custom agents / workflows used for feature builds
- ✅ MCP integration (if applicable)
- ✅ Property-based tests for ghost spawning logic
- ✅ Clear write-up of Kiro usage in submission

---

## 8. Open Decisions & Questions - RESOLVED

### 8.1 Ghost Visuals
**Decision**: **Option C - Procedural Shapes with Filters** ✅

**Research-Based Reasoning**:
- Sprites originated in arcade games (1970s–1980s) and evolved with hardware capabilities. Modern Canvas API can render SVG-based shapes efficiently.
- Best practice for browser games: Layer multiple effects (blur, opacity, filter) on simple geometric shapes to create visual impact without sprite sheets.
- Implementation: Render ghosts as circles/blobs with:
  - Semi-transparent white/gray fill (spectral look)
  - Gaussian blur filter (10–20px)
  - Slight glow effect (`filter: drop-shadow()`)
  - Animate opacity and scale subtly (flicker at 0.5–1 Hz)
  - Add dark "eyes" (small circles) for personality
  - Flicker intensity increases when ghosts attack

**Benefits**: 
- Low effort (10–20 lines of Canvas code per ghost)
- Visual variety (randomize size, opacity)
- Smooth 60fps performance
- Horror feel without sprite memory overhead

---

### 8.2 Room Navigation
**Decision**: **Option A (MVP) + Option B (Phase 1)** ✅

**Research-Based Reasoning**:
- FPS games (Wolfenstein 3D, Doom, modern FPS) pioneered "player-guided navigation" through 3D spaces. Player agency (movement freedom) is core to immersion.
- For a 1-day sprint, **UI button room switching** (Option A) is safest: simple, no input state conflicts, easy to test.
- **Post-MVP**: WASD movement with room-edge transitions (Option B) adds exploration depth and matches FPS genre conventions.

**MVP Implementation (Option A)**:
- Room selector buttons at top-left HUD: "< Room 1 / 4 >"
- Click to switch; ghosts and items reset per room
- Smooth fade transition (300ms cross-fade between canvas images)

**Phase 1 Addition (if time)**:
- WASD movement in continuous space (simple grid-based tracking)
- Room boundaries: when player reaches edge, transition to adjacent room smoothly
- Minimap toggle (Tab key)

---

### 8.3 Item Variety
**Decision**: **Option B - 2 Weapon Types (Knife + Stick) + 1 Grab Prop** ✅

**Research-Based Reasoning**:
- Game design principle (from Wikipedia Game Design article): "Meaningful player choices" drive engagement. Two weapon types create decision space without scope creep.
- Combat mechanics vary by reach/damage:
  - **Knife**: High damage (15 HP), short range (40px) → risk/reward (must get close)
  - **Stick**: Medium damage (10 HP), longer range (60px) → safe play
  - **Household prop** (optional grab): Low/no damage, cosmetic, adds discovery joy

**Balance**:
- Both weapons kill a ghost (25 HP) in 2–3 hits → engaging combat rhythm
- Different playstyles: aggressive (knife) vs. cautious (stick)
- Household prop adds flavor without complicating balance

---

### 8.4 Difficulty Progression
**Decision**: **Option B - Ramping Difficulty Across Rooms** ✅

**Research-Based Reasoning**:
- Game design principle: Difficulty curves maintain player engagement and prevent early boredom or late frustration.
- FPS games (Doom, Quake) ramp enemy count and speed per level to sustain tension.
- Research on player psychology (flow theory, Csikszentmihalyi 1990): Players engage most when challenge grows incrementally with skill.
- 4-room structure allows natural progression.

**Difficulty Progression** (by room):

| Room | Ghosts | Speed | Damage/Hit | Health per Ghost | Player Health Budget |
|------|--------|-------|-----------|------------------|----------------------|
| 1    | 4      | 1.0x  | 6 HP      | 20               | 100 → 76 (24 dmg)    |
| 2    | 6      | 1.2x  | 7 HP      | 23               | 100 → 60 (40 dmg)    |
| 3    | 8      | 1.4x  | 8 HP      | 25               | 100 → 36 (64 dmg)    |
| 4    | 10     | 1.5x  | 9 HP      | 28               | 100 → 10 (90 dmg)    |

**Strategy**:
- Room 1: Learning phase; player learns weapon mechanics
- Rooms 2–3: Skill test; complexity increases
- Room 4: Final gauntlet; exciting climax before victory
- Each room is completable in 2–5 minutes → total game ≈15 min

---

## 9. Implementation Priority (Kiro-Focused)

---

## 10. Kiro Submission Checklist

### For Judges
- [ ] `.kiro/steering/` directory with game balance docs
- [ ] `.kiro/hooks/` with pre-commit automation examples
- [ ] `.kiro/workflows/` or agent specs showing custom agent usage
- [ ] Public GitHub repo (not in .gitignore)
- [ ] Working app URL (deployed Vercel/Netlify)
- [ ] `README.md` with gameplay instructions
- [ ] Demo video showing full playthrough
- [ ] Write-up: "How Kiro Was Used" (specs, hooks, agents, testing, steering)

### Bonus Prizes
- [ ] **Student Project**: LinkedIn + university email + proof of enrollment
- [ ] **Social Blitz**: Tweet with #KiroweenHackathon26 hashtag
- [ ] **Blog Prize**: Public blog post about project + Kiro usage
- [ ] **Best Demo**: Video or live demo link

---

## 11. Timeline & Milestones (1-Day Sprint)

| Time | Milestone | Owner |
|------|-----------|-------|
| 0–1 hr | Setup: Next.js, Tailwind, file structure; create spec steering docs | Setup Agent |
| 1–3 hr | Core engine: game state, ghost AI, collision detection | Engine Agent |
| 3–5 hr | Rendering: Canvas, haunted effects, HUD | Renderer Agent |
| 5–6 hr | Audio: Web Audio init, spatial panning, SFX | Audio Agent |
| 6–7 hr | UI: Start screen, game over, victory screens | UI Agent |
| 7–8 hr | Integration: Wire all systems together, gameplay loop | Integration Agent |
| 8–8.5 hr | Testing & bug fixes | QA Agent |
| 8.5–9 hr | Polish: animations, effects, performance; create demo room | Polish Agent |
| 9–10 hr | Deployment: Vercel/Netlify, final submission prep | Deploy Agent |

---

## 12. Risk Mitigation

| Risk | Mitigation |
|------|-----------|
| Image processing too slow | Downscale images to 1024×768; cache processed canvas; lazy-load per room |
| Audio context issues (browser policy) | Initialize only on user click; show error message if fails |
| Ghost AI too slow/janky | Use simple distance checks instead of pathfinding; update ghosts every other frame if needed |
| Performance hits on older machines | Reduce ghost count, simplify effects, test on baseline machine |
| Scope creep (too many features) | Stick to MVP spec; defer "nice-to-haves" to Phase 2 |

---

## 13. Appendix: Game Balance Parameters (Steering)

These values are tunable and documented in `/kiro/steering/game-balance.md`.

**Room-Based Progression** (difficulty ramps across rooms):

```yaml
# Room 1 - Learning Phase
room_1:
  ghosts:
    spawnCount: 4
    health: 20
    damagePerAttack: 6
    detectionRange: 180
    moveSpeed: 1.0
    attackCooldown: 1.5

# Room 2 - Skill Test
room_2:
  ghosts:
    spawnCount: 6
    health: 23
    damagePerAttack: 7
    detectionRange: 190
    moveSpeed: 1.2
    attackCooldown: 1.4

# Room 3 - Intensity Rise
room_3:
  ghosts:
    spawnCount: 8
    health: 25
    damagePerAttack: 8
    detectionRange: 200
    moveSpeed: 1.4
    attackCooldown: 1.3

# Room 4 - Final Gauntlet
room_4:
  ghosts:
    spawnCount: 10
    health: 28
    damagePerAttack: 9
    detectionRange: 210
    moveSpeed: 1.5
    attackCooldown: 1.2

# Weapon Stats
weapons:
  knife:
    damage: 15
    range: 40
    cooldown: 0.3
    animation_duration: 200ms
  stick:
    damage: 10
    range: 60
    cooldown: 0.4
    animation_duration: 250ms

# Player Stats
player:
  startingHealth: 100
  healthRecovery: 0
  healthRegenPerSecond: 0

# UI/Audio
audio:
  ambientVolume: 0.3
  whisperVolume: 0.5
  sfxVolume: 0.7
  whisperFrequency: 3  # Seconds between whisper events

# Visual Effects
effects:
  damageFlashDuration: 200ms
  hitstopDuration: 100ms
  screenShakeMagnitude: 8px
  vignetteDarkness: 0.4
  fogOpacity: 0.1
```

---

**Version**: 1.0  
**Last Updated**: 3rd December 2026 
**Status**: Ready for Implementation
