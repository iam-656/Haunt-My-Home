# PHASE 6: Gameplay Loop Integration

## Overview
Full integration of GameEngine, Renderer, AudioManager, and UI components into a cohesive gameplay loop with event-driven architecture, input handling, and state management.

## Architecture

### Component Integration
```
GameContainer (React Component)
├── Initializes GameEngine, Renderer, AudioManager
├── Main Game Loop (requestAnimationFrame)
│   ├── engine.update(deltaTime)
│   ├── renderer.render(gameState, deltaTime)
│   └── State sync with React
├── Input Handling (keyboard, mouse)
├── Event Listeners (engine → audio reactions)
└── State Transitions (PLAYING → WIN/LOSE)
```

## Implementation Details

### 1. GameContainer.tsx Enhancements

#### Game Loop (60fps target)
- **Main loop**: `requestAnimationFrame` for smooth rendering
- **Delta time**: Capped at 100ms to prevent massive jumps
- **State sync**: Updates React state each frame for HUD updates
- **FPS monitoring**: Tracks performance for debug logging

```typescript
// Core loop structure
const gameLoop = (currentTime: number) => {
  const deltaTime = Math.min(currentTime - lastTimeRef.current, 100)
  
  engine.update(deltaTime)           // Game logic
  const updatedGameState = engine.getGameState()
  setGameInstance(updatedGameState)  // React state sync
  renderer.render(updatedGameState, deltaTime)  // Rendering
  
  gameLoopRef.current = requestAnimationFrame(gameLoop)
}
```

#### Event Listeners (Engine → Audio)
Connected engine events to audio reactions:
- `GHOST_DETECTED` → `playWhisper()` with spatial panning
- `ITEM_PICKED_UP` → `playSFX('pickup')`
- `GHOST_KILLED` → `playSFX('ghostKill')` + screen shake
- `PLAYER_DAMAGED` → `playSFX('damage')` + visual flash
- `ROOM_CLEARED` → Transition to next room
- `VICTORY` / `GAME_OVER` → End screen

```typescript
engine.addEventListener('GHOST_DETECTED', ({ data }) => {
  const ghost = room.ghosts.find(g => g.id === data.ghostId)
  const panValue = audioManager.calculatePan(ghost.position.x, playerPos.x)
  const distance = Math.hypot(...)
  audioManager.playWhisper(panValue, distance)
})
```

#### Input Validation & Throttling
- **Grab validation**: Don't grab if already holding weapon
- **Attack throttling**: 300ms cooldown to prevent input spam
- **State validation**: Only process input during PLAYING state
- **Boundary checking**: Room transition validation

```typescript
const handleAttack = useCallback(() => {
  const now = Date.now()
  if (now - lastAttackTimeRef.current < attackCooldownMs) return
  lastAttackTimeRef.current = now
  
  const result = engine.attack(weaponType)
  if (result.hit) {
    audioManager.playSFX('hit')
    renderer.triggerScreenShake()
  }
}, [])
```

### 2. GameEngine Integration

#### Update Loop Flow
```typescript
engine.update(deltaTime) {
  1. Update player movement (from inputState)
  2. Update all ghosts (AI, collision detection)
  3. Count alive ghosts
  4. Check room cleared → auto-advance or victory
  5. Check game over → health <= 0
  6. Emit events for state changes
}
```

#### Player Movement
- Called each frame based on input state
- Respects room bounds (50px buffer)
- Uses constant move speed (2 px/frame)

#### Ghost AI Updates
- **Idle**: Wander slowly (30% of ghost speed)
- **Chasing**: Move toward player at full speed
- **Attacking**: Reduced speed (50%), deal damage every attackCooldown ms

#### Event System
All events use typed listener pattern:
```typescript
engine.addEventListener('GHOST_KILLED', listener)
engine.removeEventListener('GHOST_KILLED', listener)
```

### 3. Audio Integration

#### Spatial Audio for Ghosts
- **Pan calculation**: Ghost X position relative to player
- **Distance attenuation**: Volume decreases with distance
- **Whisper frequency**: Every 3 seconds

```typescript
const panValue = calculatePan(ghostX, playerX, maxDistance)
const distance = distanceBetween(ghostPos, playerPos)
playWhisper(panValue, distance)
```

#### Audio Fallback
- Uses Web Audio synthesis if files unavailable
- Game continues without audio (graceful degradation)
- No crash on audio initialization failure

### 4. Renderer Integration

#### Visual Effects Triggered by Events
- **Screen shake**: 8px offset for 100ms (ghost hit, player damage)
- **Damage flash**: Red overlay fading over 200ms
- **Hand animation**: Weapon swing feedback

```typescript
// Triggered from GameContainer
renderer.triggerScreenShake()      // On hit
renderer.triggerDamageFlash()      // On player damage
renderer.triggerHandAttackAnimation()  // On attack
```

#### Real-time HUD Updates
- Health bar with color gradient (green → yellow → red)
- Ghost count display
- Room progression indicator
- First-person hand overlay with item preview

## Edge Case Handling

### 1. Rapid Input
- Attack cooldown throttles rapid clicks to 300ms intervals
- Grab validation prevents duplicate holds
- Input state properly reset after animations

### 2. Audio Issues
- Try/catch wraps audio initialization
- Game continues if audio fails
- Console warning issued but doesn't block gameplay

### 3. Window Resize
- Canvas maintains game resolution (1920x1080)
- CSS scaling handles responsive display
- Event listener added for resize handling

### 4. Browser Back Button
- Game state persists in refs
- No external navigation without cleanup
- Resources cleaned up on unmount

### 5. Empty Room
- Room clearing checked each frame
- Auto-transition if 0 ghosts detected
- Victory check on final room

### 6. No Weapon Available
- Attack validation checks heldItem before executing
- Grab can still function when no weapon held
- UI shows "No weapon" state

## Performance Targets

### FPS Monitoring
- Target: 60 fps (16.67ms per frame budget)
- Debug logging available via `window.__HAUNTED_HOME_DEBUG__ = true`
- Performance test: `window.__HAUNTED_HOME_PERFTEST__()`

### Resource Cleanup
- Animation frames cancelled on unmount
- Audio stopped and disposed
- Event listeners removed
- Refs cleared for garbage collection

## Testing & Verification

### Integration Tests
Run gameplay loop tests:
```bash
npm run test:ci -- gameplay-integration.test.ts
```

Covers:
- ✅ Game initialization
- ✅ Input handling
- ✅ Item grabbing
- ✅ Combat system
- ✅ Ghost AI
- ✅ Player health & game over
- ✅ Room progression
- ✅ Event system
- ✅ Performance & edge cases

### Debug Tools (Browser Console)

Enable debug logging:
```javascript
window.__HAUNTED_HOME_DEBUG__ = true
```

Run performance test (300 frames):
```javascript
window.__HAUNTED_HOME_PERFTEST__()
// Output: FPS, avg frame time, min/max times
```

Run gameplay integration test:
```javascript
window.__HAUNTED_HOME_GAMETEST__()
// Output: Event log showing GHOST_DETECTED, ITEM_PICKED_UP, etc.
```

Run state consistency test (300 frames):
```javascript
window.__HAUNTED_HOME_CONSISTENCY__()
// Verifies health, ghost count, positions remain valid
```

Get debugger instance:
```javascript
const debugger = window.__HAUNTED_HOME_GET_DEBUGGER__()
debugger.printStats()
```

## Complete Gameplay Flow

### Starting Game
1. Player clicks "Start Game"
2. Audio initialized on first user interaction
3. GameEngine created with room configuration
4. Event listeners attached for audio reactions
5. Renderer initialized with canvas
6. Game loop starts (60fps)
7. First room begins with 4 ghosts

### During Gameplay
1. **Input**: Player presses keys/mouse
2. **Update**: Engine processes movement, ghost AI, collisions
3. **Events**: Engine emits GHOST_DETECTED, ITEM_PICKED_UP, etc.
4. **Audio**: Listeners react to events
5. **Render**: Renderer displays current state
6. **HUD**: React components update with fresh data

### Room Transitions
1. All ghosts in room killed
2. Engine detects room clear → emits ROOM_CLEARED
3. Health restored to 100
4. Next room initialized
5. New ghosts spawned
6. Continue gameplay

### Victory
1. All ghosts in final room killed
2. Engine sets state to WIN
3. Game loop exits
4. Victory screen displayed
5. Player can restart

### Game Over
1. Player health reaches 0
2. Engine sets state to LOSE
3. Game loop exits
4. Game Over screen displayed
5. Player can restart

## Configuration

All balance values in `/src/utils/constants.ts`:
- Room difficulty progression
- Weapon damage/range/cooldown
- Ghost health/speed/detection range
- Audio volume levels
- Visual effect timings
- Collision ranges

## State Management

### GameEngine State
- Encapsulated in private `game` object
- Accessed via `getGameState()` for read-only snapshot
- Updated each frame via `update(deltaTime)`
- Events emitted for external listeners

### React State
- `gameState`: Overall game phase (START, PLAYING, WIN, LOSE)
- `gameInstance`: Current game snapshot for HUD
- `heldItem`: Currently held weapon
- `isAttacking`: Animation state flag
- `isGrabbing`: Animation state flag

### Animation States
- Grab: 300ms reset after grab action
- Attack: 300ms reset after attack action
- These prevent double-triggering of UI animations

## Known Limitations & Future Improvements

### Current Limitations
- Audio files are synthesized (not real recordings)
- No pause functionality
- No settings/options menu
- Single player only
- No save/load system

### Possible Enhancements
- Real audio recording/editing
- Pause menu
- Difficulty settings
- Leaderboard
- Mobile touch controls
- Gamepad support
- Multiplayer (spectator mode)

## Debugging Checklist

- [ ] Game initializes without console errors
- [ ] Audio plays when ghost detected (or falls back gracefully)
- [ ] Items can be grabbed (listen for console logs)
- [ ] Attack hits ghosts (screen shake, audio trigger)
- [ ] Ghost dies emit kill event and audio
- [ ] Room clears → auto-transition to next room
- [ ] Final room clear → Victory screen
- [ ] Player takes damage → health decreases, audio plays, flash effect
- [ ] Health reaches 0 → Game Over screen
- [ ] Restart button resets game properly
- [ ] FPS stays 55-60 during active gameplay
- [ ] No memory leaks on restart

## Files Modified/Created

**Modified:**
- `/src/components/GameContainer.tsx` - Full integration of all systems
- `/src/game/engine.ts` - Added updatePlayerMovement(), improved state management
- `/src/app/layout.tsx` - Added debug script initialization

**Created:**
- `/src/game/gameplay-integration.test.ts` - Comprehensive integration tests
- `/src/utils/gameplayDebug.ts` - Debug utilities and performance tools
- `GAMEPLAY_INTEGRATION.md` - This documentation

## Conclusion

The gameplay loop is now fully integrated with:
- ✅ 60fps game loop with delta time management
- ✅ Event-driven audio reactions
- ✅ Responsive input handling with throttling
- ✅ State transitions and edge case handling
- ✅ Performance monitoring tools
- ✅ Comprehensive test coverage
- ✅ Graceful audio fallback
- ✅ Complete resource cleanup

The game is ready for full end-to-end playtesting from start screen to victory screen.
