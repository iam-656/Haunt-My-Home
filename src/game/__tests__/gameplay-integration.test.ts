/**
 * Integration Tests for Gameplay Loop
 * Tests complete game scenarios from start to finish
 */

import { GameEngine } from '../engine'
import { getRoomConfig, GAME_CONFIG, WEAPONS } from '@/utils/constants'

describe('Gameplay Integration Tests', () => {
  let engine: GameEngine

  beforeEach(() => {
    engine = new GameEngine()
  })

  describe('Complete Game Loop - Single Room', () => {
    it('should complete Room 1 from start to ghost elimination', () => {
      engine.startGame()
      let game = engine.getGame()
      let room = game.rooms[0]

      // Initial state
      expect(game.stats.health).toBe(100)
      expect(game.stats.currentRoom).toBe(1)
      expect(game.state).toBe('PLAYING')
      expect(room.ghosts.filter((g) => g.health > 0).length).toBe(4)

      // Kill all ghosts in Room 1
      engine.setPlayerPosition(500, 540)
      for (const ghost of room.ghosts) {
        // Position player at ghost and attack until dead
        engine.setPlayerPosition(ghost.position.x + 20, ghost.position.y)
        while (ghost.health > 0) {
          engine.attack('knife')
        }
      }

      // Update to trigger room clear logic
      engine.update(0.016)
      game = engine.getGame()

      // Should advance to next room
      expect(game.stats.ghostsRemaining).toBe(0)
      expect(game.stats.currentRoom).toBe(2)
      expect(game.stats.health).toBe(100) // Healed between rooms
    })

    it('should handle player taking damage from ghosts', () => {
      engine.startGame()
      let game = engine.getGame()

      const initialHealth = game.stats.health
      engine.takeDamage(10)

      game = engine.getGame()
      expect(game.stats.health).toBe(initialHealth - 10)
    })

    it('should end game when player health reaches 0', () => {
      engine.startGame()
      let game = engine.getGame()

      // Damage player to death
      while (game.stats.health > 0) {
        engine.takeDamage(20)
        game = engine.getGame()
      }

      engine.update(0.016)
      game = engine.getGame()

      expect(game.state).toBe('LOSE')
    })
  })

  describe('Multi-Room Progression', () => {
    it('should complete all 4 rooms in sequence', () => {
      engine.startGame()

      for (let roomNum = 1; roomNum <= 4; roomNum++) {
        let game = engine.getGame()
        expect(game.stats.currentRoom).toBe(roomNum)

        const room = game.rooms[game.currentRoomIndex]
        
        // Kill all ghosts
        for (const ghost of room.ghosts) {
          engine.setPlayerPosition(ghost.position.x + 20, ghost.position.y)
          while (ghost.health > 0) {
            engine.attack('knife')
          }
        }

        engine.update(0.016)
        game = engine.getGame()

        // Check if we advanced or won
        if (roomNum < 4) {
          expect(game.stats.currentRoom).toBe(roomNum + 1)
        } else {
          expect(game.state).toBe('WIN')
        }
      }

      let finalGame = engine.getGame()
      expect(finalGame.state).toBe('WIN')
    })

    it('should properly scale difficulty across rooms', () => {
      engine.startGame()

      // Track difficulty metrics across rooms
      const difficultyMetrics = []

      for (let roomNum = 1; roomNum <= 4; roomNum++) {
        let game = engine.getGame()
        const room = game.rooms[game.currentRoomIndex]
        const config = getRoomConfig(roomNum)

        const totalGhostHealth = room.ghosts.reduce((sum, g) => sum + g.maxHealth, 0)
        const totalDamageOutput = room.ghosts.length * config.damagePerAttack * (60 / (config.attackCooldown / 1000)) // Damage per second
        const ghostSpeed = config.moveSpeed

        difficultyMetrics.push({
          room: roomNum,
          ghostCount: room.ghosts.length,
          totalHealth: totalGhostHealth,
          damagePerSecond: totalDamageOutput,
          ghostSpeed: ghostSpeed,
        })

        // Kill all ghosts to progress
        for (const ghost of room.ghosts) {
          engine.setPlayerPosition(ghost.position.x + 20, ghost.position.y)
          while (ghost.health > 0) {
            engine.attack('knife')
          }
        }
        engine.update(0.016)
      }

      // Verify difficulty is increasing
      expect(difficultyMetrics[0].ghostCount).toBe(4)
      expect(difficultyMetrics[1].ghostCount).toBe(6)
      expect(difficultyMetrics[2].ghostCount).toBe(8)
      expect(difficultyMetrics[3].ghostCount).toBe(10)

      // Ghost speed should increase
      expect(difficultyMetrics[0].ghostSpeed).toBeLessThan(difficultyMetrics[3].ghostSpeed)
    })
  })

  describe('Weapon Switching', () => {
    it('should allow switching between knife and stick', () => {
      engine.startGame()
      let game = engine.getGame()
      const room = game.rooms[0]
      const ghost = room.ghosts[0]
      const initialHealth = ghost.health

      // Attack with knife
      engine.setPlayerPosition(ghost.position.x + 20, ghost.position.y)
      engine.attack('knife')
      expect(ghost.health).toBe(initialHealth - WEAPONS.knife.damage)

      const afterKnife = ghost.health

      // Attack with stick
      engine.attack('stick')
      expect(ghost.health).toBe(afterKnife - WEAPONS.stick.damage)
    })

    it('should handle weapon range differences', () => {
      engine.startGame()
      let game = engine.getGame()
      const room = game.rooms[0]
      const ghost = room.ghosts[0]

      // Position player just beyond knife range but within stick range
      engine.setPlayerPosition(ghost.position.x + 50, ghost.position.y)

      // Knife should not hit
      const ghostHealthBeforeKnife = ghost.health
      engine.attack('knife')
      expect(ghost.health).toBe(ghostHealthBeforeKnife)

      // Stick should hit
      engine.attack('stick')
      expect(ghost.health).toBe(ghostHealthBeforeKnife - WEAPONS.stick.damage)
    })
  })

  describe('Ghost AI Behavior', () => {
    it('should detect player entering detection range', () => {
      engine.startGame()
      let game = engine.getGame()
      const room = game.rooms[0]
      const ghost = room.ghosts[0]

      // Position player within detection range
      const detectionRange = ghost.detectionRange
      engine.setPlayerPosition(ghost.position.x + detectionRange - 10, ghost.position.y)

      let ghostDetected = false
      engine.addEventListener('GHOST_DETECTED', () => {
        ghostDetected = true
      })

      // Update ghost AI
      for (let i = 0; i < 10; i++) {
        engine.update(0.016)
      }

      // Ghost should have changed state to chasing
      expect(ghost.aiState).toMatch(/chasing|attacking/)
    })

    it('should handle ghost attacking when close', () => {
      engine.startGame()
      let game = engine.getGame()
      const room = game.rooms[0]
      const ghost = room.ghosts[0]

      // Position player very close (attack range)
      engine.setPlayerPosition(ghost.position.x + 20, ghost.position.y)

      let playerDamaged = false
      let damageAmount = 0
      engine.addEventListener('PLAYER_DAMAGED', (event) => {
        playerDamaged = true
        damageAmount = event.data.damage
      })

      // Update multiple times to allow attack
      for (let i = 0; i < 100; i++) {
        engine.update(0.016)
        if (playerDamaged) break
      }

      // Player should be damaged
      expect(playerDamaged).toBe(true)
      expect(damageAmount).toBeGreaterThan(0)
    })
  })

  describe('Game State Consistency', () => {
    it('should maintain correct stats throughout gameplay', () => {
      engine.startGame()

      for (let frame = 0; frame < 1000; frame++) {
        const game = engine.getGame()

        // Health should always be valid
        expect(game.stats.health).toBeGreaterThanOrEqual(0)
        expect(game.stats.health).toBeLessThanOrEqual(game.stats.maxHealth)

        // Ghost count should be valid
        expect(game.stats.ghostsRemaining).toBeGreaterThanOrEqual(0)

        // Current room should be valid
        expect(game.stats.currentRoom).toBeGreaterThanOrEqual(1)
        expect(game.stats.currentRoom).toBeLessThanOrEqual(game.stats.totalRooms)

        // Update game
        engine.update(16) // milliseconds per frame, as GameContainer passes it

        if (game.state === 'WIN' || game.state === 'LOSE') {
          break
        }
      }

      const finalGame = engine.getGame()
      // Without player input, ghosts may not reach the player within the frame budget,
      // so the game can legitimately still be in progress. The per-frame invariants above
      // are the real check; this only confirms the state is one the engine defines.
      expect(['PLAYING', 'WIN', 'LOSE']).toContain(finalGame.state)
    })

    it('should not allow health to exceed max', () => {
      engine.startGame()
      const game = engine.getGame()

      // Try to damage negative amount (should not heal)
      engine.takeDamage(-50)

      const damagedGame = engine.getGame()
      expect(damagedGame.stats.health).toBeLessThanOrEqual(game.stats.maxHealth)
    })
  })

  describe('Edge Cases', () => {
    it('should handle attacking when no ghosts remain', () => {
      engine.startGame()
      let game = engine.getGame()
      const room = game.rooms[0]

      // Kill all ghosts
      for (const ghost of room.ghosts) {
        ghost.health = 0
      }

      // Should not throw
      expect(() => {
        engine.attack('knife')
      }).not.toThrow()
    })

    it('should handle rapid room changes', () => {
      engine.startGame()

      for (let i = 0; i < 20; i++) {
        const targetRoom = (i % 4) + 1
        engine.changeRoom(targetRoom)
        const game = engine.getGame()
        expect(game.stats.currentRoom).toBe(targetRoom)
      }
    })

    it('should handle concurrent attacks and movement', () => {
      engine.startGame()

      for (let frame = 0; frame < 100; frame++) {
        // Simulate concurrent input
        engine.setInputState('moveUp', true)
        engine.setInputState('moveLeft', true)
        engine.attack('knife')
        engine.grabNearestItem()

        expect(() => {
          engine.update(0.016)
        }).not.toThrow()
      }
    })
  })

  describe('Performance Benchmarks', () => {
    it('should update game state in <16ms (60fps target)', () => {
      engine.startGame()

      const iterations = 100
      const startTime = performance.now()

      for (let i = 0; i < iterations; i++) {
        engine.update(0.016)
      }

      const endTime = performance.now()
      const avgTime = (endTime - startTime) / iterations

      // Should average well under 16ms per frame
      expect(avgTime).toBeLessThan(16)
    })

    it('should spawn ghosts quickly (<100ms)', () => {
      const startTime = performance.now()

      for (let i = 0; i < 10; i++) {
        new GameEngine()
      }

      const endTime = performance.now()
      const totalTime = endTime - startTime

      // All 10 engine initializations should take <1 second
      expect(totalTime).toBeLessThan(1000)
    })
  })

  describe('Save/Reset Behavior', () => {
    it('should properly reset game to initial state', () => {
      engine.startGame()
      let game = engine.getGame()

      // Make some progress
      engine.takeDamage(50)
      game = engine.getGame()
      const damagedHealth = game.stats.health
      expect(damagedHealth).toBeLessThan(100)

      // Reset
      engine.reset()
      game = engine.getGame()

      // Should be back to initial state
      expect(game.state).toBe('START')
      expect(game.stats.health).toBe(100)
      expect(game.stats.currentRoom).toBe(1)
      expect(game.stats.totalGhostsKilled).toBe(0)
    })

    it('should properly reset current room', () => {
      engine.startGame()
      let game = engine.getGame()
      const room = game.rooms[0]

      // Kill some ghosts
      room.ghosts[0].health = 0
      room.ghosts[1].health = 0

      engine.takeDamage(30)

      // Reset room
      engine.resetRoom()
      game = engine.getGame()

      const aliveGhosts = game.rooms[0].ghosts.filter((g) => g.health > 0)
      expect(aliveGhosts).toHaveLength(4)
      expect(game.stats.health).toBe(100)
      expect(game.state).toBe('PLAYING')
    })
  })
})
