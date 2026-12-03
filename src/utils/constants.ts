/**
 * Game balance constants imported from .kiro/steering/game-balance.md
 * These values are tuned for optimal difficulty progression and player engagement
 */

// Room-based progression (room-specific configs)
export const ROOM_CONFIGS = {
  1: {
    spawnCount: 4,
    health: 20,
    damagePerAttack: 6,
    detectionRange: 180,
    moveSpeed: 1.0,
    attackCooldown: 1500,
  },
  2: {
    spawnCount: 6,
    health: 23,
    damagePerAttack: 7,
    detectionRange: 190,
    moveSpeed: 1.2,
    attackCooldown: 1400,
  },
  3: {
    spawnCount: 8,
    health: 25,
    damagePerAttack: 8,
    detectionRange: 200,
    moveSpeed: 1.4,
    attackCooldown: 1300,
  },
  4: {
    spawnCount: 10,
    health: 28,
    damagePerAttack: 9,
    detectionRange: 210,
    moveSpeed: 1.5,
    attackCooldown: 1200,
  },
}

// Weapon balance
export const WEAPONS = {
  knife: {
    damage: 15,
    range: 40,
    cooldown: 300,
    animationDuration: 200,
  },
  stick: {
    damage: 10,
    range: 60,
    cooldown: 400,
    animationDuration: 250,
  },
}

// Player stats
export const PLAYER = {
  startingHealth: 100,
  maxHealth: 100,
  healthRecovery: 0,
  healthRegenPerSecond: 0,
}

// Audio levels (0.0–1.0)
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
  whisperFrequency: 3000, // ms between whispers
  maxWisperDistance: 400, // px
}

// Visual effects (in milliseconds or pixels)
export const VISUAL_EFFECTS = {
  damageFlashDuration: 200,
  hitstopDuration: 100,
  screenShakeMagnitude: 8,
  screenShakeDuration: 100,
  ghost: {
    minRadius: 60,
    maxRadius: 80,
    blurFilter: 15,
    opacity: { min: 0.4, max: 0.8 },
    scaleAnimation: { min: 0.9, max: 1.1 },
    flickerHz: 1,
  },
  roomHauntingEffects: {
    darkeningPercent: -40,
    vignetteDarkness: 0.4,
    saturationIncrease: 10,
    fogOverlayOpacity: 0.1,
  },
  transitions: {
    fadeOutDuration: 300,
    fadeInDuration: 300,
  },
}

// Collision & detection ranges (in pixels)
export const COLLISION = {
  ghostDetection: {
    chaseDistance: 250, // Distance at which ghost stops chasing
    attackRange: 50,    // Distance to initiate attack
  },
  weaponHit: {
    knife: 40,
    stick: 60,
  },
  itemGrabRange: 50,
}

// Game configuration
export const GAME_CONFIG = {
  canvasWidth: 1920,
  canvasHeight: 1080,
  targetFPS: 60,
  frameTime: 1000 / 60, // ms per frame
  initialHealth: 100,
  roomCount: 4,
  baseMoveSpeed: 2, // px per frame
}

// Physics constants
export const PHYSICS = {
  baseGhostSpeed: 2, // px/frame, multiplied by room speed factor
  aiUpdateFrequency: 1000 / 60, // Update every frame
  spatialAudioUpdateFrequency: 100, // ms between audio spatial updates
}

// UI/HUD thresholds
export const UI = {
  healthWarningThreshold: 30, // Red warning when health < 30%
  criticalHealthThreshold: 10, // Critical state when health < 10%
}

/**
 * Helper function to get room config by room number
 */
export function getRoomConfig(roomNumber: number) {
  const config = ROOM_CONFIGS[roomNumber as keyof typeof ROOM_CONFIGS]
  if (!config) {
    throw new Error(`Invalid room number: ${roomNumber}`)
  }
  return config
}

/**
 * Helper function to calculate ghost base speed
 */
export function calculateGhostSpeed(roomNumber: number): number {
  const config = getRoomConfig(roomNumber)
  return PHYSICS.baseGhostSpeed * config.moveSpeed
}
