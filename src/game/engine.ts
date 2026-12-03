/**
 * Core Game Engine - Decoupled from rendering and audio
 * Manages game state, logic, ghost AI, and collision detection
 */

import {
  Game,
  GameState,
  Room,
  Ghost,
  Item,
  GameStats,
  RoomConfig,
  Position,
  GhostAIState,
  CollisionResult,
  ItemType,
  InputState,
} from './types'
import {
  getRoomConfig,
  calculateGhostSpeed,
  COLLISION,
  WEAPONS,
  GAME_CONFIG,
  PHYSICS,
} from '@/utils/constants'

// Event system for decoupled communication
export interface GameEventListener {
  (event: GameEvent): void
}

export interface GameEvent {
  type: GameEventType
  data?: any
}

export type GameEventType =
  | 'GHOST_KILLED'
  | 'PLAYER_DAMAGED'
  | 'ROOM_CLEARED'
  | 'VICTORY'
  | 'GAME_OVER'
  | 'GHOST_DETECTED'
  | 'ITEM_PICKED_UP'

/**
 * GameState management class
 * Encapsulates all game state and provides methods for game logic
 */
export class GameEngine {
  private game: Game
  private eventListeners: Map<GameEventType, GameEventListener[]> = new Map()
  private playerPositionX: number = 960
  private playerPositionY: number = 540

  constructor(roomImages?: (ImageData | string)[]) {
    this.game = this.initializeGame(roomImages)
  }

  /**
   * Initialize game with optional room images or fallback sample rooms
   */
  private initializeGame(roomImages?: (ImageData | string)[]): Game {
    const rooms = this.generateRooms(roomImages)

    return {
      state: 'START',
      stats: {
        health: GAME_CONFIG.initialHealth,
        maxHealth: GAME_CONFIG.initialHealth,
        ghostsRemaining: getRoomConfig(1).spawnCount,
        currentRoom: 1,
        totalRooms: GAME_CONFIG.roomCount,
        totalGhostsKilled: 0,
        heldItem: null,
        timeSurvived: 0,
      },
      currentRoomIndex: 0,
      rooms,
      deltaTime: 0,
      time: 0,
      inputState: {
        moveUp: false,
        moveDown: false,
        moveLeft: false,
        moveRight: false,
        attack: false,
        grab: false,
        nextRoom: false,
        prevRoom: false,
      },
    }
  }

  /**
   * Generate rooms with ghosts spawned according to room configs
   */
  private generateRooms(roomImages?: (ImageData | string)[]): Room[] {
    const rooms: Room[] = []

    for (let i = 1; i <= GAME_CONFIG.roomCount; i++) {
      const config = getRoomConfig(i)
      const ghosts = this.spawnGhosts(config.spawnCount, i, config)

      const room: Room = {
        id: i,
        imageData: roomImages?.[i - 1],
        items: this.generateItems(i),
        ghosts,
        width: GAME_CONFIG.canvasWidth,
        height: GAME_CONFIG.canvasHeight,
        spawnPointX: GAME_CONFIG.canvasWidth / 2,
        spawnPointY: GAME_CONFIG.canvasHeight / 2,
      }

      rooms.push(room)
    }

    return rooms
  }

  /**
   * Spawn ghosts for a room ensuring no duplicates and correct count
   * Uses property-based testing compatible approach
   */
  private spawnGhosts(count: number, roomNumber: number, config: RoomConfig): Ghost[] {
    const ghosts: Ghost[] = []
    const usedIds = new Set<string>()
    const baseSpeed = calculateGhostSpeed(roomNumber)

    for (let i = 0; i < count; i++) {
      let position: Position

      // Ensure unique spawn positions (no overlaps)
      let attempts = 0
      do {
        position = {
          x: Math.random() * (GAME_CONFIG.canvasWidth - 200) + 100,
          y: Math.random() * (GAME_CONFIG.canvasHeight - 200) + 100,
        }
        attempts++
      } while (
        ghosts.some((g) => this.distanceBetween(g.position, position) < 100) &&
        attempts < 10
      )

      const ghostId = `ghost-${roomNumber}-${i}`

      ghosts.push({
        id: ghostId,
        position,
        velocity: { x: 0, y: 0 },
        health: config.health,
        maxHealth: config.health,
        aiState: 'idle',
        speed: baseSpeed,
        detectionRange: config.detectionRange,
        damagePerAttack: config.damagePerAttack,
        attackCooldown: config.attackCooldown,
        timeSinceLastAttack: config.attackCooldown, // Can attack immediately
        targetX: position.x,
        targetY: position.y,
      })

      usedIds.add(ghostId)
    }

    return ghosts
  }

  /**
   * Generate items for a room (weapons + optional props)
   */
  private generateItems(roomNumber: number): Item[] {
    const items: Item[] = []

    // Always spawn both weapon types per room
    items.push({
      id: `knife-${roomNumber}`,
      type: 'knife',
      position: {
        x: GAME_CONFIG.canvasWidth / 4,
        y: GAME_CONFIG.canvasHeight / 2 + (roomNumber % 2) * 100,
      },
      grabbed: false,
      rotation: Math.random() * Math.PI * 2,
    })

    items.push({
      id: `stick-${roomNumber}`,
      type: 'stick',
      position: {
        x: (GAME_CONFIG.canvasWidth * 3) / 4,
        y: GAME_CONFIG.canvasHeight / 2 - (roomNumber % 2) * 100,
      },
      grabbed: false,
      rotation: Math.random() * Math.PI * 2,
    })

    // Optional prop per room
    if (roomNumber <= 2) {
      items.push({
        id: `prop-${roomNumber}`,
        type: 'prop',
        position: {
          x: GAME_CONFIG.canvasWidth / 2,
          y: GAME_CONFIG.canvasHeight / 4,
        },
        grabbed: false,
        rotation: Math.random() * Math.PI * 2,
      })
    }

    return items
  }

  /**
   * Main game loop update
   */
  public update(deltaTime: number): void {
    this.game.deltaTime = deltaTime
    this.game.time += deltaTime
    this.game.stats.timeSurvived += deltaTime

    if (this.game.state !== 'PLAYING') {
      return
    }

    // Update player movement based on input
    this.updatePlayerMovement()

    const currentRoom = this.game.rooms[this.game.currentRoomIndex]

    // Update all ghosts
    currentRoom.ghosts.forEach((ghost) => {
      this.updateGhost(ghost, deltaTime)
    })

    // Update stats
    const aliveGhosts = currentRoom.ghosts.filter((g) => g.health > 0)
    this.game.stats.ghostsRemaining = aliveGhosts.length

    // Check for room cleared
    if (aliveGhosts.length === 0) {
      this.emitEvent('ROOM_CLEARED', { room: this.game.stats.currentRoom })

      if (this.game.currentRoomIndex === GAME_CONFIG.roomCount - 1) {
        this.game.state = 'WIN'
        this.emitEvent('VICTORY', { timeSurvived: this.game.stats.timeSurvived })
      } else {
        this.nextRoom()
      }
    }

    // Check game over
    if (this.game.stats.health <= 0) {
      this.game.state = 'LOSE'
      this.emitEvent('GAME_OVER', {
        room: this.game.stats.currentRoom,
        ghostsRemaining: this.game.stats.ghostsRemaining,
        timeSurvived: this.game.stats.timeSurvived,
      })
    }
  }

  /**
   * Update ghost AI state and position
   */
  private updateGhost(ghost: Ghost, deltaTime: number): void {
    if (ghost.health <= 0) {
      return
    }

    const distanceToPlayer = this.distanceBetween(ghost.position, {
      x: this.playerPositionX,
      y: this.playerPositionY,
    })

    // State machine for ghost AI
    if (distanceToPlayer < ghost.detectionRange && distanceToPlayer > COLLISION.ghostDetection.attackRange) {
      // Enter chase state
      if (ghost.aiState !== 'chasing') {
        ghost.aiState = 'chasing'
        this.emitEvent('GHOST_DETECTED', { ghostId: ghost.id })
      }
    } else if (distanceToPlayer <= COLLISION.ghostDetection.attackRange) {
      // Enter attack state
      ghost.aiState = 'attacking'
    } else if (distanceToPlayer > COLLISION.ghostDetection.chaseDistance) {
      // Return to idle if player is too far
      ghost.aiState = 'idle'
    }

    // Execute AI behavior based on state
    switch (ghost.aiState) {
      case 'idle':
        this.updateGhostIdle(ghost, deltaTime)
        break
      case 'chasing':
        this.updateGhostChasing(ghost, deltaTime)
        break
      case 'attacking':
        this.updateGhostAttacking(ghost, deltaTime)
        break
    }

    // Apply velocity to position
    ghost.position.x += ghost.velocity.x * deltaTime
    ghost.position.y += ghost.velocity.y * deltaTime

    // Clamp to room bounds
    ghost.position.x = Math.max(0, Math.min(GAME_CONFIG.canvasWidth, ghost.position.x))
    ghost.position.y = Math.max(0, Math.min(GAME_CONFIG.canvasHeight, ghost.position.y))
  }

  /**
   * Ghost idle behavior: wander slowly
   */
  private updateGhostIdle(ghost: Ghost, deltaTime: number): void {
    const distanceToTarget = this.distanceBetween(ghost.position, {
      x: ghost.targetX,
      y: ghost.targetY,
    })

    if (distanceToTarget < 50) {
      // Pick new wander target
      ghost.targetX = Math.random() * GAME_CONFIG.canvasWidth
      ghost.targetY = Math.random() * GAME_CONFIG.canvasHeight
    }

    // Move slowly toward target
    const angle = Math.atan2(ghost.targetY - ghost.position.y, ghost.targetX - ghost.position.x)
    const wanderSpeed = ghost.speed * 0.3 // Slow wander speed
    ghost.velocity.x = Math.cos(angle) * wanderSpeed
    ghost.velocity.y = Math.sin(angle) * wanderSpeed
  }

  /**
   * Ghost chasing behavior: move toward player
   */
  private updateGhostChasing(ghost: Ghost, deltaTime: number): void {
    const angle = Math.atan2(this.playerPositionY - ghost.position.y, this.playerPositionX - ghost.position.x)
    ghost.velocity.x = Math.cos(angle) * ghost.speed
    ghost.velocity.y = Math.sin(angle) * ghost.speed
  }

  /**
   * Ghost attacking behavior: deal damage periodically
   */
  private updateGhostAttacking(ghost: Ghost, deltaTime: number): void {
    ghost.timeSinceLastAttack += deltaTime

    // Deal damage if attack cooldown has passed
    if (ghost.timeSinceLastAttack >= ghost.attackCooldown) {
      this.takeDamage(ghost.damagePerAttack)
      ghost.timeSinceLastAttack = 0
      this.emitEvent('PLAYER_DAMAGED', {
        damage: ghost.damagePerAttack,
        health: this.game.stats.health,
      })
    }

    // Continue moving toward player even while attacking
    const angle = Math.atan2(this.playerPositionY - ghost.position.y, this.playerPositionX - ghost.position.x)
    ghost.velocity.x = Math.cos(angle) * ghost.speed * 0.5 // Slower while attacking
    ghost.velocity.y = Math.sin(angle) * ghost.speed * 0.5
  }

  /**
   * Calculate distance between two positions
   */
  private distanceBetween(pos1: Position, pos2: Position): number {
    const dx = pos2.x - pos1.x
    const dy = pos2.y - pos1.y
    return Math.sqrt(dx * dx + dy * dy)
  }

  /**
   * Process player attack
   * Returns collision result with ghosts hit and damage dealt
   */
  public attack(weaponType: ItemType = 'knife'): CollisionResult {
    const weapon = weaponType === 'knife' ? WEAPONS.knife : WEAPONS.stick
    const range = weapon.range
    const damage = weapon.damage

    const currentRoom = this.game.rooms[this.game.currentRoomIndex]
    const ghostsHit: Ghost[] = []

    // Check collision with all ghosts in range
    for (const ghost of currentRoom.ghosts) {
      if (ghost.health <= 0) continue

      const distance = this.distanceBetween(
        { x: this.playerPositionX, y: this.playerPositionY },
        ghost.position
      )

      if (distance <= range) {
        ghost.health -= damage
        ghostsHit.push(ghost)

        // Check if ghost was killed
        if (ghost.health <= 0) {
          this.game.stats.totalGhostsKilled++
          this.emitEvent('GHOST_KILLED', {
            ghostId: ghost.id,
            weapon: weaponType,
            totalKills: this.game.stats.totalGhostsKilled,
          })
        }
      }
    }

    return {
      hit: ghostsHit.length > 0,
      ghostsHit,
      damage,
    }
  }

  /**
   * Reduce player health and trigger game over if needed
   */
  public takeDamage(amount: number): void {
    // Damage only lowers health. A negative amount must not heal past max health.
    if (amount <= 0) return
    this.game.stats.health = Math.max(0, this.game.stats.health - amount)
  }

  /**
   * Reset game state for retry
   */
  public reset(): void {
    this.game = this.initializeGame()
    this.playerPositionX = GAME_CONFIG.canvasWidth / 2
    this.playerPositionY = GAME_CONFIG.canvasHeight / 2
  }

  /**
   * Reset current room for retry
   */
  public resetRoom(): void {
    const config = getRoomConfig(this.game.currentRoomIndex + 1)
    this.game.rooms[this.game.currentRoomIndex] = {
      ...this.game.rooms[this.game.currentRoomIndex],
      ghosts: this.spawnGhosts(config.spawnCount, this.game.currentRoomIndex + 1, config),
    }
    this.game.stats.health = GAME_CONFIG.initialHealth
    this.game.state = 'PLAYING'
  }

  /**
   * Advance to next room
   */
  private nextRoom(): void {
    if (this.game.currentRoomIndex < GAME_CONFIG.roomCount - 1) {
      this.game.currentRoomIndex++
      this.game.stats.currentRoom = this.game.currentRoomIndex + 1
      this.game.stats.health = GAME_CONFIG.initialHealth // Heal on room transition
      this.game.stats.heldItem = null
      this.game.state = 'PLAYING'
    }
  }

  /**
   * Start the game
   */
  public startGame(): void {
    this.game.state = 'PLAYING'
  }

  /**
   * Pause the game
   */
  public setPaused(paused: boolean): void {
    // Could implement pause state if needed
  }

  /**
   * Get current game state (read-only snapshot)
   */
  public getGame(): Readonly<Game> {
    return { ...this.game }
  }

  /**
   * Get current room
   */
  public getCurrentRoom(): Room {
    return this.game.rooms[this.game.currentRoomIndex]
  }

  /**
   * Set player position (for internal use)
   */
  public setPlayerPosition(x: number, y: number): void {
    this.playerPositionX = x
    this.playerPositionY = y
  }

  /**
   * Get player position
   */
  public getPlayerPosition(): Position {
    return {
      x: this.playerPositionX,
      y: this.playerPositionY,
    }
  }

  /**
   * Register event listener
   */
  public addEventListener(eventType: GameEventType, listener: GameEventListener): void {
    if (!this.eventListeners.has(eventType)) {
      this.eventListeners.set(eventType, [])
    }
    this.eventListeners.get(eventType)!.push(listener)
  }

  /**
   * Remove event listener
   */
  public removeEventListener(eventType: GameEventType, listener: GameEventListener): void {
    const listeners = this.eventListeners.get(eventType)
    if (listeners) {
      const index = listeners.indexOf(listener)
      if (index > -1) {
        listeners.splice(index, 1)
      }
    }
  }

  /**
   * Emit event to all listeners
   */
  private emitEvent(eventType: GameEventType, data?: any): void {
    const listeners = this.eventListeners.get(eventType)
    if (listeners) {
      listeners.forEach((listener) => {
        listener({ type: eventType, data })
      })
    }
  }

  /**
   * Grab an item
   */
  public grabItem(itemId: string): void {
    const currentRoom = this.game.rooms[this.game.currentRoomIndex]
    const item = currentRoom.items.find((i) => i.id === itemId)

    if (item && !item.grabbed) {
      // Drop current item if holding one
      if (this.game.stats.heldItem) {
        this.game.stats.heldItem.grabbed = false
      }

      item.grabbed = true
      this.game.stats.heldItem = item
      this.emitEvent('ITEM_PICKED_UP', { itemId, itemType: item.type })
    }
  }

  /**
   * Grab the nearest item to player
   */
  public grabNearestItem(): Item | null {
    const currentRoom = this.game.rooms[this.game.currentRoomIndex]
    let nearestItem: Item | null = null
    let nearestDistance = COLLISION.itemGrabRange

    for (const item of currentRoom.items) {
      if (item.grabbed) continue

      const distance = this.distanceBetween(
        { x: this.playerPositionX, y: this.playerPositionY },
        item.position
      )

      if (distance < nearestDistance) {
        nearestItem = item
        nearestDistance = distance
      }
    }

    if (nearestItem) {
      this.grabItem(nearestItem.id)
    }

    return this.game.stats.heldItem
  }

  /**
   * Attack with held item (wrapper for GameContainer)
   */
  public attackWithHeldItem(heldItem: Item | null): CollisionResult {
    if (!heldItem) {
      return { hit: false, ghostsHit: [], damage: 0 }
    }

    const weaponType = heldItem.type === 'prop' ? 'knife' : (heldItem.type as ItemType)
    return this.attack(weaponType)
  }

  /**
   * Change to a different room
   */
  public changeRoom(roomNumber: number): void {
    if (roomNumber < 1 || roomNumber > GAME_CONFIG.roomCount) {
      return
    }

    const roomIndex = roomNumber - 1
    this.game.currentRoomIndex = roomIndex
    this.game.stats.currentRoom = roomNumber
    this.game.stats.health = GAME_CONFIG.initialHealth // Reset health when changing rooms

    // Respawn ghosts for the new room
    const config = getRoomConfig(roomNumber)
    this.game.rooms[roomIndex] = {
      ...this.game.rooms[roomIndex],
      ghosts: this.spawnGhosts(config.spawnCount, roomNumber, config),
    }

    this.game.state = 'PLAYING'
  }

  /**
   * Set input state for player movement
   */
  public setInputState(action: keyof InputState, value: boolean): void {
    this.game.inputState[action] = value
  }

  /**
   * Get current game state (read-only snapshot) - GameContainer compatible name
   */
  public getGameState(): Game {
    return { ...this.game }
  }

  /**
   * Process player movement input (called by setInputState)
   * Updates player position based on input state
   */
  public updatePlayerMovement(): void {
    const moveSpeed = 2 // px per frame
    let moveX = 0
    let moveY = 0

    if (this.game.inputState.moveUp) moveY -= moveSpeed
    if (this.game.inputState.moveDown) moveY += moveSpeed
    if (this.game.inputState.moveLeft) moveX -= moveSpeed
    if (this.game.inputState.moveRight) moveX += moveSpeed

    // Apply movement
    this.playerPositionX += moveX
    this.playerPositionY += moveY

    // Clamp to room bounds
    this.playerPositionX = Math.max(50, Math.min(GAME_CONFIG.canvasWidth - 50, this.playerPositionX))
    this.playerPositionY = Math.max(50, Math.min(GAME_CONFIG.canvasHeight - 50, this.playerPositionY))
  }
}
