
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const GROUND_HEIGHT = 54;

const CONFIG = {
  gravity: 1250,
  lift: -420,
  speed: 185,
  obstacleWidth: 76,
  gap: 190,
  spawnInterval: 1.55,
  ufoWidth: 66,
  ufoHeight: 34
};

// ======================================
// ASSETS — прямая загрузка из корня сайта
// ======================================

const assets = {
  ufo: new Image(),
  background: new Image(),
  block: new Image(),
  ground: new Image(),
  cloud1: new Image(),
  cloud2: new Image(),
  cloud3: new Image()
};

// Пути к изображениям
assets.ufo.src = "./ufo.png";
assets.background.src = "./background.png";
assets.block.src = "./block.png";
assets.ground.src = "./ground.png";

assets.cloud1.src = "./cloud1.png";
assets.cloud2.src = "./cloud2.png";
assets.cloud3.src = "./cloud3.png";

// Проверка загрузки изображений
Object.entries(assets).forEach(([name, img]) => {
  img.onload = () => {
    console.log("Загружено:", name);
  };

  img.onerror = () => {
    console.error("Ошибка загрузки изображения:", img.src);
  };
});

// ======================================
// ЭЛЕМЕНТЫ ИНТЕРФЕЙСА
// ======================================

const startScreen = document.getElementById("startScreen");
const gameOverScreen = document.getElementById("gameOverScreen");
const scoreElement = document.getElementById("score");
const startButton = document.getElementById("startButton");
const restartButton = document.getElementById("restartButton");

// ======================================
// СОСТОЯНИЕ ИГРЫ
// ======================================

let state = "ready";
let score = 0;

let bestScore = Number(
  localStorage.getItem("ufoFlappyBest") || 0
);

let lastTime = 0;
let spawnTimer = 0;
let sceneryOffset = 0;
let obstacles = [];

// ======================================
// НЛО
// ======================================

const ufo = {
  x: 105,
  y: 285,
  vy: 0,
  rotation: 0,
  width: CONFIG.ufoWidth,
  height: CONFIG.ufoHeight
};

function resetUfo() {
  ufo.x = 105;
  ufo.y = 285;
  ufo.vy = 0;
  ufo.rotation = 0;
}

// ======================================
// СЧЁТ
// ======================================

function updateScore() {
  scoreElement.textContent = score;
}

// ======================================
// УПРАВЛЕНИЕ ИГРОЙ
// ======================================

function startGame() {
  if (state !== "ready") return;

  state = "playing";

  startScreen.classList.add("hidden");
  scoreElement.classList.remove("hidden");

  flap();
}

function flap() {
  if (state === "ready") {
    startGame();
    return;
  }

  if (state === "playing") {
    ufo.vy = CONFIG.lift;
  }
}

function restartGame() {
  state = "ready";
  score = 0;
  obstacles = [];
  spawnTimer = 0;
  sceneryOffset = 0;

  resetUfo();
  updateScore();

  gameOverScreen.classList.add("hidden");
  startScreen.classList.remove("hidden");
  scoreElement.classList.add("hidden");
}

// ======================================
// ЗАВЕРШЕНИЕ ИГРЫ
// ======================================

function gameOver() {
  if (state !== "playing") return;

  state = "over";

  if (score > bestScore) {
    bestScore = score;

    localStorage.setItem(
      "ufoFlappyBest",
      String(bestScore)
    );
  }

  document.getElementById("finalScore").textContent = score;
  document.getElementById("bestScore").textContent = bestScore;

  gameOverScreen.classList.remove("hidden");
}

// ======================================
// ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
// ======================================

function random(min, max) {
  return Math.random() * (max - min) + min;
}

// ======================================
// СОЗДАНИЕ ПРЕПЯТСТВИЙ
// ======================================

function spawnObstacle() {
  const margin = 125;

  const gapCenter = random(
    margin,
    HEIGHT - GROUND_HEIGHT - margin
  );

  obstacles.push({
    x: WIDTH,
    gapCenter,
    passed: false
  });
}

// ======================================
// ПРОВЕРКА СТОЛКНОВЕНИЙ
// ======================================

function intersects(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

function checkCollision() {
  const hitbox = {
    x: ufo.x + 8,
    y: ufo.y + 7,
    width: ufo.width - 16,
    height: ufo.height - 14
  };

  // Столкновение с землёй или верхней границей
  if (
    ufo.y < 0 ||
    ufo.y + ufo.height > HEIGHT - GROUND_HEIGHT
  ) {
    gameOver();
    return;
  }

  // Столкновение с препятствиями
  for (const obstacle of obstacles) {
    const topH = obstacle.gapCenter - CONFIG.gap / 2;
    const bottomY = obstacle.gapCenter + CONFIG.gap / 2;

    const top = {
      x: obstacle.x,
      y: 0,
      width: CONFIG.obstacleWidth,
      height: topH
    };

    const bottom = {
      x: obstacle.x,
      y: bottomY,
      width: CONFIG.obstacleWidth,
      height: HEIGHT - GROUND_HEIGHT - bottomY
    };

    if (
      intersects(hitbox, top) ||
      intersects(hitbox, bottom)
    ) {
      gameOver();
      return;
    }

    // Начисление очков
    if (
      !obstacle.passed &&
      obstacle.x + CONFIG.obstacleWidth < ufo.x
    ) {
      obstacle.passed = true;
      score++;
      updateScore();
    }
  }
}

// ======================================
// ОБНОВЛЕНИЕ ИГРЫ
// ======================================

function update(dt) {
  if (state !== "playing") return;

  // Физика НЛО
  ufo.vy += CONFIG.gravity * dt;
  ufo.y += ufo.vy * dt;

  const target = Math.max(
    -0.35,
    Math.min(ufo.vy / 900, 0.65)
  );

  ufo.rotation +=
    (target - ufo.rotation) * dt * 5;

  // Создание препятствий
  spawnTimer += dt;

  if (spawnTimer >= CONFIG.spawnInterval) {
    spawnObstacle();
    spawnTimer -= CONFIG.spawnInterval;
  }

  // Движение препятствий
  for (const obstacle of obstacles) {
    obstacle.x -= CONFIG.speed * dt;
  }

  // Удаление препятствий за пределами экрана
  obstacles = obstacles.filter(
    obstacle => obstacle.x + CONFIG.obstacleWidth > 0
  );

  // Движение фона
  sceneryOffset =
    (sceneryOffset + CONFIG.speed * 0.22 * dt) % WIDTH;

  checkCollision();
}

// ======================================
// ОТРИСОВКА ФОНА
// ======================================

function drawCover(img, x, y, w, h) {
  if (!img || !img.complete || !img.naturalWidth) {
    return false;
  }

  const scale = Math.max(
    w / img.width,
    h / img.height
  );

  const sw = w / scale;
  const sh = h / scale;

  ctx.drawImage(
    img,
    (img.width - sw) / 2,
    (img.height - sh) / 2,
    sw,
    sh,
    x,
    y,
    w,
    h
  );

  return true;
}

function drawBackground() {
  // Основной фон
  if (
    !drawCover(
      assets.background,
      0,
      0,
      WIDTH,
      HEIGHT
    )
  ) {
    const gradient = ctx.createLinearGradient(
      0, 0, 0, HEIGHT
    );

    gradient.addColorStop(0, "#75c9ed");
    gradient.addColorStop(1, "#d4f1ff");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  // Облака
  const clouds = [
    "cloud1",
    "cloud2",
    "cloud3"
  ];

  clouds.forEach((name, i) => {
    const img = assets[name];

    if (img && img.complete && img.naturalWidth) {
      const x =
        (
          i * 205 -
          sceneryOffset * (0.7 + i * 0.12)
        ) % (WIDTH + 220) - 110;

      ctx.globalAlpha = 0.75;

      ctx.drawImage(
        img,
        x,
        75 + i * 95,
        105,
        70
      );

      ctx.globalAlpha = 1;
    }
  });
}

// ======================================
// ОТРИСОВКА БЛОКОВ
// ======================================

function drawBlock(x, y, w, h, flip = false) {
  const img = assets.block;

  if (img && img.complete && img.naturalWidth) {
    ctx.save();

    if (flip) {
      ctx.translate(x, y + h);
      ctx.scale(1, -1);

      ctx.drawImage(img, 0, 0, w, h);
    } else {
      ctx.drawImage(img, x, y, w, h);
    }

    ctx.restore();
  } else {
    ctx.fillStyle = "#59677c";
    ctx.fillRect(x, y, w, h);

    ctx.strokeStyle = "#b5c5d8";
    ctx.strokeRect(x, y, w, h);
  }
}

// ======================================
// ОТРИСОВКА ПРЕПЯТСТВИЙ
// ======================================

function drawObstacles() {
  for (const obstacle of obstacles) {
    const topH =
      obstacle.gapCenter - CONFIG.gap / 2;

    const bottomY =
      obstacle.gapCenter + CONFIG.gap / 2;

    // Верхний блок
    drawBlock(
      obstacle.x,
      0,
      CONFIG.obstacleWidth,
      topH
    );

    // Нижний блок
    drawBlock(
      obstacle.x,
      bottomY,
      CONFIG.obstacleWidth,
      HEIGHT - GROUND_HEIGHT - bottomY,
      true
    );

    // Края блоков
    ctx.fillStyle = "#35445b";

    ctx.fillRect(
      obstacle.x - 4,
      topH - 12,
      CONFIG.obstacleWidth + 8,
      12
    );

    ctx.fillRect(
      obstacle.x - 4,
      bottomY,
      CONFIG.obstacleWidth + 8,
      12
    );
  }
}

// ======================================
// ОТРИСОВКА НЛО
// ======================================

function drawUfo() {
  ctx.save();

  ctx.translate(
    ufo.x + ufo.width / 2,
    ufo.y + ufo.height / 2
  );

  ctx.rotate(ufo.rotation);

  const img = assets.ufo;

  if (img && img.complete && img.naturalWidth) {
    ctx.drawImage(
      img,
      -ufo.width / 2,
      -ufo.height / 2,
      ufo.width,
      ufo.height
    );
  } else {
    // Запасной вариант, если изображение не загрузилось
    ctx.fillStyle = "#ffd84d";

    ctx.beginPath();

    ctx.ellipse(
      0,
      0,
      ufo.width / 2,
      ufo.height / 2,
      0,
      0,
      Math.PI * 2
    );

    ctx.fill();
  }

  ctx.restore();
}

// ======================================
// ОТРИСОВКА ЗЕМЛИ
// ======================================

function drawGround() {
  const y = HEIGHT - GROUND_HEIGHT;

  ctx.fillStyle = "#26354b";
  ctx.fillRect(0, y, WIDTH, GROUND_HEIGHT);

  const img = assets.ground;

  if (img && img.complete && img.naturalWidth) {
    const tile = 36;

    for (
      let x = -(sceneryOffset % tile);
      x < WIDTH;
      x += tile
    ) {
      for (
        let yy = y;
        yy < HEIGHT;
        yy += tile
      ) {
        ctx.drawImage(
          img,
          x,
          yy,
          tile,
          tile
        );
      }
    }
  }

  ctx.fillStyle = "#d4e4f6";
  ctx.fillRect(0, y, WIDTH, 5);
}

// ======================================
// ОТРИСОВКА ВСЕЙ ИГРЫ
// ======================================

function draw() {
  drawBackground();
  drawObstacles();
  drawUfo();
  drawGround();
}

// ======================================
// ИГРОВОЙ ЦИКЛ
// ======================================

function loop(timestamp) {
  const dt = Math.min(
    (timestamp - lastTime) / 1000 || 0,
    0.033
  );

  lastTime = timestamp;

  update(dt);
  draw();

  requestAnimationFrame(loop);
}

// ======================================
// СОБЫТИЯ И УПРАВЛЕНИЕ
// ======================================

startButton.addEventListener(
  "click",
  startGame
);

restartButton.addEventListener(
  "click",
  restartGame
);

canvas.addEventListener(
  "pointerdown",
  event => {
    event.preventDefault();
    flap();
  }
);

document.addEventListener(
  "keydown",
  event => {
    if (
      event.code === "Space" ||
      event.code === "ArrowUp"
    ) {
      event.preventDefault();
      flap();
    }
  }
);

// ======================================
// ЗАПУСК
// ======================================

resetUfo();
updateScore();

requestAnimationFrame(loop);

