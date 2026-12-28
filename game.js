const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const GAME_WIDTH = canvas.width;
const GAME_HEIGHT = canvas.height;

// Level definitions
const levels = [
  {
    name: 'Level 1: Tutorial',
    width: 2400,
    reverseInterval: 5,
    timeLimit: 60,
    platforms: [
      // Tutorial zone (easy, wide, low steps)
      { x: 240, y: 465, width: 180, height: 20 },
      { x: 470, y: 400, width: 180, height: 20 },
      { x: 700, y: 335, width: 180, height: 20 },
      // Main level platforms
      { x: 960, y: 380, width: 165, height: 20 },
      { x: 1200, y: 300, width: 170, height: 20 },
      { x: 1450, y: 230, width: 160, height: 20 },
      { x: 1690, y: 330, width: 170, height: 20 },
      { x: 1940, y: 250, width: 180, height: 20 },
    ],
    signs: [
      { x: 80, y: GAME_HEIGHT - 110, text: 'Move: A / D or ← / →' },
      { x: 265, y: 425, text: 'Jump: Space / W / ↑' },
      { x: 495, y: 360, text: 'Watch timer: Controls Reverse!' },
    ],
    obstacles: [
      { type: 'spikes', x: 940, y: GAME_HEIGHT - 64, width: 64, height: 20 },
      { type: 'spikes', x: 1420, y: GAME_HEIGHT - 64, width: 64, height: 20 },
      { type: 'spikes', x: 1900, y: GAME_HEIGHT - 64, width: 80, height: 20 },
      { type: 'crate', x: 1120, y: GAME_HEIGHT - 104, width: 40, height: 40 },
      { type: 'crate', x: 1600, y: 290, width: 36, height: 40 },
      { type: 'crate', x: 2040, y: 210, width: 40, height: 40 },
    ],
    finish: {
      x: 2240,
      y: GAME_HEIGHT - 64 - 80,
      width: 40,
      height: 80,
    },
  },
  {
    name: 'Level 2: Reverse Gauntlet',
    width: 2800,
    reverseInterval: 3, // More frequent reverse-control switches
    timeLimit: 75,
    platforms: [
      { x: 200, y: 455, width: 120, height: 20 },
      { x: 410, y: 375, width: 110, height: 20 },
      { x: 615, y: 295, width: 105, height: 20 },
      { x: 830, y: 220, width: 100, height: 20 },
      { x: 1040, y: 300, width: 110, height: 20 },
      { x: 1260, y: 220, width: 100, height: 20 },
      { x: 1480, y: 155, width: 110, height: 20 },
      { x: 1710, y: 260, width: 105, height: 20 },
      { x: 1930, y: 190, width: 100, height: 20 },
      { x: 2150, y: 295, width: 115, height: 20 },
      { x: 2380, y: 220, width: 120, height: 20 },
    ],
    signs: [
      { x: 60, y: GAME_HEIGHT - 110, text: 'Level 2: Faster Reverse (3s)!' },
    ],
    obstacles: [
      { type: 'spikes', x: 330, y: GAME_HEIGHT - 64, width: 80, height: 20 },
      { type: 'spikes', x: 540, y: GAME_HEIGHT - 64, width: 96, height: 20 },
      { type: 'spikes', x: 800, y: GAME_HEIGHT - 64, width: 112, height: 20 },
      { type: 'spikes', x: 1180, y: GAME_HEIGHT - 64, width: 96, height: 20 },
      { type: 'spikes', x: 1620, y: GAME_HEIGHT - 64, width: 112, height: 20 },
      { type: 'spikes', x: 2050, y: GAME_HEIGHT - 64, width: 96, height: 20 },
      { type: 'spikes', x: 2450, y: GAME_HEIGHT - 64, width: 80, height: 20 },
      { type: 'crate', x: 455, y: 335, width: 32, height: 40 },
      { type: 'crate', x: 1075, y: 260, width: 32, height: 40 },
      { type: 'crate', x: 1745, y: 220, width: 32, height: 40 },
      { type: 'crate', x: 2420, y: 180, width: 32, height: 40 },
      // Moving patrol hazards (competing horizontal & vertical patterns)
      {
        type: 'patrol',
        x: 700,
        y: 255,
        width: 28,
        height: 28,
        minX: 620,
        maxX: 900,
        speed: 140,
        dir: 1,
      },
      {
        type: 'patrol',
        x: 1360,
        y: 180,
        width: 28,
        height: 28,
        minX: 1260,
        maxX: 1560,
        speed: 175,
        dir: -1,
      },
      {
        type: 'patrol',
        x: 1960,
        y: 150,
        width: 28,
        height: 28,
        minY: 130,
        maxY: 280,
        speed: 120,
        dir: 1,
      },
    ],
    finish: {
      x: 2660,
      y: GAME_HEIGHT - 64 - 80,
      width: 40,
      height: 80,
    },
  },
];

// Active environment (populated by loadLevel)
const environment = {
  ground: {
    x: 0,
    y: GAME_HEIGHT - 64,
    width: levels[0].width,
    height: 64,
  },
  platforms: [],
  signs: [],
  obstacles: [],
  finish: null,
  clouds: [
    { x: 100, y: 80, scale: 1.0, speed: 14 },
    { x: 380, y: 120, scale: 0.8, speed: 10 },
    { x: 650, y: 65, scale: 1.1, speed: 16 },
  ],
};

// Game state
const state = {
  lastTime: 0,
  fps: 0,
  gamePhase: 'start', // 'start' | 'playing' | 'paused' | 'levelComplete' | 'victory' | 'gameOver'
  currentLevelIndex: 0,
  levelWidth: levels[0].width,
  score: 0,
  maxProgressX: 60,
  timeRemaining: levels[0].timeLimit,
  camera: {
    x: 0,
    lerp: 8,
  },
  controlsReversed: false,
  reverseInterval: 5, // seconds between control switches
  reverseTimer: 5,
  effect: {
    flashAlpha: 0,
    flashColor: '#ef4444',
    bannerText: '',
    bannerTimer: 0,
  },
  keys: {
    left: false,
    right: false,
    jump: false,
  },
  player: {
    x: 60,
    y: environment.ground.y - 48,
    width: 32,
    height: 48,
    vx: 0,
    vy: 0,
    speed: 240,
    accel: 1800,
    decel: 2000,
    gravity: 1400,
    jumpForce: -560,
    onGround: true,
    facing: 1, // 1 = right, -1 = left
    animTime: 0,
  },
};

// Keyboard input listeners
window.addEventListener('keydown', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
    e.preventDefault();
    state.keys.left = true;
  }
  if (e.code === 'ArrowRight' || e.code === 'KeyD') {
    e.preventDefault();
    state.keys.right = true;
  }
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
    e.preventDefault();
    if (state.gamePhase === 'start' && e.code === 'Space') {
      state.gamePhase = 'playing';
      return;
    }
    state.keys.jump = true;
  }
  if (e.code === 'Enter' && state.gamePhase === 'start') {
    state.gamePhase = 'playing';
  }
  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (state.gamePhase === 'playing') {
      state.gamePhase = 'paused';
    } else if (state.gamePhase === 'paused') {
      state.gamePhase = 'playing';
    }
  }
  if (e.code === 'KeyR' || e.code === 'Enter') {
    if (state.gamePhase === 'levelComplete') {
      loadLevel(state.currentLevelIndex + 1);
      state.gamePhase = 'playing';
    } else if (state.gamePhase === 'victory') {
      loadLevel(0);
      state.gamePhase = 'playing';
    } else if (state.gamePhase === 'gameOver') {
      loadLevel(state.currentLevelIndex);
      state.gamePhase = 'playing';
    }
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') state.keys.left = false;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') state.keys.right = false;
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') state.keys.jump = false;
});

window.addEventListener('blur', () => {
  state.keys.left = false;
  state.keys.right = false;
  state.keys.jump = false;
});

/**
 * Check AABB overlap between two rectangles.
 */
function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

/**
 * Reset player to the starting position.
 */
function resetPlayer() {
  const { player } = state;
  player.x = 60;
  player.y = environment.ground.y - player.height;
  player.vx = 0;
  player.vy = 0;
  player.onGround = true;
}

/**
 * Load a level by index and reset state.
 * @param {number} index
 */
function loadLevel(index) {
  const level = levels[index];
  state.currentLevelIndex = index;
  state.levelWidth = level.width;
  state.maxProgressX = 60;
  state.timeRemaining = level.timeLimit;
  if (index === 0) {
    state.score = 0;
  }
  state.controlsReversed = false;
  state.reverseInterval = level.reverseInterval;
  state.reverseTimer = level.reverseInterval;
  state.effect.flashAlpha = 0;
  state.effect.bannerTimer = 0;
  state.camera.x = 0;

  environment.ground.width = level.width;
  environment.platforms = level.platforms;
  environment.signs = level.signs;
  environment.obstacles = level.obstacles;
  environment.finish = level.finish;

  resetPlayer();
}

/**
 * Update game state.
 * @param {number} dt - Delta time in seconds since the last frame.
 */
function update(dt) {
  const { player, keys } = state;

  if (state.gamePhase !== 'playing') {
    return;
  }

  // Level countdown timer
  state.timeRemaining = Math.max(0, state.timeRemaining - dt);
  if (state.timeRemaining <= 0) {
    state.gamePhase = 'gameOver';
    return;
  }

  // Periodic reverse-controls timer
  state.reverseTimer -= dt;
  if (state.reverseTimer <= 0) {
    state.controlsReversed = !state.controlsReversed;
    state.reverseTimer += state.reverseInterval;

    // Trigger screen flash and banner notification
    state.effect.flashAlpha = 0.35;
    state.effect.flashColor = state.controlsReversed ? '#ef4444' : '#22c55e';
    state.effect.bannerText = state.controlsReversed
      ? 'CONTROLS REVERSED!'
      : 'CONTROLS NORMAL';
    state.effect.bannerTimer = 1.2;
  }

  // Fade out screen effects
  if (state.effect.flashAlpha > 0) {
    state.effect.flashAlpha = Math.max(0, state.effect.flashAlpha - dt * 0.9);
  }
  if (state.effect.bannerTimer > 0) {
    state.effect.bannerTimer = Math.max(0, state.effect.bannerTimer - dt);
  }

  // Smooth horizontal movement with acceleration and deceleration
  const rawDir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  const moveDir = state.controlsReversed ? -rawDir : rawDir;

  if (moveDir !== 0) {
    player.facing = moveDir;
    player.vx += moveDir * player.accel * dt;
    if (Math.abs(player.vx) > player.speed) {
      player.vx = moveDir * player.speed;
    }
  } else {
    // Apply deceleration when no horizontal key is pressed
    const decelStep = player.decel * dt;
    if (Math.abs(player.vx) <= decelStep) {
      player.vx = 0;
    } else {
      player.vx -= Math.sign(player.vx) * decelStep;
    }
  }

  player.x += player.vx * dt;

  // Advance running animation timer when moving on ground
  if (player.onGround && Math.abs(player.vx) > 20) {
    player.animTime += dt * 12;
  } else {
    player.animTime = 0;
  }

  // Keep player within horizontal level bounds
  if (player.x < 0) {
    player.x = 0;
    player.vx = 0;
  } else if (player.x + player.width > state.levelWidth) {
    player.x = state.levelWidth - player.width;
    player.vx = 0;
  }

  // Horizontal collision against solid crates
  for (const obstacle of environment.obstacles) {
    if (obstacle.type !== 'crate') continue;
    if (rectsOverlap(player, obstacle)) {
      if (player.vx > 0) {
        player.x = obstacle.x - player.width;
      } else if (player.vx < 0) {
        player.x = obstacle.x + obstacle.width;
      }
      player.vx = 0;
    }
  }

  // Jumping
  if (keys.jump && player.onGround) {
    player.vy = player.jumpForce;
    player.onGround = false;
  }

  // Gravity & falling
  const prevBottom = player.y + player.height;
  player.vy += player.gravity * dt;
  player.y += player.vy * dt;
  player.onGround = false;

  // Platform landing (one-way from above)
  if (player.vy >= 0) {
    for (const platform of environment.platforms) {
      const overlapsX =
        player.x + player.width > platform.x &&
        player.x < platform.x + platform.width;
      const crossedTop =
        prevBottom <= platform.y + 4 &&
        player.y + player.height >= platform.y;

      if (overlapsX && crossedTop) {
        player.y = platform.y - player.height;
        player.vy = 0;
        player.onGround = true;
        break;
      }
    }
  }

  // Vertical collision against solid crates
  for (const obstacle of environment.obstacles) {
    if (obstacle.type !== 'crate') continue;
    if (rectsOverlap(player, obstacle)) {
      if (player.vy > 0) {
        player.y = obstacle.y - player.height;
        player.vy = 0;
        player.onGround = true;
      } else if (player.vy < 0) {
        player.y = obstacle.y + obstacle.height;
        player.vy = 0;
      }
    }
  }

  // Keep player within vertical top boundary
  if (player.y < 0) {
    player.y = 0;
    if (player.vy < 0) {
      player.vy = 0;
    }
  }

  // Ground landing
  if (player.y + player.height >= environment.ground.y) {
    player.y = environment.ground.y - player.height;
    player.vy = 0;
    player.onGround = true;
  }

  // Update moving patrol hazards
  for (const obstacle of environment.obstacles) {
    if (obstacle.type !== 'patrol') continue;
    if (obstacle.minX !== undefined && obstacle.maxX !== undefined) {
      obstacle.x += obstacle.speed * obstacle.dir * dt;
      if (obstacle.x >= obstacle.maxX) {
        obstacle.x = obstacle.maxX;
        obstacle.dir = -1;
      } else if (obstacle.x <= obstacle.minX) {
        obstacle.x = obstacle.minX;
        obstacle.dir = 1;
      }
    }
    if (obstacle.minY !== undefined && obstacle.maxY !== undefined) {
      obstacle.y += obstacle.speed * obstacle.dir * dt;
      if (obstacle.y >= obstacle.maxY) {
        obstacle.y = obstacle.maxY;
        obstacle.dir = -1;
      } else if (obstacle.y <= obstacle.minY) {
        obstacle.y = obstacle.minY;
        obstacle.dir = 1;
      }
    }
  }

  // Hazard collision (spikes & moving patrol hazards)
  for (const obstacle of environment.obstacles) {
    if (obstacle.type === 'spikes') {
      const spikeBox = {
        x: obstacle.x + 4,
        y: obstacle.y - obstacle.height + 4,
        width: obstacle.width - 8,
        height: obstacle.height - 4,
      };
      if (rectsOverlap(player, spikeBox)) {
        state.gamePhase = 'gameOver';
        break;
      }
    } else if (obstacle.type === 'patrol') {
      if (rectsOverlap(player, obstacle)) {
        state.gamePhase = 'gameOver';
        break;
      }
    }
  }

  // Update score based on forward progress
  if (player.x > state.maxProgressX) {
    state.score += Math.floor((player.x - state.maxProgressX) * 0.5);
    state.maxProgressX = player.x;
  }

  // Finish point collision
  if (rectsOverlap(player, environment.finish)) {
    state.score += 500 + Math.round(state.timeRemaining) * 10;
    player.vx = 0;
    player.vy = 0;
    state.gamePhase =
      state.currentLevelIndex + 1 < levels.length
        ? 'levelComplete'
        : 'victory';
  }

  // Smoothly scroll camera to keep player centered within level bounds
  const targetCameraX = Math.max(
    0,
    Math.min(
      state.levelWidth - GAME_WIDTH,
      player.x + player.width / 2 - GAME_WIDTH / 2
    )
  );
  state.camera.x +=
    (targetCameraX - state.camera.x) * Math.min(1, state.camera.lerp * dt);

  for (const cloud of environment.clouds) {
    cloud.x += cloud.speed * dt;
    if (cloud.x - 60 > GAME_WIDTH) {
      cloud.x = -80;
    }
  }
}

/**
 * Draw the colourful sky, sun, distant mountains, hills, and drifting clouds.
 */
function drawBackground() {
  const skyGradient = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
  skyGradient.addColorStop(0, '#1e1b4b');
  skyGradient.addColorStop(0.45, '#6d28d9');
  skyGradient.addColorStop(0.8, '#ec4899');
  skyGradient.addColorStop(1, '#fb923c');
  ctx.fillStyle = skyGradient;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  // Glowing sun
  ctx.save();
  ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
  ctx.beginPath();
  ctx.arc(640, 115, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(640, 115, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Distant mountains
  ctx.fillStyle = '#312e81';
  ctx.beginPath();
  ctx.moveTo(0, GAME_HEIGHT - 64);
  ctx.lineTo(130, 310);
  ctx.lineTo(270, GAME_HEIGHT - 64);
  ctx.lineTo(420, 270);
  ctx.lineTo(590, GAME_HEIGHT - 64);
  ctx.lineTo(720, 325);
  ctx.lineTo(GAME_WIDTH, GAME_HEIGHT - 64);
  ctx.closePath();
  ctx.fill();

  // Foreground rolling hills
  ctx.fillStyle = '#4c1d95';
  ctx.beginPath();
  ctx.moveTo(0, GAME_HEIGHT - 64);
  ctx.quadraticCurveTo(150, 395, 310, GAME_HEIGHT - 64);
  ctx.quadraticCurveTo(470, 365, 640, GAME_HEIGHT - 64);
  ctx.quadraticCurveTo(730, 415, GAME_WIDTH, GAME_HEIGHT - 64);
  ctx.closePath();
  ctx.fill();

  // Clouds
  ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
  // Smoothly scroll camera to keep player centered within level bounds
  const targetCameraX = Math.max(
    0,
    Math.min(
      state.levelWidth - GAME_WIDTH,
      player.x + player.width / 2 - GAME_WIDTH / 2
    )
  );
  state.camera.x +=
    (targetCameraX - state.camera.x) * Math.min(1, state.camera.lerp * dt);

  for (const cloud of environment.clouds) {
    const r = 20 * cloud.scale;
    ctx.beginPath();
    ctx.arc(cloud.x, cloud.y, r, 0, Math.PI * 2);
    ctx.arc(cloud.x + r * 0.9, cloud.y - r * 0.25, r * 0.8, 0, Math.PI * 2);
    ctx.arc(cloud.x + r * 1.8, cloud.y, r * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Draw the ground with earthy soil and a vibrant grass top layer.
 */
function drawGround() {
  const { ground } = environment;
  ctx.fillStyle = '#78350f';
  ctx.fillRect(ground.x, ground.y, ground.width, ground.height);

  // Subtle soil bricks/pebbles
  ctx.fillStyle = '#92400e';
  for (let gx = 20; gx < ground.width; gx += 90) {
    ctx.fillRect(gx, ground.y + 22, 34, 10);
    ctx.fillRect(gx + 44, ground.y + 40, 28, 10);
  }

  // Top grass layers
  ctx.fillStyle = '#16a34a';
  ctx.fillRect(ground.x, ground.y, ground.width, 12);
  ctx.fillStyle = '#4ade80';
  ctx.fillRect(ground.x, ground.y, ground.width, 4);
}

/**
 * Draw tutorial signs in world space.
 */
function drawSigns() {
  ctx.save();
  ctx.font = '14px system-ui, -apple-system, sans-serif';
  for (const sign of environment.signs) {
    const paddingX = 10;
    const textWidth = ctx.measureText(sign.text).width;
    const boxWidth = textWidth + paddingX * 2;
    const boxHeight = 28;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(sign.x, sign.y, boxWidth, boxHeight, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(sign.text, sign.x + paddingX, sign.y + 19);
  }
  ctx.restore();
}

/**
 * Draw decorative bushes and flowers along the ground.
 */
function drawDecorations() {
  const groundY = environment.ground.y;
  for (let x = 140; x < state.levelWidth - 100; x += 260) {
    // Bush
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.arc(x, groundY - 8, 16, 0, Math.PI * 2);
    ctx.arc(x + 16, groundY - 12, 18, 0, Math.PI * 2);
    ctx.arc(x + 32, groundY - 8, 15, 0, Math.PI * 2);
    ctx.fill();

    // Small flowers
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.arc(x + 65, groundY - 6, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(x + 82, groundY - 8, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Draw elevated platforms with colourful accents.
 */
function drawPlatforms() {
  const trimColors = ['#38bdf8', '#f59e0b', '#a855f7', '#ec4899'];
  environment.platforms.forEach((platform, idx) => {
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(platform.x, platform.y, platform.width, platform.height, 6);
    ctx.fill();

    // Colourful top highlight
    ctx.fillStyle = trimColors[idx % trimColors.length];
    ctx.beginPath();
    ctx.roundRect(platform.x, platform.y, platform.width, 6, [6, 6, 0, 0]);
    ctx.fill();
  });
}

/**
 * Draw obstacles (spikes and crates).
 */
function drawObstacles() {
  for (const obstacle of environment.obstacles) {
    if (obstacle.type === 'spikes') {
      const spikeCount = Math.floor(obstacle.width / 16);
      const spikeWidth = obstacle.width / spikeCount;
      ctx.fillStyle = '#ef4444';

      for (let i = 0; i < spikeCount; i++) {
        const sx = obstacle.x + i * spikeWidth;
        ctx.beginPath();
        ctx.moveTo(sx, obstacle.y);
        ctx.lineTo(sx + spikeWidth / 2, obstacle.y - obstacle.height);
        ctx.lineTo(sx + spikeWidth, obstacle.y);
        ctx.closePath();
        ctx.fill();
      }
    } else if (obstacle.type === 'crate') {
      ctx.fillStyle = '#b45309';
      ctx.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);

      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.strokeRect(obstacle.x + 1, obstacle.y + 1, obstacle.width - 2, obstacle.height - 2);

      // Cross brace
      ctx.beginPath();
      ctx.moveTo(obstacle.x + 4, obstacle.y + 4);
      ctx.lineTo(obstacle.x + obstacle.width - 4, obstacle.y + obstacle.height - 4);
      ctx.moveTo(obstacle.x + obstacle.width - 4, obstacle.y + 4);
      ctx.lineTo(obstacle.x + 4, obstacle.y + obstacle.height - 4);
      ctx.stroke();
    } else if (obstacle.type === 'patrol') {
      const cx = obstacle.x + obstacle.width / 2;
      const cy = obstacle.y + obstacle.height / 2;
      const r = obstacle.width / 2;

      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#fda4af';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/**
 * Draw the finish flag/portal at the end of the level.
 */
function drawFinish() {
  const { finish } = environment;

  // Flagpole
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(finish.x + 6, finish.y, 6, finish.height);

  // Flag
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.moveTo(finish.x + 12, finish.y + 4);
  ctx.lineTo(finish.x + finish.width, finish.y + 18);
  ctx.lineTo(finish.x + 12, finish.y + 32);
  ctx.closePath();
  ctx.fill();

  // Base
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(finish.x, finish.y + finish.height - 8, 18, 8);
}

/**
 * Draw the player sprite.
 */
function drawPlayer() {
  const { player } = state;
  const { x, y, width, height, facing } = player;
  const isMoving = player.onGround && Math.abs(player.vx) > 20;
  const bob = isMoving ? Math.abs(Math.sin(player.animTime)) * -2 : 0;
  const stride = isMoving ? Math.sin(player.animTime) * 3.5 : 0;
  const py = y + bob;

  // Reversed-mode aura around player
  if (state.controlsReversed) {
    ctx.save();
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.8)';
    ctx.lineWidth = 3;
    ctx.strokeRect(x - 3, py - 3, width + 6, height + 6);
    ctx.restore();
  }

  // Trailing scarf accent
  ctx.fillStyle = '#f43f5e';
  const scarfX = facing === 1 ? x - 6 : x + width - 2;
  ctx.beginPath();
  ctx.roundRect(scarfX, py + 14, 8, 10 + (isMoving ? 3 : 0), 3);
  ctx.fill();

  // Body
  ctx.fillStyle = '#0ea5e9';
  ctx.beginPath();
  ctx.roundRect(x, py + 12, width, height - 18, 6);
  ctx.fill();

  // Head / Helmet
  ctx.fillStyle = '#bae6fd';
  ctx.beginPath();
  ctx.roundRect(x + 2, py, width - 4, 20, 6);
  ctx.fill();

  // Visor & eye highlight facing movement direction
  ctx.fillStyle = '#0f172a';
  const eyeX = facing === 1 ? x + width - 13 : x + 5;
  ctx.fillRect(eyeX, py + 6, 8, 5);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(eyeX + (facing === 1 ? 4 : 1), py + 7, 3, 2);

  // Swinging arm
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.roundRect(x + width / 2 - 3 - stride * 0.6, py + 18, 6, 12, 3);
  ctx.fill();

  // Boots (animated stride when running)
  ctx.fillStyle = '#0369a1';
  ctx.fillRect(x + 3 + stride, py + height - 8, 10, 8);
  ctx.fillRect(x + width - 13 - stride, py + height - 8, 10, 8);
}

/**
 * Render the current frame to the canvas.
 */
function render() {
  drawBackground();

  // World-space rendering with camera scroll
  ctx.save();
  ctx.translate(-Math.round(state.camera.x), 0);
  drawGround();
  drawDecorations();
  drawPlatforms();
  drawSigns();
  drawObstacles();
  drawFinish();
  drawPlayer();
  ctx.restore();

  // Screen flash effect on control switch
  if (state.effect.flashAlpha > 0) {
    ctx.save();
    ctx.globalAlpha = state.effect.flashAlpha;
    ctx.fillStyle = state.effect.flashColor;
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    ctx.restore();
  }

  // Center banner notification on control switch
  if (state.effect.bannerTimer > 0) {
    const alpha = Math.min(1, state.effect.bannerTimer / 0.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = 'bold 28px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = state.controlsReversed ? '#fca5a5' : '#86efac';
    ctx.fillText(state.effect.bannerText, GAME_WIDTH / 2, 92);
    ctx.restore();
  }

  // Draw HUD
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.fillRect(10, 10, 430, 62);

  ctx.font = 'bold 15px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(levels[state.currentLevelIndex].name, 20, 32);

  ctx.fillStyle = '#38bdf8';
  ctx.fillText(`Score: ${state.score}`, 220, 32);

  ctx.fillStyle = state.timeRemaining <= 10 ? '#f87171' : '#f8fafc';
  ctx.fillText(`Time: ${Math.ceil(state.timeRemaining)}s`, 335, 32);

  const statusText = state.controlsReversed ? 'REVERSED' : 'NORMAL';
  ctx.fillStyle = state.controlsReversed ? '#f87171' : '#4ade80';
  ctx.fillText(
    `Controls: ${statusText} (${state.reverseTimer.toFixed(1)}s)`,
    20,
    58
  );
  ctx.restore();

  // Game phase overlays (Start, Pause, Level Complete, Victory, Game Over)
  if (state.gamePhase !== 'playing') {
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    ctx.textAlign = 'center';

    if (state.gamePhase === 'start') {
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 42px system-ui, -apple-system, sans-serif';
      ctx.fillText('REVERSE PLATFORMER', GAME_WIDTH / 2, GAME_HEIGHT / 2 - 48);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '17px system-ui, -apple-system, sans-serif';
      ctx.fillText(
        'Move: A/D or ←/→   |   Jump: Space/W/↑   |   Pause: P/Esc',
        GAME_WIDTH / 2,
        GAME_HEIGHT / 2 - 4
      );

      ctx.fillStyle = '#4ade80';
      ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
      ctx.fillText(
        'Press Enter or Space to Start',
        GAME_WIDTH / 2,
        GAME_HEIGHT / 2 + 44
      );
    } else if (state.gamePhase === 'paused') {
      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 42px system-ui, -apple-system, sans-serif';
      ctx.fillText('PAUSED', GAME_WIDTH / 2, GAME_HEIGHT / 2 - 12);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '18px system-ui, -apple-system, sans-serif';
      ctx.fillText(
        'Press P or Esc to Resume',
        GAME_WIDTH / 2,
        GAME_HEIGHT / 2 + 28
      );
    } else if (state.gamePhase === 'levelComplete') {
      ctx.fillStyle = '#4ade80';
      ctx.font = 'bold 42px system-ui, -apple-system, sans-serif';
      ctx.fillText('LEVEL COMPLETED!', GAME_WIDTH / 2, GAME_HEIGHT / 2 - 12);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '18px system-ui, -apple-system, sans-serif';
      ctx.fillText(
        'Press R or Enter for Level 2',
        GAME_WIDTH / 2,
        GAME_HEIGHT / 2 + 28
      );
    } else if (state.gamePhase === 'victory') {
      ctx.fillStyle = '#4ade80';
      ctx.font = 'bold 44px system-ui, -apple-system, sans-serif';
      ctx.fillText('VICTORY!', GAME_WIDTH / 2, GAME_HEIGHT / 2 - 28);

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 22px system-ui, -apple-system, sans-serif';
      ctx.fillText(
        `Final Score: ${state.score}`,
        GAME_WIDTH / 2,
        GAME_HEIGHT / 2 + 12
      );

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '18px system-ui, -apple-system, sans-serif';
      ctx.fillText(
        'Press R or Enter to Play Again',
        GAME_WIDTH / 2,
        GAME_HEIGHT / 2 + 48
      );
    } else if (state.gamePhase === 'gameOver') {
      ctx.fillStyle = '#f87171';
      ctx.font = 'bold 44px system-ui, -apple-system, sans-serif';
      ctx.fillText('GAME OVER', GAME_WIDTH / 2, GAME_HEIGHT / 2 - 16);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '18px system-ui, -apple-system, sans-serif';
      ctx.fillText(
        'Press R or Enter to Retry Level',
        GAME_WIDTH / 2,
        GAME_HEIGHT / 2 + 28
      );
    }

    ctx.restore();
  }
}

/**
 * Main game loop driven by requestAnimationFrame.
 * @param {DOMHighResTimeStamp} timestamp
 */
function gameLoop(timestamp) {
  if (!state.lastTime) {
    state.lastTime = timestamp;
  }

  const dt = Math.min((timestamp - state.lastTime) / 1000, 0.1);
  state.lastTime = timestamp;

  if (dt > 0) {
    state.fps = 1 / dt;
  }

  update(dt);
  render();

  requestAnimationFrame(gameLoop);
}

// Initialize Level 1 and start the game loop
loadLevel(0);
requestAnimationFrame(gameLoop);
