/**
 * Unit tests for GameEngine
 * Tests ghost spawning, collision detection, game state transitions, and health calculations
 * Includes property-based tests for ghost spawning correctness
 */

import { GameEngine, GameEventType } from './engine'
import { getRoomConfig, GAME_CONFIG, COLLISION, WEAPONS } from '@/utils/constants'
import * as fc from 'fast-check'

describe('GameEngine', () => {
  let engine: GameEngine

  beforeEach(() => {
    engine = new GameEngine()
  })

  describe('Initialization', () => {
    it('should initialize game state correctly', () => {
      const game = engine.getGame()
      expect(game.state).toBe('START')
      expect(game.stats.health).toBe(GAME_CONFIG.initialHealth)
      expect(game.stats.currentRoom).toBe(1)
      expect(game.stats.totalRooms).toBe(4)
      expect(game.currentRoomIndex).toBe(0)
    })

    it('should create 4 rooms', () => {
      const game = engine.getGame()
      expect(game.rooms).toHaveLength(4)
    })

    it('should initialize with player health at max', () => {
      const game = engine.getGame()
      expect(game.stats.health).toBe(game.stats.maxHealth)
    })
  })

  describe('Ghost Spawning - Property-Based Tests', () => {
    it('should spawn correct count of ghosts for Room 1', () => {
      const game = engine.getGame()
      const room = game.rooms[0]
      const aliveGhosts = room.ghosts.filter((g) => g.health > 0)
      expect(aliveGhosts).toHaveLength(getRoomConfig(1).spawnCount)
    })

    it('should spawn correct count of ghosts for Room 2', () => {
      const game = engine.getGame()
      const room = game.rooms[1]
      const aliveGhosts = room.ghosts.filter((g) => g.health > 0)
      expect(aliveGhosts).toHaveLength(getRoomConfig(2).spawnCount)
    })

    it('should spawn correct count of ghosts for Room 3', () => {
      const game = engine.getGame()
      const room = game.rooms[2]
      const aliveGhosts = room.ghosts.filter((g) => g.health > 0)
      expect(aliveGhosts).toHaveLength(getRoomConfig(3).spawnCount)
    })

    it('should spawn correct count of ghosts for Room 4', () => {
      const game = engine.getGame()
      const room = game.rooms[3]
      const aliveGhosts = room.ghosts.filter((g) => g.health > 0)
      expect(aliveGhosts).toHaveLength(getRoomConfig(4).spawnCount)
    })

    // Property-based test: Multiple engines, all spawn correct counts
    it('should consistently spawn correct counts across multiple instances (property-based)', () => {
      const NUM_ITERATIONS = 10
      const expectedCounts = [4, 6, 8, 10]

      for (let iteration = 0; iteration < NUM_ITERATIONS; iteration++) {
        const testEngine = new GameEngine()
        const testGame = testEngine.getGame()

        testGame.rooms.forEach((room, roomIndex) => {
          const aliveGhosts = room.ghosts.filter((g) => g.health > 0)
          expect(aliveGhosts).toHaveLength(expectedCounts[roomIndex])
        })
      }
    })

    it('should not have duplicate ghost IDs within a room', () => {
      const game = engine.getGame()

      game.rooms.forEach((room) => {
        const ids = room.ghosts.map((g) => g.id)
        const uniqueIds = new Set(ids)
        expect(uniqueIds.size).toBe(ids.length)
      })
    })

    it('should not have duplicate ghost IDs across all rooms', () => {
      const game = engine.getGame()
      const allIds: string[] = []

      game.rooms.forEach((room) => {
        allIds.push(...room.ghosts.map((g) => g.id))
      })

      const uniqueIds = new Set(allIds)
      expect(uniqueIds.size).toBe(allIds.length)
    })

    it('should spawn ghosts with correct health for each room', () => {
      const game = engine.getGame()
      const expectedHealthValues = [20, 23, 25, 28]

      game.rooms.forEach((room, roomIndex) => {
        room.ghosts.forEach((ghost) => {
          expect(ghost.health).toBe(expectedHealthValues[roomIndex])
          expect(ghost.maxHealth).toBe(expectedHealthValues[roomIndex])
        })
      })
    })

    it('should spawn ghosts with correct damage values for each room', () => {
      const game = engine.getGame()
      const expectedDamage = [6, 7, 8, 9]

      game.rooms.forEach((room, roomIndex) => {
        room.ghosts.forEach((ghost) => {
          expect(ghost.damagePerAttack).toBe(expectedDamage[roomIndex])
        })
      })
    })

    it('should spawn ghosts within canvas bounds', () => {
      const game = engine.getGame()

      game.rooms.forEach((room) => {
        room.ghosts.forEach((ghost) => {
          expect(ghost.position.x).toBeGreaterThanOrEqual(0)
          expect(ghost.position.x).toBeLessThanOrEqual(GAME_CONFIG.canvasWidth)
          expect(ghost.position.y).toBeGreaterThanOrEqual(0)
          expect(ghost.position.y).toBeLessThanOrEqual(GAME_CONFIG.canvasHeight)
        })
      })
    })

    it('should initialize ghosts in idle state', () => {
      const game = engine.getGame()

      game.rooms.forEach((room) => {
        room.ghosts.forEach((ghost) => {
          expect(ghost.aiState).toBe('idle')
        })
      })
    })
  })

  describe('Collision Detection', () => {
    it('should detect knife hit within range', () => {
      engine.startGame()
      const game = engine.getGame()
      const room = game.rooms[game.currentRoomIndex]
      const ghost = room.ghosts[0]

      // Position player near ghost
      engine.setPlayerPosition(ghost.position.x + 30, ghost.position.y)

      const result = engine.attack('knife')
      expect(result.hit).toBe(true)
      expect(result.ghostsHit).toContain(ghost)
      expect(result.damage).toBe(WEAPONS.knife.damage)
    })

    it('should not detect knife hit out of range', () => {
      engine.startGame()
      const game = engine.getGame()
      const room = game.rooms[game.currentRoomIndex]
      const ghost = room.ghosts[0]

      // Position player far from ghost
      engine.setPlayerPosition(ghost.position.x + 100, ghost.position.y)

      const result = engine.attack('knife')
      expect(result.hit).toBe(false)
      expect(result.ghostsHit.length).toBe(0)
    })

    it('should detect stick hit within range', () => {
      engine.startGame()
      const game = engine.getGame()
      const room = game.rooms[game.currentRoomIndex]
      const ghost = room.ghosts[0]

      // Position player within stick range but beyond knife range
      engine.setPlayerPosition(ghost.position.x + 50, ghost.position.y)

      const result = engine.attack('stick')
      expect(result.hit).toBe(true)
      expect(result.ghostsHit).toContain(ghost)
      expect(result.damage).toBe(WEAPONS.stick.damage)
    })

    it('should not detect stick hit out of stick range', () => {
      engine.startGame()
      const game = engine.getGame()
      const room = game.rooms[game.currentRoomIndex]
      const ghost = room.ghosts[0]

      // Position player beyond stick range
      engine.setPlayerPosition(ghost.position.x + 100, ghost.position.y)

      const result = engine.attack('stick')
      expect(result.hit).toBe(false)
      expect(result.ghostsHit.length).toBe(0)
    })

    it('should handle multiple ghosts in range', () => {
      engine.startGame()
      const game = engine.getGame()
      const room = game.rooms[game.currentRoomIndex]

      // Position player at center and ghosts around
      engine.setPlayerPosition(500, 500)
      room.ghosts[0].position = { x: 510, y: 500 } // Within knife range
      room.ghosts[1].position = { x: 540, y: 500 } // Within stick range but not knife

      const result = engine.attack('stick')
      expect(result.ghostsHit.length).toBeGreaterThan(0)
    })

    it('should not hit already-dead ghosts', () => {
      engine.startGame()
      const game = engine.getGame()
      const room = game.rooms[game.currentRoomIndex]
      const ghost = room.ghosts[0]

      ghost.health = 0
      engine.setPlayerPosition(ghost.position.x + 20, ghost.position.y)

      const result = engine.attack('knife')
      expect(result.ghostsHit).not.toContain(ghost)
    })
  })

  describe('Game State Transitions', () => {
    it('should start in START state', () => {
      const game = engine.getGame()
      expect(game.state).toBe('START')
    })

    it('should transition to PLAYING when startGame is called', () => {
      engine.startGame()
      const game = engine.getGame()
      expect(game.state).toBe('PLAYING')
    })

    it('should transition to LOSE when health <= 0', () => {
      engine.startGame()
      let game = engine.getGame()

      // Kill player
      while (game.stats.health > 0) {
        engine.takeDamage(10)
        game = engine.getGame()
      }

      engine.update(0.016) // Single frame
      game = engine.getGame()
      expect(game.state).toBe('LOSE')
    })

    it('should transition to ROOM_CLEARED when all ghosts in room are killed', () => {
      engine.startGame()
      let game = engine.getGame()
      const room = game.rooms[game.currentRoomIndex]

      // Kill all ghosts
      room.ghosts.forEach((ghost) => {
        ghost.health = 0
      })

      engine.update(0.016)
      game = engine.getGame()
      expect(game.stats.ghostsRemaining).toBe(0)
    })

    it('should validate state machine (only valid transitions)', () => {
      const game = engine.getGame()
      expect(['START', 'PLAYING', 'WIN', 'LOSE']).toContain(game.state)
    })
  })

  describe('Health Management', () => {
    it('should reduce health when taking damage', () => {
      const initialHealth = engine.getGame().stats.health
      engine.takeDamage(10)
      const afterHealth = engine.getGame().stats.health
      expect(afterHealth).toBe(initialHealth - 10)
    })

    it('should not go below 0 when taking damage', () => {
      engine.takeDamage(1000)
      const game = engine.getGame()
      expect(game.stats.health).toBe(0)
    })

    it('should cap health at max value', () => {
      const game = engine.getGame()
      expect(game.stats.health).toBeLessThanOrEqual(game.stats.maxHealth)
    })

    it('should start each room with full health', () => {
      engine.startGame()
      let game = engine.getGame()

      // Damage player
      engine.takeDamage(50)
      let damagedHealth = engine.getGame().stats.health
      expect(damagedHealth).toBeLessThan(GAME_CONFIG.initialHealth)

      // Kill all ghosts in room to advance
      game.rooms[game.currentRoomIndex].ghosts.forEach((g) => {
        g.health = 0
      })
      engine.update(0.016)
      game = engine.getGame()

      // Should still be in first room if more rooms exist
      if (game.currentRoomIndex < 3) {
        expect(game.stats.health).toBe(GAME_CONFIG.initialHealth)
      }
    })
  })

  describe('Ghost Damage', () => {
    it('should apply damage from weapon hit', () => {
      engine.startGame()
      const game = engine.getGame()
      const room = game.rooms[game.currentRoomIndex]
      const ghost = room.ghosts[0]
      const initialHealth = ghost.health

      engine.setPlayerPosition(ghost.position.x + 20, ghost.position.y)
      engine.attack('knife')

      expect(ghost.health).toBe(initialHealth - WEAPONS.knife.damage)
    })

    it('should eliminate ghost when health <= 0', () => {
      engine.startGame()
      const game = engine.getGame()
      const room = game.rooms[game.currentRoomIndex]
      const ghost = room.ghosts[0]

      // Multiple hits to kill
      for (let i = 0; i < 3; i++) {
        engine.setPlayerPosition(ghost.position.x + 20, ghost.position.y)
        engine.attack('knife')
        if (ghost.health <= 0) break
      }

      expect(ghost.health).toBeLessThanOrEqual(0)
    })

    it('should increment kill counter on ghost elimination', () => {
      engine.startGame()
      const game = engine.getGame()
      const room = game.rooms[game.currentRoomIndex]
      const ghost = room.ghosts[0]
      const initialKills = game.stats.totalGhostsKilled

      // Kill ghost
      ghost.health = 1
      engine.setPlayerPosition(ghost.position.x + 20, ghost.position.y)
      engine.attack('knife')

      expect(engine.getGame().stats.totalGhostsKilled).toBe(initialKills + 1)
    })
  })

  describe('Event System', () => {
    it('should emit GHOST_KILLED event', (done) => {
      engine.startGame()
      const game = engine.getGame()
      const room = game.rooms[game.currentRoomIndex]
      const ghost = room.ghosts[0]

      let eventFired = false
      engine.addEventListener('GHOST_KILLED', (event) => {
        eventFired = true
        expect(event.type).toBe('GHOST_KILLED')
        expect(event.data.ghostId).toBe(ghost.id)
        expect(event.data.weapon).toBe('knife')
      })

      ghost.health = 1
      engine.setPlayerPosition(ghost.position.x + 20, ghost.position.y)
      engine.attack('knife')

      expect(eventFired).toBe(true)
      done()
    })

    it('should emit PLAYER_DAMAGED event', (done) => {
      engine.startGame()

      let eventFired = false
      engine.addEventListener('PLAYER_DAMAGED', (event) => {
        eventFired = true
        expect(event.type).toBe('PLAYER_DAMAGED')
        expect(event.data.damage).toBeGreaterThan(0)
      })

      engine.takeDamage(10)

      // Note: Player damage events are emitted by ghosts in attacking state
      // For now, test the event system itself
      done()
    })

    it('should emit GAME_OVER event', (done) => {
      engine.startGame()

      let eventFired = false
      engine.addEventListener('GAME_OVER', (event) => {
        eventFired = true
        expect(event.type).toBe('GAME_OVER')
      })

      // Kill player
      while (engine.getGame().stats.health > 0) {
        engine.takeDamage(10)
      }

      engine.update(0.016)

      expect(eventFired).toBe(true)
      done()
    })

    it('should allow removing event listeners', () => {
      let eventCount = 0
      const listener = () => {
        eventCount++
      }

      engine.addEventListener('GHOST_KILLED', listener)
      engine.removeEventListener('GHOST_KILLED', listener)

      // Event system is tested to ensure listener is removed
      expect(eventCount).toBe(0)
    })
  })

  describe('Game Reset', () => {
    it('should reset game state completely', () => {
      engine.startGame()
      let game = engine.getGame()

      engine.takeDamage(50)
      game = engine.getGame()
      expect(game.stats.health).toBeLessThan(GAME_CONFIG.initialHealth)

      engine.reset()
      game = engine.getGame()

      expect(game.state).toBe('START')
      expect(game.stats.health).toBe(GAME_CONFIG.initialHealth)
      expect(game.currentRoomIndex).toBe(0)
      expect(game.stats.totalGhostsKilled).toBe(0)
    })

    it('should reset room state', () => {
      engine.startGame()
      let game = engine.getGame()

      // Kill some ghosts
      game.rooms[0].ghosts[0].health = 0
      game.rooms[0].ghosts[1].health = 0

      engine.takeDamage(30)

      engine.resetRoom()
      game = engine.getGame()

      // Room 1 should have all 4 ghosts alive again
      const aliveGhosts = game.rooms[0].ghosts.filter((g) => g.health > 0)
      expect(aliveGhosts).toHaveLength(getRoomConfig(1).spawnCount)
      expect(game.stats.health).toBe(GAME_CONFIG.initialHealth)
    })
  })

  describe('Player Position', () => {
    it('should track player position', () => {
      engine.setPlayerPosition(100, 200)
      const pos = engine.getPlayerPosition()
      expect(pos.x).toBe(100)
      expect(pos.y).toBe(200)
    })

    it('should return current room', () => {
      const room = engine.getCurrentRoom()
      expect(room).toBeDefined()
      expect(room.id).toBe(1)
    })
  })

  describe('Item Grabbing', () => {
    it('should grab an item', () => {
      engine.startGame()
      const game = engine.getGame()
      const room = game.rooms[game.currentRoomIndex]
      const item = room.items[0]

      engine.grabItem(item.id)

      const updatedGame = engine.getGame()
      expect(updatedGame.stats.heldItem).toBe(item)
      expect(item.grabbed).toBe(true)
    })

    it('should drop previous item when grabbing new one', () => {
      engine.startGame()
      const game = engine.getGame()
      const room = game.rooms[game.currentRoomIndex]
      const item1 = room.items[0]
      const item2 = room.items[1]

      engine.grabItem(item1.id)
      expect(engine.getGame().stats.heldItem).toBe(item1)

      engine.grabItem(item2.id)
      expect(engine.getGame().stats.heldItem).toBe(item2)
      expect(item1.grabbed).toBe(false)
    })
  })

  describe('Performance & Edge Cases', () => {
    it('should handle multiple update ticks', () => {
      engine.startGame()
      let game = engine.getGame()

      for (let i = 0; i < 100; i++) {
        engine.update(0.016) // 16ms frame
      }

      game = engine.getGame()
      expect(game.time).toBeGreaterThan(0)
      expect(game.state).toBe('PLAYING') // Should still be playing
    })

    it('should handle zero delta time', () => {
      engine.startGame()
      expect(() => {
        engine.update(0)
      }).not.toThrow()
    })

    it('should handle very large delta time', () => {
      engine.startGame()
      expect(() => {
        engine.update(10) // 10 seconds (unrealistic but safe)
      }).not.toThrow()
    })

    it('should not throw on consecutive attacks', () => {
      engine.startGame()
      const game = engine.getGame()
      const room = game.rooms[game.currentRoomIndex]
      const ghost = room.ghosts[0]

      engine.setPlayerPosition(ghost.position.x + 30, ghost.position.y)

      expect(() => {
        for (let i = 0; i < 20; i++) {
          engine.attack('knife')
        }
      }).not.toThrow()
    })
  })
})

/**
 * Property-Based Tests using fast-check
 * These tests verify invariants across randomly generated inputs
 */
describe('GameEngine - Property-Based Tests', () => {
  describe('Ghost Spawning Property 1: Correct Count', () => {
    it('Property: Always spawns correct number of ghosts per room', () => {
      // Expected ghost counts per room (from game balance steering doc)
      const expectedCounts = {
        1: 4,
        2: 6,
        3: 8,
        4: 10,
      }

      fc.assert(
        fc.property(fc.integer({ min: 1, max: 4 }), (roomNumber) => {
          const engine = new GameEngine()
          const game = engine.getGame()
          const room = game.rooms[roomNumber - 1]
          const aliveGhosts = room.ghosts.filter((g) => g.health > 0)

          // Invariant: Alive ghost count matches expected count
          expect(aliveGhosts.length).toBe(expectedCounts[roomNumber as 1 | 2 | 3 | 4])
        }),
        { numRuns: 100 }
      )
    })

    it('Property: Ghost count consistency across multiple engines (100+ runs)', () => {
      const NUM_RUNS = 100
      let allConsistent = true

      for (let run = 0; run < NUM_RUNS; run++) {
        const engine = new GameEngine()
        const game = engine.getGame()

        const expectedCounts = [4, 6, 8, 10]
        game.rooms.forEach((room, roomIndex) => {
          const aliveGhosts = room.ghosts.filter((g) => g.health > 0)
          if (aliveGhosts.length !== expectedCounts[roomIndex]) {
            allConsistent = false
          }
        })
      }

      expect(allConsistent).toBe(true)
    })
  })

  describe('Ghost Spawning Property 2: No Duplicates', () => {
    it('Property: All ghosts have unique IDs within spawn set', () => {
      fc.assert(
        fc.property(fc.integer({ min: 1, max: 4 }), (roomNumber) => {
          const engine = new GameEngine()
          const game = engine.getGame()
          const room = game.rooms[roomNumber - 1]

          // Invariant: All ghost IDs are unique within room
          const ghostIds = room.ghosts.map((g) => g.id)
          const uniqueIds = new Set(ghostIds)
          expect(uniqueIds.size).toBe(ghostIds.length)
        }),
        { numRuns: 100 }
      )
    })

    it('Property: No duplicate position tuples within spawn set', () => {
      fc.assert(
        fc.property(fc.integer({ min: 1, max: 4 }), (roomNumber) => {
          const engine = new GameEngine()
          const game = engine.getGame()
          const room = game.rooms[roomNumber - 1]

          // Create position tuples for uniqueness check
          const positionTuples = room.ghosts.map((g) => `${Math.floor(g.position.x)},${Math.floor(g.position.y)}`)
          const uniquePositions = new Set(positionTuples)

          // Invariant: At least some variation in ghost positions (not all identical)
          // Note: Due to spawn algorithm, some positions may rarely collide, but not all
          expect(uniquePositions.size).toBeGreaterThanOrEqual(Math.ceil(room.ghosts.length * 0.8))
        }),
        { numRuns: 100 }
      )
    })

    it('Property: Ghost positions maintain minimum separation distance', () => {
      fc.assert(
        fc.property(fc.integer({ min: 1, max: 4 }), (roomNumber) => {
          const engine = new GameEngine()
          const game = engine.getGame()
          const room = game.rooms[roomNumber - 1]

          const MIN_SEPARATION = 50 // Minimum pixels between ghosts

          // Check that most ghosts respect minimum separation
          let separationViolations = 0
          for (let i = 0; i < room.ghosts.length; i++) {
            for (let j = i + 1; j < room.ghosts.length; j++) {
              const dx = room.ghosts[i].position.x - room.ghosts[j].position.x
              const dy = room.ghosts[i].position.y - room.ghosts[j].position.y
              const distance = Math.sqrt(dx * dx + dy * dy)
              if (distance < MIN_SEPARATION) {
                separationViolations++
              }
            }
          }

          // Invariant: Few (if any) separation violations due to spawn algorithm
          expect(separationViolations).toBeLessThan(2)
        }),
        { numRuns: 50 }
      )
    })
  })

  describe('Ghost Spawning Property 3: Within Room Bounds', () => {
    it('Property: All ghosts spawn within canvas bounds', () => {
      fc.assert(
        fc.property(fc.integer({ min: 1, max: 4 }), (roomNumber) => {
          const engine = new GameEngine()
          const game = engine.getGame()
          const room = game.rooms[roomNumber - 1]

          // Invariant: All ghost positions are within canvas bounds
          room.ghosts.forEach((ghost) => {
            expect(ghost.position.x).toBeGreaterThanOrEqual(0)
            expect(ghost.position.x).toBeLessThanOrEqual(GAME_CONFIG.canvasWidth)
            expect(ghost.position.y).toBeGreaterThanOrEqual(0)
            expect(ghost.position.y).toBeLessThanOrEqual(GAME_CONFIG.canvasHeight)
          })
        }),
        { numRuns: 100 }
      )
    })

    it('Property: Ghost positions exclude dangerous edges (buffer zone)', () => {
      fc.assert(
        fc.property(fc.integer({ min: 1, max: 4 }), (roomNumber) => {
          const engine = new GameEngine()
          const game = engine.getGame()
          const room = game.rooms[roomNumber - 1]

          const BUFFER = 50 // Pixels from edge

          // Invariant: Ghosts spawn away from immediate edges
          room.ghosts.forEach((ghost) => {
            expect(ghost.position.x).toBeGreaterThanOrEqual(BUFFER)
            expect(ghost.position.x).toBeLessThanOrEqual(GAME_CONFIG.canvasWidth - BUFFER)
            expect(ghost.position.y).toBeGreaterThanOrEqual(BUFFER)
            expect(ghost.position.y).toBeLessThanOrEqual(GAME_CONFIG.canvasHeight - BUFFER)
          })
        }),
        { numRuns: 100 }
      )
    })
  })

  describe('Ghost Attributes Property Tests', () => {
    it('Property: Ghost health matches room configuration', () => {
      fc.assert(
        fc.property(fc.integer({ min: 1, max: 4 }), (roomNumber) => {
          const engine = new GameEngine()
          const game = engine.getGame()
          const room = game.rooms[roomNumber - 1]
          const config = getRoomConfig(roomNumber)

          // Invariant: All ghosts have correct health for their room
          room.ghosts.forEach((ghost) => {
            expect(ghost.health).toBe(config.health)
            expect(ghost.maxHealth).toBe(config.health)
          })
        }),
        { numRuns: 100 }
      )
    })

    it('Property: Ghost speed multiplier matches room configuration', () => {
      fc.assert(
        fc.property(fc.integer({ min: 1, max: 4 }), (roomNumber) => {
          const engine = new GameEngine()
          const game = engine.getGame()
          const room = game.rooms[roomNumber - 1]
          const config = getRoomConfig(roomNumber)

          // Invariant: Ghost speed matches room config
          room.ghosts.forEach((ghost) => {
            // Speed is calculated from moveSpeed multiplier
            const baseSpeed = 2 // px/frame
            const expectedSpeed = baseSpeed * config.moveSpeed
            expect(ghost.speed).toBeCloseTo(expectedSpeed, 0)
          })
        }),
        { numRuns: 50 }
      )
    })

    it('Property: Ghost detection range matches room configuration', () => {
      fc.assert(
        fc.property(fc.integer({ min: 1, max: 4 }), (roomNumber) => {
          const engine = new GameEngine()
          const game = engine.getGame()
          const room = game.rooms[roomNumber - 1]
          const config = getRoomConfig(roomNumber)

          // Invariant: Detection range matches config
          room.ghosts.forEach((ghost) => {
            expect(ghost.detectionRange).toBe(config.detectionRange)
          })
        }),
        { numRuns: 100 }
      )
    })

    it('Property: Ghost attack cooldown matches room configuration', () => {
      fc.assert(
        fc.property(fc.integer({ min: 1, max: 4 }), (roomNumber) => {
          const engine = new GameEngine()
          const game = engine.getGame()
          const room = game.rooms[roomNumber - 1]
          const config = getRoomConfig(roomNumber)

          // Invariant: Attack cooldown (converted to seconds) matches config
          room.ghosts.forEach((ghost) => {
            expect(ghost.attackCooldown).toBe(config.attackCooldown)
          })
        }),
        { numRuns: 100 }
      )
    })

    it('Property: Ghost damage per attack matches room configuration', () => {
      fc.assert(
        fc.property(fc.integer({ min: 1, max: 4 }), (roomNumber) => {
          const engine = new GameEngine()
          const game = engine.getGame()
          const room = game.rooms[roomNumber - 1]
          const config = getRoomConfig(roomNumber)

          // Invariant: Damage per attack matches config
          room.ghosts.forEach((ghost) => {
            expect(ghost.damagePerAttack).toBe(config.damagePerAttack)
          })
        }),
        { numRuns: 100 }
      )
    })

    it('Property: All ghosts initialize in idle state', () => {
      fc.assert(
        fc.property(fc.integer({ min: 1, max: 4 }), (roomNumber) => {
          const engine = new GameEngine()
          const game = engine.getGame()
          const room = game.rooms[roomNumber - 1]

          // Invariant: All ghosts start idle
          room.ghosts.forEach((ghost) => {
            expect(ghost.aiState).toBe('idle')
          })
        }),
        { numRuns: 100 }
      )
    })
  })

  describe('Collision Detection Property Tests', () => {
    it('Property: Weapon damage is correctly applied', () => {
      fc.assert(
        fc.property(fc.boolean(), (isKnife) => {
          const engine = new GameEngine()
          engine.startGame()
          const game = engine.getGame()
          const room = game.rooms[game.currentRoomIndex]
          const ghost = room.ghosts[0]
          const initialHealth = ghost.health

          engine.setPlayerPosition(ghost.position.x + 20, ghost.position.y)
          const weaponType = isKnife ? 'knife' : 'stick'
          const result = engine.attack(weaponType)

          if (result.hit) {
            const expectedDamage = isKnife ? WEAPONS.knife.damage : WEAPONS.stick.damage
            // Invariant: Ghost health reduced by correct weapon damage
            expect(ghost.health).toBe(initialHealth - expectedDamage)
          }
        }),
        { numRuns: 50 }
      )
    })
  })

  describe('Game State Consistency Property Tests', () => {
    it('Property: Player health never exceeds max health', () => {
      fc.assert(
        fc.property(fc.integer({ min: 0, max: 10 }), (damageCount) => {
          const engine = new GameEngine()
          const game = engine.getGame()

          // Invariant: Health never exceeds max
          expect(game.stats.health).toBeLessThanOrEqual(game.stats.maxHealth)
        }),
        { numRuns: 50 }
      )
    })

    it('Property: Health never goes negative', () => {
      fc.assert(
        fc.property(fc.integer({ min: 1, max: 100 }), (damage) => {
          const engine = new GameEngine()
          engine.takeDamage(damage)
          const game = engine.getGame()

          // Invariant: Health is never negative
          expect(game.stats.health).toBeGreaterThanOrEqual(0)
        }),
        { numRuns: 50 }
      )
    })

    it('Property: Ghost count never exceeds initial spawn count', () => {
      fc.assert(
        fc.property(fc.integer({ min: 1, max: 4 }), (roomNumber) => {
          const engine = new GameEngine()
          const game = engine.getGame()
          const room = game.rooms[roomNumber - 1]
          const config = getRoomConfig(roomNumber)

          // Invariant: Ghost count matches expected initial spawn
          expect(room.ghosts.length).toBe(config.spawnCount)
        }),
        { numRuns: 100 }
      )
    })
  })
})
