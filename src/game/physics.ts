/**
 * Physics & Collision Detection
 * Ghost movement, AI, collision checks
 */

import { Ghost, Position, CollisionResult } from './types'
import { COLLISION } from '@/utils/constants'

export class Physics {
  /**
   * Update ghost position based on AI state
   */
  public static updateGhostPosition(
    ghost: Ghost,
    playerPos: Position,
    deltaTime: number
  ): void {
    const distance = Math.hypot(playerPos.x - ghost.position.x, playerPos.y - ghost.position.y)

    // Determine AI state
    if (distance < ghost.detectionRange) {
      ghost.aiState = distance < COLLISION.ghostDetection.attackRange ? 'attacking' : 'chasing'
    } else {
      ghost.aiState = 'idle'
    }

    // Move based on state
    switch (ghost.aiState) {
      case 'idle':
        this.wander(ghost, deltaTime)
        break
      case 'chasing':
        this.chase(ghost, playerPos, deltaTime)
        break
      case 'attacking':
        // Don't move while attacking, just face player
        break
    }
  }

  private static wander(ghost: Ghost, deltaTime: number): void {
    const dirX = ghost.targetX - ghost.position.x
    const dirY = ghost.targetY - ghost.position.y
    const dist = Math.hypot(dirX, dirY)

    if (dist < 50) {
      // Pick new target
      ghost.targetX = Math.random() * 1920
      ghost.targetY = Math.random() * 1080
    }

    if (dist > 0) {
      ghost.velocity.x = (dirX / dist) * ghost.speed * 0.5
      ghost.velocity.y = (dirY / dist) * ghost.speed * 0.5
    }

    ghost.position.x += ghost.velocity.x
    ghost.position.y += ghost.velocity.y
  }

  private static chase(ghost: Ghost, playerPos: Position, deltaTime: number): void {
    const dirX = playerPos.x - ghost.position.x
    const dirY = playerPos.y - ghost.position.y
    const dist = Math.hypot(dirX, dirY)

    if (dist > COLLISION.ghostDetection.chaseDistance) {
      ghost.aiState = 'idle'
      return
    }

    if (dist > 0) {
      ghost.velocity.x = (dirX / dist) * ghost.speed
      ghost.velocity.y = (dirY / dist) * ghost.speed
    }

    ghost.position.x += ghost.velocity.x
    ghost.position.y += ghost.velocity.y
  }

  /**
   * Check weapon collision with ghosts
   */
  public static checkWeaponCollision(
    playerPos: Position,
    weaponRange: number,
    ghosts: Ghost[]
  ): CollisionResult {
    const hitsGhosts: Ghost[] = []

    ghosts.forEach((ghost) => {
      const distance = Math.hypot(ghost.position.x - playerPos.x, ghost.position.y - playerPos.y)
      if (distance < weaponRange && ghost.health > 0) {
        hitsGhosts.push(ghost)
      }
    })

    return {
      hit: hitsGhosts.length > 0,
      ghostsHit: hitsGhosts,
      damage: 0, // Set by caller
    }
  }

  /**
   * Check if ghost is in attack range of player
   */
  public static isGhostAttacking(ghost: Ghost, playerPos: Position): boolean {
    if (ghost.health <= 0) return false
    if (ghost.aiState !== 'attacking') return false

    const distance = Math.hypot(ghost.position.x - playerPos.x, ghost.position.y - playerPos.y)
    return distance < COLLISION.ghostDetection.attackRange
  }

  /**
   * Check item grab range
   */
  public static isItemGrabbable(itemPos: Position, playerPos: Position): boolean {
    const distance = Math.hypot(itemPos.x - playerPos.x, itemPos.y - playerPos.y)
    return distance < COLLISION.itemGrabRange
  }
}
