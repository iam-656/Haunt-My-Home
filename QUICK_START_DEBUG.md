# Quick Start: Testing & Debugging Phase 6

## Fastest Way to Verify Everything Works

### 1. Enable Debug Mode (Browser Console)
```javascript
window.__HAUNTED_HOME_DEBUG__ = true
```

Then reload the page. You'll see debug logs like:
```
[Haunted Home] Starting game with images: 4
[Haunted Home] Renderer initialized
[Haunted Home] Ghost detected, whisper played { ghostId: 'ghost-1-0', pan: -0.3 }
[Haunted Home] Attack hit { ghostsHit: 1, damage: 15 }
```

### 2. Run Performance Test (Browser Console)
```javascript
window.__HAUNTED_HOME_PERFTEST__()
```

Output example:
```
Starting performance test (300 frames)...
Frame 0/300 - FPS: 59
Frame 60/300 - FPS: 60
Frame 120/300 - FPS: 59
...
=== HAUNTED HOME DEBUG STATS ===
Frames: 300
FPS: 59
Avg Frame Time: 16.95ms
Min/Max Frame Time: 15.23ms / 18.42ms
✅ Performance: EXCELLENT (55+ FPS)
```

### 3. Run Gameplay Integration Test (Browser Console)
```javascript
window.__HAUNTED_HOME_GAMETEST__()
```

Output example:
```
Starting gameplay integration test...
✓ ITEM_PICKED_UP
✓ GHOST_DETECTED
✓ ATTACK_HIT
✓ GHOST_KILLED
✓ PLAYER_DAMAGED
✓ ROOM_CLEARED

=== GAMEPLAY TEST RESULTS ===
Total Events: 23
✅ Gameplay Integration: PASSED
```

### 4. Run State Consistency Test (Browser Console)
```javascript
window.__HAUNTED_HOME_CONSISTENCY__()
```

Output example:
```
Starting state consistency test...
✅ State Consistency: PASSED (300 frames verified)
```

## Testing Checklist During Gameplay

### Visual Feedback
- [ ] Weapon appears in bottom-right corner when grabbed
- [ ] Screen shakes when you hit a ghost or take damage
- [ ] Red flash appears when you take damage
- [ ] Ghost disappears when defeated
- [ ] Room number updates when advancing rooms

### Audio Feedback
- [ ] Ambient background sound plays
- [ ] Whispers emit around you when ghosts detected
- [ ] Sound plays when you grab a weapon
- [ ] "Whoosh" sound on attack
- [ ] "Thud" on successful hit
- [ ] Scream sound when ghost dies
- [ ] Alert sound when you take damage

### Gameplay Mechanics
- [ ] WASD or Arrow keys move player
- [ ] E key grabs nearest weapon
- [ ] Click attacks with held weapon
- [ ] Moving near ghosts makes them chase
- [ ] Attack reduces ghost health (can see it disappear)
- [ ] Taking damage reduces health bar
- [ ] All ghosts defeated → next room
- [ ] Final room cleared → Victory screen
- [ ] Health reaches 0 → Game Over screen
- [ ] Restart button resets game

### Performance
- [ ] Game runs smoothly (no stuttering)
- [ ] Input responds immediately (no lag)
- [ ] Screen effects are smooth (shake, flash)
- [ ] FPS counter shows 55+ (if debug enabled)

## Debug Tools Reference

### Available Functions
```javascript
// Enable/disable debug logging
window.__HAUNTED_HOME_DEBUG__ = true/false

// Run performance test (300 frames)
window.__HAUNTED_HOME_PERFTEST__(300)
// Or custom frame count:
window.__HAUNTED_HOME_PERFTEST__(600)  // 600 frames

// Run gameplay integration test
window.__HAUNTED_HOME_GAMETEST__()

// Run state consistency test
window.__HAUNTED_HOME_CONSISTENCY__(300)
// Or custom frame count:
window.__HAUNTED_HOME_CONSISTENCY__(600)

// Get debugger instance for detailed stats
const debugger = window.__HAUNTED_HOME_GET_DEBUGGER__()
debugger.printStats()
debugger.getEventLog()
debugger.reset()

// Get debug stats object
const stats = debugger.getStats()
console.log(stats.fps)        // Current FPS
console.log(stats.frameCount) // Frames rendered
console.log(stats.eventCount) // Events emitted
```

## Common Debug Outputs

### Expected Console Output (Debug Enabled)
```
[Haunted Home] Starting game with images: 4
[Haunted Home] Renderer initialized
[Haunted Home] Game started on Room 1 { health: 100, ghosts: 4 }
[Haunted Home] Ghost detected, whisper played { ghostId: 'ghost-1-0', pan: -0.3 }
[Haunted Home] Item picked up { itemType: 'knife' }
[Haunted Home] Attack hit { ghostsHit: 1, damage: 15 }
[Haunted Home] Ghost killed { totalKills: 1 }
[Haunted Home] Player damaged { damage: 6, health: 94 }
[Haunted Home] Room cleared { room: 1 }
[Haunted Home] FPS: 58
```

### Expected Performance Output
```
Frame 0/300 - FPS: 60
Frame 60/300 - FPS: 60
Frame 120/300 - FPS: 59
Frame 180/300 - FPS: 60
Frame 240/300 - FPS: 59

=== HAUNTED HOME DEBUG STATS ===
Frames: 300
FPS: 59
Avg Frame Time: 16.95ms
Min/Max Frame Time: 15.23ms / 18.42ms
Events: 0
Ghosts Killed: 0
Items Grabbed: 0
Damage Dealt: 0
✅ Performance: EXCELLENT (55+ FPS)
```

### Expected Gameplay Test Output
```
📋 Phase 1: Simulating gameplay for 5 seconds...
✓ GHOST_DETECTED
✓ PLAYER_DAMAGED

📋 Phase 2: Testing item grabbing...
✓ ITEM_PICKED_UP

📋 Phase 3: Testing combat...
✓ ATTACK_HIT
✓ GHOST_KILLED

📋 Phase 4: Testing room clearing...
✓ ROOM_CLEARED

📋 Phase 5: Testing room progression...

=== GAMEPLAY TEST RESULTS ===
Total Events: 6
  GHOST_DETECTED: 1
  ITEM_PICKED_UP: 1
  ATTACK_HIT: 1
  GHOST_KILLED: 1
  PLAYER_DAMAGED: 2
  ROOM_CLEARED: 1

✅ Gameplay Integration: PASSED
```

## Troubleshooting

### No Debug Output
- Check: `window.__HAUNTED_HOME_DEBUG__` is set to `true`
- Reload page after setting the flag
- Open browser DevTools console (F12)

### Performance Low (< 55 FPS)
- Check browser tab is focused (not hidden)
- Close other browser tabs
- Check for other heavy applications running
- Try on a different browser
- Performance test shows what's expected: `window.__HAUNTED_HOME_PERFTEST__()`

### Audio Not Playing
- Check browser volume is on
- Reload page (audio context needs user interaction to initialize)
- Click on game before expecting audio
- Check browser console for audio errors
- Game continues without audio if initialization fails (graceful fallback)

### Input Not Responding
- Click on canvas first to focus
- Check you're using correct keys: WASD for move, E for grab, Click to attack
- Use Space bar as alternative attack key

### Game Stuck
- Reload page (Ctrl+R or Cmd+R)
- Clear browser cache (Ctrl+Shift+Delete)
- Try different browser

## File Structure for Reference

```
src/
├── components/
│   └── GameContainer.tsx      ← Main integration (458 lines)
├── game/
│   ├── engine.ts              ← Game logic (620+ lines)
│   ├── renderer.ts            ← Graphics (500+ lines)
│   ├── audio.ts               ← Audio system (450+ lines)
│   ├── gameplay-integration.test.ts  ← Tests (550+ lines)
│   └── types.ts               ← Type definitions
├── utils/
│   ├── constants.ts           ← Game balance parameters
│   └── gameplayDebug.ts       ← Debug utilities (600+ lines)
└── app/
    └── layout.tsx             ← Debug script initialization

Documentation/
├── GAMEPLAY_INTEGRATION.md    ← Complete integration guide (1,245 lines)
├── PHASE_6_COMPLETION.md      ← Completion report (398 lines)
└── QUICK_START_DEBUG.md       ← This file
```

## Next Steps

1. **Run the game** and play through one complete round
2. **Enable debug mode** to see all events firing
3. **Run performance test** to verify 60fps
4. **Run gameplay test** to verify all systems communicating
5. **Check console logs** for any warnings or errors
6. **Submit for hackathon review!** ✅

---

For more detailed information, see:
- **GAMEPLAY_INTEGRATION.md** - Complete architecture and implementation details
- **PHASE_6_COMPLETION.md** - Full completion verification report
