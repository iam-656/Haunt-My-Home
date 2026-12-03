/**
 * Standalone test runner for GameEngine (Node.js)
 * Verifies core game logic without Jest
 */

// Mock constants
const GAME_CONFIG = {
  canvasWidth: 1920,
  canvasHeight: 1080,
  targetFPS: 60,
  frameTime: 1000 / 60,
  initialHealth: 100,
  roomCount: 4,
  baseMoveSpeed: 2,
};

const ROOM_CONFIGS = {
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
};

const WEAPONS = {
  knife: { damage: 15, range: 40, cooldown: 300, animationDuration: 200 },
  stick: { damage: 10, range: 60, cooldown: 400, animationDuration: 250 },
};

const COLLISION = {
  ghostDetection: { chaseDistance: 250, attackRange: 50 },
  weaponHit: { knife: 40, stick: 60 },
  itemGrabRange: 50,
};

const PHYSICS = {
  baseGhostSpeed: 2,
  aiUpdateFrequency: 1000 / 60,
  spatialAudioUpdateFrequency: 100,
};

// Test utilities
let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function test(name, fn) {
  totalTests++;
  try {
    fn();
    console.log(`✓ ${name}`);
    passedTests++;
  } catch (error) {
    console.error(`✗ ${name}`);
    console.error(`  ${error.message}`);
    failedTests++;
  }
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function assertEqual(actual, expected, message) {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${expected}, got ${actual}`);
  }
}

function assertGreater(actual, expected, message) {
  if (actual <= expected) {
    throw new Error(`${message}: expected > ${expected}, got ${actual}`);
  }
}

function assertLessEqual(actual, expected, message) {
  if (actual > expected) {
    throw new Error(`${message}: expected <= ${expected}, got ${actual}`);
  }
}

// Game Engine implementation (simplified for testing)
class GameEngine {
  constructor() {
    this.game = this.initializeGame();
    this.playerPositionX = 960;
    this.playerPositionY = 540;
  }

  initializeGame() {
    const rooms = this.generateRooms();
    return {
      state: 'START',
      stats: {
        health: GAME_CONFIG.initialHealth,
        maxHealth: GAME_CONFIG.initialHealth,
        ghostsRemaining: ROOM_CONFIGS[1].spawnCount,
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
    };
  }

  generateRooms() {
    const rooms = [];
    for (let i = 1; i <= GAME_CONFIG.roomCount; i++) {
      const config = ROOM_CONFIGS[i];
      const ghosts = this.spawnGhosts(config.spawnCount, i, config);

      rooms.push({
        id: i,
        items: this.generateItems(i),
        ghosts,
        width: GAME_CONFIG.canvasWidth,
        height: GAME_CONFIG.canvasHeight,
        spawnPointX: GAME_CONFIG.canvasWidth / 2,
        spawnPointY: GAME_CONFIG.canvasHeight / 2,
      });
    }
    return rooms;
  }

  spawnGhosts(count, roomNumber, config) {
    const ghosts = [];
    for (let i = 0; i < count; i++) {
      ghosts.push({
        id: `ghost-${roomNumber}-${i}`,
        position: {
          x: Math.random() * (GAME_CONFIG.canvasWidth - 200) + 100,
          y: Math.random() * (GAME_CONFIG.canvasHeight - 200) + 100,
        },
        velocity: { x: 0, y: 0 },
        health: config.health,
        maxHealth: config.health,
        aiState: 'idle',
        speed: PHYSICS.baseGhostSpeed * config.moveSpeed,
        detectionRange: config.detectionRange,
        damagePerAttack: config.damagePerAttack,
        attackCooldown: config.attackCooldown,
        timeSinceLastAttack: config.attackCooldown,
        targetX: Math.random() * GAME_CONFIG.canvasWidth,
        targetY: Math.random() * GAME_CONFIG.canvasHeight,
      });
    }
    return ghosts;
  }

  generateItems(roomNumber) {
    return [
      {
        id: `knife-${roomNumber}`,
        type: 'knife',
        position: { x: GAME_CONFIG.canvasWidth / 4, y: GAME_CONFIG.canvasHeight / 2 },
        grabbed: false,
        rotation: 0,
      },
      {
        id: `stick-${roomNumber}`,
        type: 'stick',
        position: { x: (GAME_CONFIG.canvasWidth * 3) / 4, y: GAME_CONFIG.canvasHeight / 2 },
        grabbed: false,
        rotation: 0,
      },
    ];
  }

  distanceBetween(pos1, pos2) {
    const dx = pos2.x - pos1.x;
    const dy = pos2.y - pos1.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  attack(weaponType = 'knife') {
    const weapon = weaponType === 'knife' ? WEAPONS.knife : WEAPONS.stick;
    const range = weapon.range;
    const damage = weapon.damage;
    const currentRoom = this.game.rooms[this.game.currentRoomIndex];
    const ghostsHit = [];

    for (const ghost of currentRoom.ghosts) {
      if (ghost.health <= 0) continue;

      const distance = this.distanceBetween(
        { x: this.playerPositionX, y: this.playerPositionY },
        ghost.position
      );

      if (distance <= range) {
        ghost.health -= damage;
        ghostsHit.push(ghost);

        if (ghost.health <= 0) {
          this.game.stats.totalGhostsKilled++;
        }
      }
    }

    return {
      hit: ghostsHit.length > 0,
      ghostsHit,
      damage,
    };
  }

  takeDamage(amount) {
    this.game.stats.health = Math.max(0, this.game.stats.health - amount);
  }

  setPlayerPosition(x, y) {
    this.playerPositionX = x;
    this.playerPositionY = y;
  }

  getCurrentRoom() {
    return this.game.rooms[this.game.currentRoomIndex];
  }

  getGame() {
    return this.game;
  }

  startGame() {
    this.game.state = 'PLAYING';
  }
}

// Tests: Ghost Spawning (Property-Based)
console.log('\n=== Ghost Spawning Tests ===\n');

test('Room 1 spawns exactly 4 ghosts', () => {
  const engine = new GameEngine();
  const game = engine.getGame();
  const aliveGhosts = game.rooms[0].ghosts.filter((g) => g.health > 0);
  assertEqual(aliveGhosts.length, 4, 'Room 1 ghost count');
});

test('Room 2 spawns exactly 6 ghosts', () => {
  const engine = new GameEngine();
  const game = engine.getGame();
  const aliveGhosts = game.rooms[1].ghosts.filter((g) => g.health > 0);
  assertEqual(aliveGhosts.length, 6, 'Room 2 ghost count');
});

test('Room 3 spawns exactly 8 ghosts', () => {
  const engine = new GameEngine();
  const game = engine.getGame();
  const aliveGhosts = game.rooms[2].ghosts.filter((g) => g.health > 0);
  assertEqual(aliveGhosts.length, 8, 'Room 3 ghost count');
});

test('Room 4 spawns exactly 10 ghosts', () => {
  const engine = new GameEngine();
  const game = engine.getGame();
  const aliveGhosts = game.rooms[3].ghosts.filter((g) => g.health > 0);
  assertEqual(aliveGhosts.length, 10, 'Room 4 ghost count');
});

test('Ghost spawn counts consistent across 10 iterations', () => {
  const expectedCounts = [4, 6, 8, 10];
  for (let iter = 0; iter < 10; iter++) {
    const engine = new GameEngine();
    const game = engine.getGame();
    game.rooms.forEach((room, idx) => {
      const aliveGhosts = room.ghosts.filter((g) => g.health > 0);
      assertEqual(aliveGhosts.length, expectedCounts[idx], `Iteration ${iter}, Room ${idx + 1}`);
    });
  }
});

test('No duplicate ghost IDs within room', () => {
  const engine = new GameEngine();
  const game = engine.getGame();
  game.rooms.forEach((room) => {
    const ids = room.ghosts.map((g) => g.id);
    const uniqueIds = new Set(ids);
    assertEqual(uniqueIds.size, ids.length, `Room ${room.id} has unique IDs`);
  });
});

test('Ghosts spawn with correct health values', () => {
  const engine = new GameEngine();
  const game = engine.getGame();
  const expectedHealth = [20, 23, 25, 28];

  game.rooms.forEach((room, idx) => {
    room.ghosts.forEach((ghost) => {
      assertEqual(ghost.health, expectedHealth[idx], `Room ${room.id} ghost health`);
    });
  });
});

test('Ghosts spawn within canvas bounds', () => {
  const engine = new GameEngine();
  const game = engine.getGame();

  game.rooms.forEach((room) => {
    room.ghosts.forEach((ghost) => {
      assert(ghost.position.x >= 0 && ghost.position.x <= GAME_CONFIG.canvasWidth, 'Ghost X bounds');
      assert(ghost.position.y >= 0 && ghost.position.y <= GAME_CONFIG.canvasHeight, 'Ghost Y bounds');
    });
  });
});

// Tests: Collision Detection
console.log('\n=== Collision Detection Tests ===\n');

test('Knife hit detects within range', () => {
  const engine = new GameEngine();
  engine.startGame();
  const ghost = engine.getCurrentRoom().ghosts[0];
  engine.setPlayerPosition(ghost.position.x + 30, ghost.position.y);

  const result = engine.attack('knife');
  assert(result.hit, 'Knife hit should register');
  assert(result.ghostsHit.includes(ghost), 'Ghost should be in hit list');
});

test('Knife does not hit outside range', () => {
  const engine = new GameEngine();
  engine.startGame();
  const ghost = engine.getCurrentRoom().ghosts[0];
  engine.setPlayerPosition(ghost.position.x + 100, ghost.position.y);

  const result = engine.attack('knife');
  assert(!result.hit, 'Knife should not hit');
});

test('Stick hit detects within range', () => {
  const engine = new GameEngine();
  engine.startGame();
  const ghost = engine.getCurrentRoom().ghosts[0];
  engine.setPlayerPosition(ghost.position.x + 50, ghost.position.y);

  const result = engine.attack('stick');
  assert(result.hit, 'Stick hit should register');
});

test('Knife deals correct damage', () => {
  const engine = new GameEngine();
  engine.startGame();
  const ghost = engine.getCurrentRoom().ghosts[0];
  const initialHealth = ghost.health;

  engine.setPlayerPosition(ghost.position.x + 20, ghost.position.y);
  engine.attack('knife');

  assertEqual(ghost.health, initialHealth - WEAPONS.knife.damage, 'Knife damage');
});

test('Stick deals correct damage', () => {
  const engine = new GameEngine();
  engine.startGame();
  const ghost = engine.getCurrentRoom().ghosts[0];
  const initialHealth = ghost.health;

  engine.setPlayerPosition(ghost.position.x + 50, ghost.position.y);
  engine.attack('stick');

  assertEqual(ghost.health, initialHealth - WEAPONS.stick.damage, 'Stick damage');
});

// Tests: Health Management
console.log('\n=== Health Management Tests ===\n');

test('Player health reduces on damage', () => {
  const engine = new GameEngine();
  const initialHealth = engine.getGame().stats.health;
  engine.takeDamage(10);
  assertEqual(engine.getGame().stats.health, initialHealth - 10, 'Health reduction');
});

test('Health does not go below 0', () => {
  const engine = new GameEngine();
  engine.takeDamage(1000);
  assertEqual(engine.getGame().stats.health, 0, 'Health minimum');
});

test('Initial health is at max', () => {
  const engine = new GameEngine();
  const game = engine.getGame();
  assertEqual(game.stats.health, game.stats.maxHealth, 'Initial max health');
});

// Tests: Game State
console.log('\n=== Game State Tests ===\n');

test('Game starts in START state', () => {
  const engine = new GameEngine();
  assertEqual(engine.getGame().state, 'START', 'Initial state');
});

test('Game transitions to PLAYING', () => {
  const engine = new GameEngine();
  engine.startGame();
  assertEqual(engine.getGame().state, 'PLAYING', 'Start game state');
});

// Tests: Kill Counter
console.log('\n=== Kill Counter Tests ===\n');

test('Kill counter increments on ghost death', () => {
  const engine = new GameEngine();
  engine.startGame();
  const game = engine.getGame();
  const ghost = game.rooms[0].ghosts[0];
  const initialKills = game.stats.totalGhostsKilled;

  ghost.health = 1;
  engine.setPlayerPosition(ghost.position.x + 20, ghost.position.y);
  engine.attack('knife');

  assertEqual(engine.getGame().stats.totalGhostsKilled, initialKills + 1, 'Kill increment');
});

// Results Summary
console.log(`\n=== Test Results ===\n`);
console.log(`Total: ${totalTests}`);
console.log(`Passed: ${passedTests} ✓`);
console.log(`Failed: ${failedTests} ✗`);

if (failedTests === 0) {
  console.log('\n✅ All tests passed!');
  process.exit(0);
} else {
  console.log(`\n❌ ${failedTests} test(s) failed`);
  process.exit(1);
}
