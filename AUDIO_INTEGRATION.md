# Audio System Integration Guide

This document explains how to integrate the `AudioManager` with the game engine and UI components.

## Overview

The `AudioManager` class (`src/game/audio.ts`) provides a fully decoupled Web Audio API interface that:
- Handles browser audio context initialization on first user interaction
- Loads and caches audio files with synthesis fallback
- Provides spatial audio panning and distance attenuation
- Manages audio playback lifecycle (limits concurrent sounds)
- Gracefully handles missing audio files

## Key Design Principles

1. **Decoupled from Game Logic**: AudioManager does not depend on game state; it only responds to method calls
2. **Browser Policy Compliant**: Requires user interaction (click/keydown) before creating AudioContext
3. **Graceful Degradation**: If audio files cannot be loaded, synthesized fallback tones are used
4. **Performance Optimized**: Caches decoded audio buffers, limits concurrent sounds to 16

## Integration Points

### 1. Game Startup (GameContainer or main component)

```typescript
import { AudioManager } from '@/game/audio'

export class GameContainer extends React.Component {
  private audioManager: AudioManager = new AudioManager()

  componentDidMount() {
    // Set up click/keydown listener for first user interaction
    document.addEventListener('click', this.handleFirstInteraction)
    document.addEventListener('keydown', this.handleFirstInteraction)
  }

  private handleFirstInteraction = async () => {
    // Initialize audio on first user interaction (required by browsers)
    await this.audioManager.initializeWithUserInteraction()
    
    // Remove listener after first interaction
    document.removeEventListener('click', this.handleFirstInteraction)
    document.removeEventListener('keydown', this.handleFirstInteraction)
  }

  componentWillUnmount() {
    this.audioManager.dispose()
  }
}
```

### 2. Game Start Event (engine.ts)

When game transitions to PLAYING state:

```typescript
export class GameEngine {
  private audioManager: AudioManager

  public startGame() {
    this.game.state = 'PLAYING'
    this.audioManager.playAmbient() // Start background loop
  }
}
```

### 3. Ghost Events (engine.ts event system)

```typescript
// When ghost is detected (enters CHASING state)
private onGhostDetected(ghost: Ghost) {
  this.eventListeners.get('GHOST_DETECTED')?.forEach(listener => {
    listener({ type: 'GHOST_DETECTED', data: ghost })
  })
  // In component listening to this event:
  // this.audioManager.playWhisper(panValue, distance)
}

// When ghost is killed
private onGhostKilled(ghost: Ghost) {
  this.eventListeners.get('GHOST_KILLED')?.forEach(listener => {
    listener({ type: 'GHOST_KILLED', data: ghost })
  })
  // In component:
  // const panValue = this.audioManager.calculatePan(ghost.position.x, playerX)
  // this.audioManager.playSFX('ghostKill', AUDIO.sfx.ghostKill)
  // this.audioManager.playSpatial('ghostKill', panValue, distance, AUDIO.sfx.ghostKill)
}

// When player takes damage
private onPlayerDamaged() {
  // In component:
  // this.audioManager.playSFX('damage', AUDIO.sfx.damage)
}

// When item is picked up
private onItemPickedUp(item: Item) {
  // In component:
  // this.audioManager.playSFX('pickup', AUDIO.sfx.pickup)
}
```

### 4. Combat Events (engine.ts)

```typescript
// When weapon swings
public swing() {
  // In component:
  // this.audioManager.playSFX('swing', AUDIO.sfx.swing)
}

// When weapon hits ghost
public hitGhost(ghost: Ghost) {
  // In component:
  // this.audioManager.playSFX('hit', AUDIO.sfx.hit)
  // Also add spatial version for distance effect:
  // const panValue = this.audioManager.calculatePan(ghost.position.x, playerX)
  // const distance = calculateDistance(playerX, playerY, ghost.position.x, ghost.position.y)
  // this.audioManager.playSpatial('hit', panValue, distance, AUDIO.sfx.hit)
}
```

### 5. Room Transition

```typescript
// When room is cleared (all ghosts defeated)
public onRoomCleared() {
  // In component:
  // this.audioManager.stopAmbient()
  // Play "victory" or transition sound if available
  // this.audioManager.playSFX('victory', 0.8) // Will synthesize if not in buffers
}

// When entering new room
public onRoomEnter() {
  // In component:
  // this.audioManager.playAmbient() // Restart ambient for new room
}
```

## Audio Files Required

The following audio files should be placed in `/public/audio/`:

```
/public/audio/
  ├─ ambient.mp3           # Eerie background (loops)
  ├─ whisper1.mp3          # Ghost whisper variant 1 (panned)
  ├─ whisper2.mp3          # Ghost whisper variant 2 (panned)
  ├─ whisper3.mp3          # Ghost whisper variant 3 (panned)
  ├─ pickup.mp3            # Item pickup sound
  ├─ swing.mp3             # Weapon swing sound
  ├─ hit.mp3               # Ghost hit impact
  ├─ damage.mp3            # Player damage/pain sound
  └─ ghostKill.mp3         # Ghost death sound
```

If audio files are not available, the system will synthesize fallback tones:
- **pickup**: 880 Hz sine wave, 0.1s
- **swing**: 220 Hz triangle wave, 0.2s
- **hit**: 150 Hz sine wave, 0.15s
- **damage**: 100 Hz sawtooth wave, 0.3s
- **ghostKill**: 200 Hz sine wave, 0.4s
- **whisper1/2/3**: 150/180/120 Hz sine waves, 1.5s (panned)
- **ambient**: 60 Hz sine wave, looping

## API Reference

### Initialization
```typescript
await audioManager.initializeWithUserInteraction()
```
Must be called after first user interaction (click/keydown). Loads all audio files in parallel.

### Audio Playback
```typescript
// Play ambient loop
audioManager.playAmbient()
audioManager.stopAmbient()

// Play sound effect
audioManager.playSFX(name: string, volume?: number)

// Play with spatial panning
audioManager.playSpatial(name: string, panValue: number, distance: number, volume?: number)

// Play random whisper with panning
audioManager.playWhisper(panValue?: number, distance?: number)
```

### Spatial Audio Calculations
```typescript
// Calculate pan based on ghost position
const panValue = audioManager.calculatePan(ghostX, playerX, maxDistance)

// Calculate volume attenuation based on distance
const attenuation = audioManager.calculateDistanceAttenuation(distance)
```

### Volume Control
```typescript
audioManager.setMasterVolume(volume) // 0.0–1.0
const volume = audioManager.getMasterVolume()
```

### Status Checking
```typescript
audioManager.getIsInitialized() // boolean
audioManager.getContextState()  // 'running' | 'suspended' | 'closed' | 'not-initialized'
```

### Cleanup
```typescript
audioManager.dispose() // Stops all audio, closes context, frees memory
```

## Configuration

Audio levels and whisper frequency are defined in `src/utils/constants.ts`:

```typescript
export const AUDIO = {
  masterVolume: 0.7,
  ambient: 0.3,
  whisper: 0.5,
  sfx: {
    pickup: 0.6,
    swing: 0.5,
    hit: 0.8,
    damage: 0.9,
    ghostKill: 0.8,
  },
  whisperFrequency: 3000,  // ms between whispers
  maxWisperDistance: 400,  // px for attenuation calculation
}
```

Adjust these values to tune audio balance for your game.

## Example: Full Event-Driven Audio Integration

```typescript
// In GameContainer.tsx
export class GameContainer extends React.Component {
  private audioManager = new AudioManager()
  private gameEngine = new GameEngine()

  componentDidMount() {
    // Listen for first user interaction
    document.addEventListener('click', this.initAudio)
    document.addEventListener('keydown', this.initAudio)

    // Subscribe to game events
    this.gameEngine.on('GHOST_KILLED', this.onGhostKilled)
    this.gameEngine.on('PLAYER_DAMAGED', this.onPlayerDamaged)
    this.gameEngine.on('ITEM_PICKED_UP', this.onItemPickedUp)
  }

  private initAudio = async () => {
    document.removeEventListener('click', this.initAudio)
    document.removeEventListener('keydown', this.initAudio)
    
    await this.audioManager.initializeWithUserInteraction()
    this.gameEngine.startGame()
    this.audioManager.playAmbient()
  }

  private onGhostKilled = (ghost: Ghost) => {
    const panValue = this.audioManager.calculatePan(
      ghost.position.x,
      960 // playerX (center of screen in 1920px width)
    )
    this.audioManager.playSpatial(
      'ghostKill',
      panValue,
      0, // distance
      AUDIO.sfx.ghostKill
    )
  }

  private onPlayerDamaged = () => {
    this.audioManager.playSFX('damage', AUDIO.sfx.damage)
  }

  private onItemPickedUp = (item: Item) => {
    this.audioManager.playSFX('pickup', AUDIO.sfx.pickup)
  }

  componentWillUnmount() {
    this.gameEngine.off('GHOST_KILLED', this.onGhostKilled)
    this.gameEngine.off('PLAYER_DAMAGED', this.onPlayerDamaged)
    this.gameEngine.off('ITEM_PICKED_UP', this.onItemPickedUp)
    this.audioManager.dispose()
  }

  render() {
    return <div>{/* Game UI */}</div>
  }
}
```

## Browser Compatibility

- **Chrome/Edge**: Full support
- **Firefox**: Full support
- **Safari**: Full support (uses webkitAudioContext)
- **Mobile browsers**: Supported (requires user interaction before audio plays)
- **Internet Explorer**: Not supported (use polyfills if needed)

## Performance Considerations

- **Memory**: Decoded audio buffers cached in memory (~500KB for all SFX + ambient)
- **CPU**: Minimal impact; audio processing offloaded to native Web Audio API
- **Concurrent Sounds**: Limited to 16 simultaneous nodes to avoid CPU overload
- **Garbage Collection**: Audio nodes cleaned up automatically after playback

## Troubleshooting

### No audio plays
- Ensure `initializeWithUserInteraction()` is called after first user interaction
- Check browser console for errors
- Verify audio files exist in `/public/audio/`
- Check browser's autoplay policy (some browsers block audio)

### Audio context is "suspended"
- Call `initializeWithUserInteraction()` and the context will resume
- Some browsers require explicit resume after creating the context

### Synthesis fallback is used
- Audio file failed to load (check network tab in DevTools)
- File path is incorrect or file doesn't exist
- Fallback synthesis works fine; no action needed

### High CPU usage
- Reduce concurrent sounds (lower `maxConcurrentSounds`)
- Disable synthesis for less important sounds
- Use lower-quality audio files

## Security & Privacy

- All audio processing happens client-side; no data is sent to servers
- Audio files are served from `/public/audio/` (same domain)
- No audio recording or capture occurs
