const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const GAME_WIDTH = canvas.width;
const GAME_HEIGHT = canvas.height;

// Game state
const state = {
  lastTime: 0,
  fps: 0,
  player: {
    x: GAME_WIDTH / 2 - 20,
    y: GAME_HEIGHT / 2 - 20,
    size: 40,
    vx: 180,
    vy: 140,
    color: '#38bdf8',
  },
};

/**
 * Update game state.
 * @param {number} dt - Delta time in seconds since the last frame.
 */
function update(dt) {
  const { player } = state;

  player.x += player.vx * dt;
  player.y += player.vy * dt;

  // Bounce off canvas edges
  if (player.x <= 0) {
    player.x = 0;
    player.vx *= -1;
  } else if (player.x + player.size >= GAME_WIDTH) {
    player.x = GAME_WIDTH - player.size;
    player.vx *= -1;
  }

  if (player.y <= 0) {
    player.y = 0;
    player.vy *= -1;
  } else if (player.y + player.size >= GAME_HEIGHT) {
    player.y = GAME_HEIGHT - player.size;
    player.vy *= -1;
  }
}

/**
 * Render the current frame to the canvas.
 */
function render() {
  // Clear screen
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  // Draw player
  const { player } = state;
  ctx.fillStyle = player.color;
  ctx.fillRect(player.x, player.y, player.size, player.size);

  // Draw HUD
  ctx.fillStyle = '#f8fafc';
  ctx.font = '16px system-ui, -apple-system, sans-serif';
  ctx.fillText(`FPS: ${Math.round(state.fps)}`, 16, 28);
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

// Initialize and start the game loop
requestAnimationFrame(gameLoop);
