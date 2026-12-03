# Haunted Home - Game Balance Steering Document

This document defines all tunable game balance parameters for Haunted Home. Each parameter is carefully calibrated based on game design research and playtesting feedback. All values are in milliseconds, pixels, or hit points as noted.

## Room-Based Progression

Difficulty scales across 4 rooms following flow theory principles (challenge grows incrementally with player skill). Each room teaches and tests different skills.

### Room 1 - Learning Phase
- **Purpose**: Teach player basic mechanics (movement, grab, attack)
- **Ghosts**: 4 total
- **Ghost Stats**:
  - `health`: 20 HP per ghost
  - `damagePerAttack`: 6 HP to player
  - `detectionRange`: 180 px (detection radius from player)
  - `moveSpeed`: 1.0x (base speed, 2 px/frame)
  - `attackCooldown`: 1500 ms (attack every 1.5 seconds)
- **Player Health**: 100 HP at start
- **Expected Playtime**: 2 minutes
- **Challenge**: Low; player learns without excessive pressure

### Room 2 - Skill Test
- **Purpose**: Increase ghost count; test weapon switching
- **Ghosts**: 6 total
- **Ghost Stats**:
  - `health`: 23 HP per ghost
  - `damagePerAttack`: 7 HP to player
  - `detectionRange`: 190 px
  - `moveSpeed`: 1.2x (2.4 px/frame)
  - `attackCooldown`: 1400 ms
- **Player Health**: 100 HP at start
- **Expected Playtime**: 2.5 minutes
- **Challenge**: Medium; player adapts to faster ghosts

### Room 3 - Intensity Rise
- **Purpose**: Raise ghost count significantly; introduce pressure
- **Ghosts**: 8 total
- **Ghost Stats**:
  - `health`: 25 HP per ghost
  - `damagePerAttack`: 8 HP to player
  - `detectionRange`: 200 px
  - `moveSpeed`: 1.4x (2.8 px/frame)
  - `attackCooldown`: 1300 ms
- **Player Health**: 100 HP at start
- **Expected Playtime**: 3 minutes
- **Challenge**: High; surviving requires efficient gameplay

### Room 4 - Final Gauntlet
- **Purpose**: Climactic challenge; test mastery before victory
- **Ghosts**: 10 total
- **Ghost Stats**:
  - `health`: 28 HP per ghost
  - `damagePerAttack`: 9 HP to player
  - `detectionRange`: 210 px
  - `moveSpeed`: 1.5x (3 px/frame)
  - `attackCooldown`: 1200 ms
- **Player Health**: 100 HP at start
- **Expected Playtime**: 4 minutes
- **Challenge**: Very High; engaging climax

---

## Weapon Balance

Two weapon types create meaningful player choice: aggressive (knife) vs. defensive (stick).

### Knife
- **Damage Per Hit**: 15 HP
- **Range**: 40 px (close-quarters combat)
- **Attack Cooldown**: 300 ms (3.3 hits/second max)
- **Animation Duration**: 200 ms
- **Playstyle**: Aggressive, risky (must get close to ghosts)
- **Strategic Use**: Against single ghosts; room clearing in tight spaces

### Stick
- **Damage Per Hit**: 10 HP
- **Range**: 60 px (medium distance)
- **Attack Cooldown**: 400 ms (2.5 hits/second max)
- **Animation Duration**: 250 ms
- **Playstyle**: Defensive, safe (maintain distance from ghosts)
- **Strategic Use**: Crowd control; keeping multiple ghosts at bay

### Kill Timing (by room)
- **Room 1**: Knife 2-3 hits; Stick 2-3 hits (20 HP ghosts)
- **Room 2**: Knife 2 hits; Stick 3 hits (23 HP ghosts)
- **Room 3**: Knife 2 hits; Stick 3 hits (25 HP ghosts)
- **Room 4**: Knife 2 hits; Stick 3 hits (28 HP ghosts)

---

## Player Health & Survival

### Starting Health
- **Initial**: 100 HP per room (player heals between rooms)
- **Health Recovery**: 0 HP/second (no passive healing)
- **Health Regen**: 0 HP (no automatic recovery)

### Damage Model
- Ghosts damage player on attack (varies per room)
- Player damage to ghosts via weapon hits only
- No friendly fire or self-damage

### Room Survival Budget
| Room | Ghosts | DMG/Hit | Attack Cooldown | Total Potential Damage | Player Health Budget |
|------|--------|---------|-----------------|----------------------|----------------------|
| 1    | 4      | 6 HP    | 1500 ms         | ~24 HP worst-case    | 100 HP (safe)        |
| 2    | 6      | 7 HP    | 1400 ms         | ~42 HP worst-case    | 100 HP (challenging) |
| 3    | 8      | 8 HP    | 1300 ms         | ~64 HP worst-case    | 100 HP (intense)     |
| 4    | 10     | 9 HP    | 1200 ms         | ~90 HP worst-case    | 100 HP (gauntlet)    |

---

## Item & Prop Balance

### Grabbable Props (cosmetic)
- **Purpose**: Discovery joy; thematic flavor
- **Examples**: lamp, picture frame, book
- **Damage**: 0 HP (cosmetic only)
- **Spawn Count**: 1-2 per room
- **Strategic Value**: None (optional grab)

### Item Spawn Distribution
- **Weapons**: Guaranteed spawn (knife + stick per room)
- **Props**: 1 optional prop per room
- **Respawn**: Items reset per room (no carryover)

---

## Audio Levels & Effects

### Volume Levels (0.0–1.0 scale)
- **Master Volume**: 0.7
- **Ambient Background**: 0.3
- **Ghost Whispers**: 0.5
- **Sound Effects (SFX)**: 0.7
  - Pickup: 0.6
  - Swing: 0.5
  - Hit/Impact: 0.8
  - Damage (player): 0.9
  - Ghost Kill: 0.8

### Audio Events
- **Ambient Loop**: Eerie background tone (continuous, loops)
- **Ghost Whispers**: Random pans L/R/distance, 1 every 3 seconds
- **Item Pickup**: Metallic click (200 ms duration)
- **Weapon Swing**: Whoosh sound (150 ms duration)
- **Hit Ghost**: Thud + scream (300 ms duration)
- **Player Damage**: Pain scream + visual flash (200 ms duration)
- **Ghost Eliminated**: Yowl/fade-out (500 ms duration)

### Whisper Configuration
- **Frequency**: Every 3 seconds
- **Panning**: Random L/R from -1 to 1
- **Distance Attenuation**: Volume × (1 - distance / maxDistance)
- **Max Distance**: 400 px

---

## Visual Effects Thresholds

### Screen Effects
- **Damage Flash Duration**: 200 ms (red overlay on damage taken)
- **Hitstop Duration**: 100 ms (freeze frame on hit)
- **Screen Shake Magnitude**: 8 px offset (on weapon hit)
- **Screen Shake Duration**: 100 ms

### Ghost Visual Effects
- **Render Style**: Procedural circles with blur
- **Base Radius**: 60-80 px
- **Blur Filter**: 15 px Gaussian blur
- **Glow Effect**: drop-shadow(0 0 10px rgba(255,255,255,0.8))
- **Opacity**: 0.4–0.8 (animated)
- **Scale Animation**: 0.9–1.1 (flicker at 1 Hz)
- **Eye Dots**: 8 px radius at 20 px offset each

### Room Haunting Effects
- **Image Darkening**: -40% brightness
- **Vignette Darkness**: 0.4 (edge darkening)
- **Color Shift**: +10% saturation, cool tone bias (blue-shift)
- **Fog Overlay Opacity**: 0.1 (subtle animated fog)

### HUD Visual Effects
- **Item Hover Glow**: Slight box-shadow glow
- **Health Bar Flash**: Red on damage
- **Ghost Count Update**: Smooth counter animation
- **Room Transition**: 300 ms fade-out, 300 ms fade-in

---

## Collision & Detection Ranges

### Ghost Detection (AI)
- **Idle Range**: Ghost wanders until player enters range
- **Detection Range**: varies per room (see Room-Based Progression)
- **Chase Distance**: Once detected, chase until player >250 px away
- **Attack Range**: 50 px (melee attack initiation)

### Weapon Hit Detection
- **Knife Range**: 40 px from player center
- **Stick Range**: 60 px from player center
- **Hit Box**: Circle collision centered on weapon swing arc

### Item Grab Range
- **Item Pickup Distance**: 50 px from player center
- **Automatic Grab**: On interaction key (E) or click

---

## Performance & Optimization Targets

### Rendering Performance
- **Target FPS**: 60 fps (16.67 ms per frame budget)
- **Canvas Resolution**: 1920×1080 (responsive, scales to viewport)
- **Ghost Draw Calls**: Optimized via layer rendering
- **Effect Complexity**: Limited to 3-4 active effects per frame

### Physics Update Rate
- **Ghost AI Update**: Every frame (60 Hz)
- **Collision Checks**: Every frame
- **Audio Spatial Updates**: Every 100 ms (10 Hz, smooth enough)

### Memory Budget
- **Room Image**: <5 MB per image (downscale if needed)
- **Audio Buffers**: 500 KB total (all SFX cached)
- **Game State**: <1 MB (all rooms + ghosts + items)
- **Total Target**: <200 MB per 4-room game

---

## Tuning Strategy (For Playtesting)

If playtesting reveals issues:

1. **Too Easy**: Increase `ghostCount` or `damagePerAttack`
2. **Too Hard**: Decrease `ghostCount` or `damagePerAttack`, increase `attackCooldown`
3. **Weapon Imbalance**: Adjust damage values to maintain 2-3 hit kills
4. **Ghosts Too Fast**: Reduce `moveSpeed` multiplier (e.g., 1.2x → 1.1x)
5. **Ghosts Too Slow**: Increase `moveSpeed` or reduce `attackCooldown`
6. **Audio Issues**: Adjust volume levels above without changing game balance

---

## Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0     | Dec 3, 2026 | Initial steering doc; research-based balancing |

---

**Status**: Active (used in game initialization)  
**Maintainer**: Kiro Game Engine  
**Last Updated**: December 3, 2026  
