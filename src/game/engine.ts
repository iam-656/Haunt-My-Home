/**
 * Core Game Engine
 * Manages game state, logic, and update loops
 */

import { Game, GameState, Room, Ghost, Item, GameStats } from './types'
import { getRoomConfig } from '@/utils/constants'

export class GameEngine {
  private game: Game

  constructor() {
    this.game = this.initializeGame()
  }

  private initializeGame(): Game {
    return {
      state: 'PLAYING',
      stats: {
        health: 100,
        maxHealth: 100,
        ghostsRemaining: 4,
        currentRoom: 1,
        totalRooms: 4,
        totalGhostsKilled: 0,
        heldItem: null,
        timeSurvived: 0,
      },
      currentRoomIndex: 0,
      rooms: this.generateRooms(),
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

  private generateRooms(): Room[] {
    const rooms: Room[] = []
    for (let i = 1; i <= 4; i++) {
      const config = getRoomConfig(i)
      const room: Room = {
        id: i,
        items: [],
        ghosts: this.generateGhosts(config.spawnCount, config),
        width: 1920,
        height: 1080,
        spawnPointX: 1920 / 2,
        spawnPointY: 1080 / 2,
      }
      rooms.push(room)
    }
    return rooms
  }

  private generateGhosts(count: number, config: any): Ghost[] {
    const ghosts: Ghost[] = []
    for (let i = 0; i < count; i++) {
      ghosts.push({
        id: `ghost-${i}`,
        position: {
          x: Math.random() * 1920,
          y: Math.random() * 1080,
        },
        velocity: { x: 0, y: 0 },
        health: config.health,
        maxHealth: config.health,
        aiState: 'idle',
        speed: config.moveSpeed,
        detectionRange: config.detectionRange,
        damagePerAttack: config.damagePerAttack,
        attackCooldown: config.attackCooldown,
        timeSinceLastAttack: 0,
        targetX: Math.random() * 1920,
        targetY: Math.random() * 1080,
      })
    }
    return ghosts
  }

  public update(deltaTime: number): void {
    this.game.deltaTime = deltaTime
    this.game.time += deltaTime

    if (this.game.state !== 'PLAYING') return

    // Update ghosts
    const currentRoom = this.game.rooms[this.game.currentRoomIndex]
    currentRoom.ghosts.forEach((ghost) => {
      this.updateGhost(ghost)
    })

    // Check victory/loss conditions
    if (currentRoom.ghosts.every((g) => g.health <= 0)) {
      if (this.game.currentRoomIndex === this.game.rooms.length - 1) {
        this.game.state = 'WIN'
      } else {
        this.nextRoom()
      }
    }

    if (this.game.stats.health <= 0) {
      this.game.state = 'LOSE'
    }
  }

  private updateGhost(ghost: Ghost): void {
    // Simple AI placeholder
    // Will be expanded by Engine Agent
    ghost.timeSinceLastAttack += this.game.deltaTime
  }

  private nextRoom(): void {
    if (this.game.currentRoomIndex < this.game.rooms.length - 1) {
      this.game.currentRoomIndex++
      this.game.stats.currentRoom = this.game.currentRoomIndex + 1
      this.game.stats.health = 100 // Heal on room transition
      this.game.stats.heldItem = null
    }
  }

  public getGame(): Game {
    return this.game
  }
}
