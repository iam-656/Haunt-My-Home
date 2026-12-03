/**
 * Gameplay Loop Debug Utilities
 * Enable debug logging to verify integration and troubleshoot issues
 * 
 * Usage in browser console:
 *   window.__HAUNTED_HOME_DEBUG__ = true  // Enable debug logs
 *   window.__HAUNTED_HOME_PERFTEST__()     // Run performance test
 *   window.__HAUNTED_HOME_GAMETEST__()     // Run gameplay test
 */

import { GameEngine } from '@/game/engine'
import { GAME_CONFIG } from './constants'

export interface GameplayDebugStats {
  frameCount: number
  fps: number
  avgFrameTime: number
  maxFrameTime: number
  minFrameTime: number
  eventCount: number
  ghostsKilled: number
  itemsGrabbed: number
  damageDealt: number
}

export class GameplayDebugger {
  private stats: GameplayDebugStats = {
    frameCount: 0,
    fps: 0,
    avgFrameTime: 0,
    maxFrameTime: 0,
    minFrameTime: Infinity,
    eventCount: 0,
    ghostsKilled: 0,
    itemsGrabbed: 0,
    damageDealt: 0,
  }

  private frameTimes: number[] = []
  private eventLog: Array<{ type: string; timestamp: number; data?: any }> = []

  /**
   * Log event with timestamp
   */
  public logEvent(eventType: string, data?: any): void {
    if (!(window as any).__HAUNTED_HOME_DEBUG__) return

    this.stats.eventCount++
    this.eventLog.push({
      type: eventType,
      timestamp: Date.now(),
      data,
    })

    console.log(`[GameEvent] ${eventType}`, data || '')
  }

  /**
   * Log frame time for performance tracking
   */
  public logFrameTime(deltaTime: number): void {
    this.frameTimes.push(deltaTime)
    this.stats.frameCount++

    // Keep only last 60 frames for FPS calculation
    if (this.frameTimes.length > 60) {
      this.frameTimes.shift()
    }

    // Update stats
    this.stats.maxFrameTime = Math.max(this.stats.maxFrameTime, deltaTime)
    this.stats.minFrameTime = Math.min(this.stats.minFrameTime, deltaTime)
    this.stats.avgFrameTime = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length
    this.stats.fps = Math.round(1000 / this.stats.avgFrameTime)
  }

  /**
   * Get current debug stats
   */
  public getStats(): GameplayDebugStats {
    return { ...this.stats }
  }

  /**
   * Print stats to console
   */
  public printStats(): void {
    console.log('=== HAUNTED HOME DEBUG STATS ===')
    console.log(`Frames: ${this.stats.frameCount}`)
    console.log(`FPS: ${this.stats.fps}`)
    console.log(`Avg Frame Time: ${this.stats.avgFrameTime.toFixed(2)}ms`)
    console.log(`Min/Max Frame Time: ${this.stats.minFrameTime.toFixed(2)}ms / ${this.stats.maxFrameTime.toFixed(2)}ms`)
    console.log(`Events: ${this.stats.eventCount}`)
    console.log(`Ghosts Killed: ${this.stats.ghostsKilled}`)
    console.log(`Items Grabbed: ${this.stats.itemsGrabbed}`)
    console.log(`Damage Dealt: ${this.stats.damageDealt}`)
  }

  /**
   * Reset stats
   */
  public reset(): void {
    this.stats = {
      frameCount: 0,
      fps: 0,
      avgFrameTime: 0,
      maxFrameTime: 0,
      minFrameTime: Infinity,
      eventCount: 0,
      ghostsKilled: 0,
      itemsGrabbed: 0,
      damageDealt: 0,
    }
    this.frameTimes = []
    this.eventLog = []
  }

  /**
   * Get event log
   */
  public getEventLog(): Array<{ type: string; timestamp: number; data?: any }> {
    return [...this.eventLog]
  }
}

// Global debugger instance
let gameDebugger: GameplayDebugger | null = null

/**
 * Get or create debugger instance
 */
export function getDebugger(): GameplayDebugger {
  if (!gameDebugger) {
    gameDebugger = new GameplayDebugger()
  }
  return gameDebugger
}

/**
 * Performance test: Run game for N frames and measure FPS
 */
export async function runPerformanceTest(frameCount: number = 300): Promise<GameplayDebugStats> {
  console.log(`Starting performance test (${frameCount} frames)...`)

  const engine = new GameEngine()
  engine.startGame()

  const dbg = getDebugger()
  dbg.reset()

  for (let i = 0; i < frameCount; i++) {
    const start = performance.now()
    engine.update(16) // 16ms = 60fps target
    const delta = performance.now() - start

    dbg.logFrameTime(delta)

    if (i % 60 === 0) {
      console.log(`Frame ${i}/${frameCount} - FPS: ${dbg.getStats().fps}`)
    }
  }

  const stats = dbg.getStats()
  dbg.printStats()

  // Determine performance quality
  if (stats.fps >= 55) {
    console.log('✅ Performance: EXCELLENT (55+ FPS)')
  } else if (stats.fps >= 48) {
    console.log('⚠️ Performance: GOOD (48-55 FPS)')
  } else if (stats.fps >= 30) {
    console.log('⚠️ Performance: ACCEPTABLE (30-48 FPS)')
  } else {
    console.log('❌ Performance: POOR (<30 FPS)')
  }

  return stats
}

/**
 * Gameplay test: Simulate basic gameplay interactions
 */
export async function runGameplayTest(): Promise<void> {
  console.log('Starting gameplay integration test...')

  const engine = new GameEngine()
  
  // Set up event tracking
  let eventCount = 0
  const events: Array<{ type: string; count: number }> = []

  const trackEvent = (eventType: string) => {
    eventCount++
    const existing = events.find((e) => e.type === eventType)
    if (existing) {
      existing.count++
    } else {
      events.push({ type: eventType, count: 1 })
    }
    console.log(`✓ ${eventType}`)
  }

  engine.addEventListener('GHOST_DETECTED', () => trackEvent('GHOST_DETECTED'))
  engine.addEventListener('ITEM_PICKED_UP', () => trackEvent('ITEM_PICKED_UP'))
  engine.addEventListener('GHOST_KILLED', () => trackEvent('GHOST_KILLED'))
  engine.addEventListener('PLAYER_DAMAGED', () => trackEvent('PLAYER_DAMAGED'))
  engine.addEventListener('ROOM_CLEARED', () => trackEvent('ROOM_CLEARED'))
  engine.addEventListener('VICTORY', () => trackEvent('VICTORY'))
  engine.addEventListener('GAME_OVER', () => trackEvent('GAME_OVER'))

  engine.startGame()

  // Phase 1: Run game for 5 seconds
  console.log('\n📋 Phase 1: Simulating gameplay for 5 seconds...')
  for (let i = 0; i < 300; i++) {
    engine.update(16)
  }

  // Phase 2: Test item grabbing
  console.log('\n📋 Phase 2: Testing item grabbing...')
  const room = engine.getCurrentRoom()
  if (room.items.length > 0) {
    const item = room.items[0]
    engine.setPlayerPosition(item.position.x, item.position.y)
    engine.grabNearestItem()
  }

  // Phase 3: Test combat
  console.log('\n📋 Phase 3: Testing combat...')
  if (room.ghosts.length > 0) {
    const ghost = room.ghosts[0]
    engine.setPlayerPosition(ghost.position.x, ghost.position.y)
    
    // Attack until ghost dies
    let attempts = 0
    while (ghost.health > 0 && attempts < 20) {
      engine.attack('knife')
      attempts++
    }
  }

  // Phase 4: Test room clearing
  console.log('\n📋 Phase 4: Testing room clearing...')
  room.ghosts.forEach((ghost) => {
    ghost.health = 0
  })
  engine.update(16)

  // Phase 5: Test room progression
  console.log('\n📋 Phase 5: Testing room progression...')
  for (let r = 2; r <= GAME_CONFIG.roomCount; r++) {
    engine.changeRoom(r)
  }

  // Print results
  console.log('\n=== GAMEPLAY TEST RESULTS ===')
  console.log(`Total Events: ${eventCount}`)
  events.forEach((e) => {
    console.log(`  ${e.type}: ${e.count}`)
  })

  if (eventCount > 0) {
    console.log('\n✅ Gameplay Integration: PASSED')
  } else {
    console.log('\n⚠️ Gameplay Integration: No events detected - check implementation')
  }
}

/**
 * State consistency test: Verify game state remains valid
 */
export async function runStateConsistencyTest(frameCount: number = 300): Promise<boolean> {
  console.log('Starting state consistency test...')

  const engine = new GameEngine()
  engine.startGame()

  for (let i = 0; i < frameCount; i++) {
    engine.update(16)
    
    const game = engine.getGameState()
    const room = engine.getCurrentRoom()

    // Verify health
    if (game.stats.health < 0 || game.stats.health > game.stats.maxHealth) {
      console.error(`❌ Invalid health: ${game.stats.health}`)
      return false
    }

    // Verify ghosts remaining count
    const aliveGhosts = room.ghosts.filter((g) => g.health > 0).length
    if (game.stats.ghostsRemaining !== aliveGhosts) {
      console.error(
        `❌ Ghost count mismatch: stats=${game.stats.ghostsRemaining}, actual=${aliveGhosts}`
      )
      return false
    }

    // Verify ghost health
    const invalidGhost = room.ghosts.find((ghost) => ghost.health < 0 || ghost.health > ghost.maxHealth)
    if (invalidGhost) {
      console.error(`❌ Invalid ghost health: ${invalidGhost.health}`)
      return false
    }

    // Verify player position
    const pos = engine.getPlayerPosition()
    if (pos.x < 0 || pos.x > GAME_CONFIG.canvasWidth || pos.y < 0 || pos.y > GAME_CONFIG.canvasHeight) {
      console.error(`❌ Player out of bounds: ${JSON.stringify(pos)}`)
      return false
    }
  }

  console.log(`✅ State Consistency: PASSED (${frameCount} frames verified)`)
  return true
}

/**
 * Setup global debug functions
 */
export function setupDebugGlobals(): void {
  if (typeof window === 'undefined') return

  const debugWindow = window as any
  debugWindow.__HAUNTED_HOME_DEBUG__ = false

  debugWindow.__HAUNTED_HOME_PERFTEST__ = async (frames: number = 300) => {
    return runPerformanceTest(frames)
  }

  debugWindow.__HAUNTED_HOME_GAMETEST__ = async () => {
    return runGameplayTest()
  }

  debugWindow.__HAUNTED_HOME_CONSISTENCY__ = async (frames: number = 300) => {
    return runStateConsistencyTest(frames)
  }

  debugWindow.__HAUNTED_HOME_GET_DEBUGGER__ = () => {
    return getDebugger()
  }

  console.log('🎮 Haunted Home Debug Tools Ready')
  console.log('Enable debugging: window.__HAUNTED_HOME_DEBUG__ = true')
  console.log('Performance test: window.__HAUNTED_HOME_PERFTEST__()')
  console.log('Gameplay test: window.__HAUNTED_HOME_GAMETEST__()')
  console.log('Consistency test: window.__HAUNTED_HOME_CONSISTENCY__()')
  console.log('Get debugger: window.__HAUNTED_HOME_GET_DEBUGGER__()')
}
