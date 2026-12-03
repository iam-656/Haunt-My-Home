/**
 * Core TypeScript interfaces for Haunted Home game engine
 */

export type GameState = 'START' | 'PLAYING' | 'WIN' | 'LOSE'
export type ItemType = 'knife' | 'stick' | 'prop'
export type GhostAIState = 'idle' | 'chasing' | 'attacking'

export interface Position {
  x: number
  y: number
}

export interface Velocity {
  x: number
  y: number
}

export interface Ghost {
  id: string
  position: Position
  velocity: Velocity
  health: number
  maxHealth: number
  aiState: GhostAIState
  speed: number
  detectionRange: number
  damagePerAttack: number
  attackCooldown: number
  timeSinceLastAttack: number
  targetX: number
  targetY: number
}

export interface Item {
  id: string
  type: ItemType
  position: Position
  grabbed: boolean
  rotation: number
}

export interface Room {
  id: number
  imageData?: ImageData | string
  items: Item[]
  ghosts: Ghost[]
  width: number
  height: number
  spawnPointX: number
  spawnPointY: number
}

export interface GameStats {
  health: number
  maxHealth: number
  ghostsRemaining: number
  currentRoom: number
  totalRooms: number
  totalGhostsKilled: number
  heldItem: Item | null
  timeSurvived: number
}

export interface Game {
  state: GameState
  stats: GameStats
  currentRoomIndex: number
  rooms: Room[]
  deltaTime: number
  time: number
  inputState: InputState
}

export interface InputState {
  moveUp: boolean
  moveDown: boolean
  moveLeft: boolean
  moveRight: boolean
  attack: boolean
  grab: boolean
  nextRoom: boolean
  prevRoom: boolean
}

export interface GameConfig {
  canvasWidth: number
  canvasHeight: number
  targetFPS: number
  initialHealth: number
  roomCount: number
}

export interface WebAudioContextWrapper {
  context?: AudioContext
  isInitialized: boolean
  masterVolume: GainNode | null
  ambientOscillator?: OscillatorNode
  ambientGain?: GainNode
}

export interface CollisionResult {
  hit: boolean
  ghostsHit: Ghost[]
  damage: number
}

export interface RoomConfig {
  spawnCount: number
  health: number
  damagePerAttack: number
  detectionRange: number
  moveSpeed: number
  attackCooldown: number
}
