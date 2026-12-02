const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const ui = {
  score: document.getElementById("score"),
  best: document.getElementById("best-score"),
  level: document.getElementById("level"),
  lives: document.getElementById("lives"),
  weapon: document.getElementById("weapon")
};

let score = 0;
let bestScore = Number(localStorage.getItem("spaceShooterBestScore")) || 0;
let level = 1;
let lives = 3;
let weaponLevel = 1;
let lastTime = 0;
let activePointerId = null;
let shotTimer = 0;
let enemySpawnTimer = 0;
let playerFlashTimer = 0;
let invulnerableTimer = 0;
let gameState = "start";
let paused = false;
let playerVisible = true;
let boss = null;
let bossSpawnedForLevel = 0;

const keys = {
  left: false,
  right: false
};

const stars = [];
const bullets = [];
const enemyBullets = [];
const enemies = [];
const explosions = [];
const powerUps = [];

const playerImage = new Image();
playerImage.src = "PlayerBattleShip.png";

const bossImages = {
  5: new Image(),
  10: new Image(),
  15: new Image(),
  20: new Image(),
  25: new Image()
};

bossImages[5].src = "BossEnemyLevel5.png";
bossImages[10].src = "BossEnemyLevel10.png";
bossImages[15].src = "BossEnemyLevel15.jpg";
bossImages[20].src = "BossEnemyLevel20.png";
bossImages[25].src = "BossEnemyLevel25.jpg";

for (let i = 0; i < 75; i++) {
  stars.push({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    size: Math.random() * 2 + 1,
    speed: 25 + Math.random() * 70
  });
}

const player = {
  x: canvas.width / 2,
  y: canvas.height - 65,
  width: 50,
  height: 58,
  speed: 300
};

function updateHud() {
  ui.score.textContent = score;
  ui.best.textContent = bestScore;
  ui.level.textContent = level;
  ui.lives.textContent = lives;
  ui.weapon.textContent = weaponLevel;
}

function saveBestScore() {
  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem("spaceShooterBestScore", bestScore);
  }

  updateHud();
}

function updateLevelFromScore() {
  const scoreLevel = Math.floor(score / 1000) + 1;

  if (scoreLevel > level) {
    level = scoreLevel;
  }

  updateHud();
}

function resetGame() {
  score = 0;
  level = 1;
  lives = 3;
  weaponLevel = 1;
  shotTimer = 0;
  enemySpawnTimer = 0.8;
  playerFlashTimer = 0;
  invulnerableTimer = 1.5;
  playerVisible = true;
  paused = false;
  boss = null;
  bossSpawnedForLevel = 0;
  player.x = canvas.width / 2;

  bullets.length = 0;
  enemyBullets.length = 0;
  enemies.length = 0;
  explosions.length = 0;
  powerUps.length = 0;

  updateHud();
}

function startGame() {
  resetGame();
  gameState = "playing";
}

function togglePause() {
  if (gameState !== "playing") {
    return;
  }

  paused = !paused;
}

function updateStars(deltaTime) {
  for (let i = 0; i < stars.length; i++) {
    const star = stars[i];
    star.y = star.y + star.speed * deltaTime;

    if (star.y > canvas.height) {
      star.y = -star.size;
      star.x = Math.random() * canvas.width;
    }
  }
}

function keepPlayerOnCanvas() {
  const halfWidth = player.width / 2;

  if (player.x < halfWidth) {
    player.x = halfWidth;
  }

  if (player.x > canvas.width - halfWidth) {
    player.x = canvas.width - halfWidth;
  }
}

function updatePlayer(deltaTime) {
  if (keys.left) {
    player.x = player.x - player.speed * deltaTime;
  }

  if (keys.right) {
    player.x = player.x + player.speed * deltaTime;
  }

  keepPlayerOnCanvas();
}

function movePlayerToPointer(event) {
  const bounds = canvas.getBoundingClientRect();
  const scaleX = canvas.width / bounds.width;

  player.x = (event.clientX - bounds.left) * scaleX;
  keepPlayerOnCanvas();
}

function firePlayerShot() {
  let offsets = [0];

  if (weaponLevel === 2) {
    offsets = [-9, 9];
  }

  if (weaponLevel >= 3) {
    offsets = [-12, 0, 12];
  }

  for (let i = 0; i < offsets.length; i++) {
    bullets.push({
      x: player.x + offsets[i],
      y: player.y - player.height / 2,
      width: 5,
      height: 14,
      speed: 470
    });
  }
}

function updateBullets(deltaTime) {
  for (let i = bullets.length - 1; i >= 0; i--) {
    bullets[i].y = bullets[i].y - bullets[i].speed * deltaTime;

    if (bullets[i].y < -bullets[i].height) {
      bullets.splice(i, 1);
    }
  }
}

function fireEnemyShot(enemy) {
  enemyBullets.push({
    x: enemy.x,
    y: enemy.y + enemy.height / 2,
    width: 6,
    height: 12,
    speed: 180 + level * 4
  });
}

function createEnemy() {
  const size = 28 + Math.random() * 12;
  const health = 1 + Math.floor((level - 1) / 4);

  enemies.push({
    x: size / 2 + Math.random() * (canvas.width - size),
    y: -size,
    width: size,
    height: size * 0.8,
    speed: 65 + level * 7 + Math.random() * 30,
    health: health,
    maxHealth: health,
    shotTimer: 1.5 + Math.random() * 2.5
  });
}

function updateEnemies(deltaTime) {
  enemySpawnTimer = enemySpawnTimer - deltaTime;

  if (enemySpawnTimer <= 0) {
    createEnemy();
    enemySpawnTimer = 1.1 - level * 0.035;

    if (enemySpawnTimer < 0.35) {
      enemySpawnTimer = 0.35;
    }
  }

  for (let i = enemies.length - 1; i >= 0; i--) {
    const enemy = enemies[i];

    enemy.y = enemy.y + enemy.speed * deltaTime;
    enemy.shotTimer = enemy.shotTimer - deltaTime;

    if (enemy.shotTimer <= 0) {
      fireEnemyShot(enemy);
      enemy.shotTimer = 2 + Math.random() * 2.5;
    }

    if (enemy.y > canvas.height + enemy.height) {
      enemies.splice(i, 1);
      loseLife();
    }
  }
}

function getBossImage() {
  if (level >= 25) {
    return bossImages[25];
  }

  if (level >= 20) {
    return bossImages[20];
  }

  if (level >= 15) {
    return bossImages[15];
  }

  if (level >= 10) {
    return bossImages[10];
  }

  if (level >= 5) {
    return bossImages[5];
  }

  return null;
}

function createBoss() {
  const health = 15 + level * 2;

  boss = {
    x: canvas.width / 2,
    y: -130,
    width: 180,
    height: 110,
    speed: 55,
    health: health,
    maxHealth: health,
    shotTimer: 1,
    active: false
  };
}

function updateBoss(deltaTime) {
  if (!boss) {
    return;
  }

  if (!boss.active) {
    boss.y = boss.y + boss.speed * deltaTime;

    if (boss.y >= 100) {
      boss.y = 100;
      boss.active = true;
    }

    return;
  }

  boss.x =
    canvas.width / 2 +
    Math.sin(performance.now() / 900) * 140;

  boss.shotTimer = boss.shotTimer - deltaTime;

  if (boss.shotTimer <= 0) {
    if (level >= 15) {
      enemyBullets.push({
        x: boss.x - 35,
        y: boss.y + boss.height / 2,
        width: 6,
        height: 12,
        speed: 220
      });

      enemyBullets.push({
        x: boss.x,
        y: boss.y + boss.height / 2,
        width: 6,
        height: 12,
        speed: 220
      });

      enemyBullets.push({
        x: boss.x + 35,
        y: boss.y + boss.height / 2,
        width: 6,
        height: 12,
        speed: 220
      });
    } else {
      fireEnemyShot(boss);
    }

    boss.shotTimer = 1.1;
  }
}

function updateEnemyBullets(deltaTime) {
  for (let i = enemyBullets.length - 1; i >= 0; i--) {
    enemyBullets[i].y =
      enemyBullets[i].y + enemyBullets[i].speed * deltaTime;

    if (enemyBullets[i].y > canvas.height + enemyBullets[i].height) {
      enemyBullets.splice(i, 1);
    }
  }
}

function createExplosion(x, y) {
  for (let i = 0; i < 18; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 50 + Math.random() * 140;

    explosions.push({
      x: x,
      y: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 2 + Math.random() * 4,
      life: 0.35 + Math.random() * 0.35,
      maxLife: 0.7
    });
  }
}

function updateExplosions(deltaTime) {
  for (let i = explosions.length - 1; i >= 0; i--) {
    const particle = explosions[i];

    particle.life = particle.life - deltaTime;
    particle.x = particle.x + particle.vx * deltaTime;
    particle.y = particle.y + particle.vy * deltaTime;
    particle.vx = particle.vx * 0.97;
    particle.vy = particle.vy * 0.97;

    if (particle.life <= 0) {
      explosions.splice(i, 1);
    }
  }

  if (playerFlashTimer > 0) {
    playerFlashTimer = playerFlashTimer - deltaTime;
  }

  if (invulnerableTimer > 0) {
    invulnerableTimer = invulnerableTimer - deltaTime;
  }
}

function createPowerUp(x, y) {
  let type = "weapon";

  if (lives < 3 && Math.random() < 0.25) {
    type = "life";
  }

  powerUps.push({
    x: x,
    y: y,
    width: 22,
    height: 22,
    speed: 95,
    type: type
  });
}

function updatePowerUps(deltaTime) {
  for (let i = powerUps.length - 1; i >= 0; i--) {
    const powerUp = powerUps[i];
    powerUp.y = powerUp.y + powerUp.speed * deltaTime;

    if (powerUp.y > canvas.height + powerUp.height) {
      powerUps.splice(i, 1);
    }
  }
}

function rectanglesOverlap(first, second) {
  const firstLeft = first.x - first.width / 2;
  const firstRight = first.x + first.width / 2;
  const firstTop = first.y - first.height / 2;
  const firstBottom = first.y + first.height / 2;

  const secondLeft = second.x - second.width / 2;
  const secondRight = second.x + second.width / 2;
  const secondTop = second.y - second.height / 2;
  const secondBottom = second.y + second.height / 2;

  if (firstRight < secondLeft) {
    return false;
  }

  if (firstLeft > secondRight) {
    return false;
  }

  if (firstBottom < secondTop) {
    return false;
  }

  if (firstTop > secondBottom) {
    return false;
  }

  return true;
}

function loseLife() {
  if (invulnerableTimer > 0 || gameState !== "playing") {
    return;
  }

  createExplosion(player.x, player.y);
  playerFlashTimer = 0.18;
  invulnerableTimer = 1.5;
  lives = lives - 1;
  updateHud();

  if (lives <= 0) {
    saveBestScore();
    playerVisible = false;
    gameState = "gameover";
  }
}

function checkCollisions() {
  for (let i = powerUps.length - 1; i >= 0; i--) {
    if (rectanglesOverlap(powerUps[i], player)) {
      const powerUp = powerUps[i];

      if (powerUp.type === "life") {
        if (lives < 3) {
          lives = lives + 1;
        }
      } else if (weaponLevel < 3) {
        weaponLevel = weaponLevel + 1;
      }

      powerUps.splice(i, 1);
      updateHud();
    }
  }

  for (let bulletIndex = bullets.length - 1; bulletIndex >= 0; bulletIndex--) {
    const bullet = bullets[bulletIndex];

    if (boss && rectanglesOverlap(bullet, boss)) {
      bullets.splice(bulletIndex, 1);
      boss.health = boss.health - 1;

      if (boss.health <= 0) {
        createExplosion(boss.x, boss.y);

        if (level >= 25) {
          score = score + 5000;
          boss = null;
          saveBestScore();
          gameState = "victory";
        } else {
          score = score + 1000;
          boss = null;
          saveBestScore();
        }
      }

      continue;
    }

    for (let enemyIndex = enemies.length - 1; enemyIndex >= 0; enemyIndex--) {
      const enemy = enemies[enemyIndex];

      if (rectanglesOverlap(bullet, enemy)) {
        bullets.splice(bulletIndex, 1);
        enemy.health = enemy.health - 1;

        if (enemy.health <= 0) {
          createExplosion(enemy.x, enemy.y);

          if (Math.random() < 0.18) {
            createPowerUp(enemy.x, enemy.y);
          }

          enemies.splice(enemyIndex, 1);
          score = score + 100;
          updateLevelFromScore();

          if (score >= 500 && weaponLevel < 2) {
            weaponLevel = 2;
          }

          if (score >= 1500 && weaponLevel < 3) {
            weaponLevel = 3;
          }

          saveBestScore();
        }

        break;
      }
    }
  }

  for (let i = enemyBullets.length - 1; i >= 0; i--) {
    if (rectanglesOverlap(enemyBullets[i], player)) {
      enemyBullets.splice(i, 1);
      loseLife();
    }
  }

  for (let i = enemies.length - 1; i >= 0; i--) {
    if (rectanglesOverlap(enemies[i], player)) {
      createExplosion(enemies[i].x, enemies[i].y);
      enemies.splice(i, 1);
      loseLife();
    }
  }

  if (boss && rectanglesOverlap(boss, player)) {
    loseLife();
  }
}

function drawBackground() {
  ctx.fillStyle = "#03050d";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#a9c7ff";

  for (let i = 0; i < stars.length; i++) {
    const star = stars[i];
    ctx.globalAlpha = 0.4 + star.size * 0.18;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }

  ctx.globalAlpha = 1;
}

function drawPlayerFallback() {
  ctx.fillStyle = "#15264b";
  ctx.strokeStyle = "#69efff";
  ctx.lineWidth = 2.5;

  ctx.beginPath();
  ctx.moveTo(0, -27);
  ctx.lineTo(17, -4);
  ctx.lineTo(21, 21);
  ctx.lineTo(8, 15);
  ctx.lineTo(0, 23);
  ctx.lineTo(-8, 15);
  ctx.lineTo(-21, 21);
  ctx.lineTo(-17, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#755cff";

  ctx.beginPath();
  ctx.moveTo(-12, 1);
  ctx.lineTo(-25, 16);
  ctx.lineTo(-13, 13);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(12, 1);
  ctx.lineTo(25, 16);
  ctx.lineTo(13, 13);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#dffcff";
  ctx.beginPath();
  ctx.ellipse(0, -7, 5, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#f8f871";
  ctx.beginPath();
  ctx.moveTo(-5, 17);
  ctx.lineTo(0, 31);
  ctx.lineTo(5, 17);
  ctx.closePath();
  ctx.fill();
}

function drawPlayer() {
  if (!playerVisible) {
    return;
  }

  ctx.save();

  if (playerFlashTimer > 0) {
    ctx.globalAlpha = 0.35;
  }

  ctx.translate(player.x, player.y);

  if (playerImage.complete && playerImage.naturalWidth > 0) {
    ctx.drawImage(
      playerImage,
      -player.width / 2,
      -player.height / 2,
      player.width,
      player.height
    );
  } else {
    drawPlayerFallback();
  }

  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawBullets() {
  ctx.fillStyle = "#69efff";

  for (let i = 0; i < bullets.length; i++) {
    const bullet = bullets[i];

    ctx.fillRect(
      bullet.x - bullet.width / 2,
      bullet.y - bullet.height / 2,
      bullet.width,
      bullet.height
    );
  }

  ctx.fillStyle = "#ff5577";

  for (let i = 0; i < enemyBullets.length; i++) {
    const bullet = enemyBullets[i];

    ctx.fillRect(
      bullet.x - bullet.width / 2,
      bullet.y - bullet.height / 2,
      bullet.width,
      bullet.height
    );
  }
}

function drawEnemy(enemy) {
  ctx.save();
  ctx.translate(enemy.x, enemy.y);

  ctx.fillStyle = "#52216f";
  ctx.strokeStyle = "#df6bff";
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.moveTo(0, enemy.height / 2);
  ctx.lineTo(-enemy.width / 2, -enemy.height / 2);
  ctx.lineTo(0, -enemy.height / 4);
  ctx.lineTo(enemy.width / 2, -enemy.height / 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#ff5577";
  ctx.fillRect(-3, -4, 6, 8);

  ctx.restore();
}

function drawBossFallback() {
  ctx.save();
  ctx.translate(boss.x, boss.y);

  ctx.fillStyle = "#52216f";
  ctx.strokeStyle = "#df6bff";
  ctx.lineWidth = 4;

  ctx.beginPath();
  ctx.moveTo(0, boss.height / 2);
  ctx.lineTo(-boss.width / 2, boss.height / 5);
  ctx.lineTo(-boss.width * 0.42, -boss.height / 2);
  ctx.lineTo(-boss.width * 0.12, -boss.height * 0.32);
  ctx.lineTo(0, -boss.height / 2);
  ctx.lineTo(boss.width * 0.12, -boss.height * 0.32);
  ctx.lineTo(boss.width * 0.42, -boss.height / 2);
  ctx.lineTo(boss.width / 2, boss.height / 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#ff5577";
  ctx.fillRect(-boss.width * 0.3, -8, 18, 12);
  ctx.fillRect(boss.width * 0.3 - 18, -8, 18, 12);

  ctx.fillStyle = "#f8f871";
  ctx.fillRect(-boss.width * 0.12, boss.height * 0.12, boss.width * 0.24, 8);

  ctx.restore();
}

function drawBossHealthBar() {
  if (!boss) {
    return;
  }

  const barWidth = 160;
  const barHeight = 8;
  const barX = boss.x - barWidth / 2;
  const barY = boss.y + boss.height / 2 + 10;
  const healthRatio = Math.max(0, boss.health / boss.maxHealth);

  ctx.fillStyle = "#35152e";
  ctx.fillRect(barX, barY, barWidth, barHeight);

  ctx.fillStyle = "#ff5577";
  ctx.fillRect(barX, barY, barWidth * healthRatio, barHeight);
}

function drawBoss() {
  if (!boss) {
    return;
  }

  const image = getBossImage();

  if (image && image.complete && image.naturalWidth > 0) {
    ctx.drawImage(
      image,
      boss.x - boss.width / 2,
      boss.y - boss.height / 2,
      boss.width,
      boss.height
    );
  } else {
    drawBossFallback();
  }

  drawBossHealthBar();
}

function drawExplosions() {
  for (let i = 0; i < explosions.length; i++) {
    const particle = explosions[i];

    ctx.globalAlpha = particle.life / particle.maxLife;
    ctx.fillStyle = "#f8f871";
    ctx.fillRect(
      particle.x - particle.size / 2,
      particle.y - particle.size / 2,
      particle.size,
      particle.size
    );
  }

  ctx.globalAlpha = 1;
}

function drawPowerUps() {
  for (let i = 0; i < powerUps.length; i++) {
    const powerUp = powerUps[i];

    ctx.save();
    ctx.translate(powerUp.x, powerUp.y);

    if (powerUp.type === "life") {
      ctx.fillStyle = "#ff5577";
      ctx.fillRect(-8, -3, 16, 6);
      ctx.fillRect(-3, -8, 6, 16);
    } else {
      ctx.strokeStyle = "#69efff";
      ctx.fillStyle = "#15264b";
      ctx.lineWidth = 2;

      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#69efff";
      ctx.fillRect(-2, -6, 4, 12);
    }

    ctx.restore();
  }
}

function drawScreenOverlay() {
  ctx.fillStyle = "rgba(3, 5, 13, 0.78)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  if (gameState === "start") {
    ctx.fillStyle = "#dffcff";
    ctx.font = "bold 38px sans-serif";
    ctx.fillText("SPACE SHOOTER", canvas.width / 2, 260);

    ctx.fillStyle = "#69efff";
    ctx.font = "22px sans-serif";
    ctx.fillText("TAP TO START", canvas.width / 2, 330);
  }

  if (gameState === "gameover") {
    ctx.fillStyle = "#ff5577";
    ctx.font = "bold 38px sans-serif";
    ctx.fillText("GAME OVER", canvas.width / 2, 260);

    ctx.fillStyle = "#dffcff";
    ctx.font = "22px sans-serif";
    ctx.fillText("Score: " + score, canvas.width / 2, 310);
    ctx.fillText("Best: " + bestScore, canvas.width / 2, 345);

    ctx.fillStyle = "#69efff";
    ctx.fillText("TAP TO RESTART", canvas.width / 2, 400);
  }

  if (gameState === "victory") {
    ctx.fillStyle = "#f8f871";
    ctx.font = "bold 38px sans-serif";
    ctx.fillText("VICTORY!", canvas.width / 2, 260);

    ctx.fillStyle = "#dffcff";
    ctx.font = "22px sans-serif";
    ctx.fillText("Score: " + score, canvas.width / 2, 310);
    ctx.fillText("Best: " + bestScore, canvas.width / 2, 345);

    ctx.fillStyle = "#69efff";
    ctx.fillText("TAP TO PLAY AGAIN", canvas.width / 2, 400);
  }
}

function drawPauseButton() {
  ctx.fillStyle = "rgba(21, 38, 75, 0.9)";
  ctx.strokeStyle = "#69efff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(44, 44, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#dffcff";

  if (paused) {
    ctx.beginPath();
    ctx.moveTo(39, 32);
    ctx.lineTo(58, 44);
    ctx.lineTo(39, 56);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillRect(35, 33, 7, 22);
    ctx.fillRect(47, 33, 7, 22);
  }
}

function drawPauseOverlay() {
  ctx.fillStyle = "rgba(3, 5, 13, 0.72)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#dffcff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 38px sans-serif";
  ctx.fillText("PAUSED", canvas.width / 2, 300);

  ctx.fillStyle = "#69efff";
  ctx.font = "22px sans-serif";
  ctx.fillText("Tap to resume", canvas.width / 2, 350);
}

window.addEventListener("keydown", function (event) {
  const key = event.key.toLowerCase();

  if (event.key === "Escape" || key === "p") {
    togglePause();
  }

  if (event.key === "ArrowLeft" || key === "a") {
    keys.left = true;
    event.preventDefault();
  }

  if (event.key === "ArrowRight" || key === "d") {
    keys.right = true;
    event.preventDefault();
  }

  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();

    if (gameState !== "playing") {
      startGame();
    }
  }
});

window.addEventListener("keyup", function (event) {
  const key = event.key.toLowerCase();

  if (event.key === "ArrowLeft" || key === "a") {
    keys.left = false;
  }

  if (event.key === "ArrowRight" || key === "d") {
    keys.right = false;
  }
});

canvas.addEventListener("pointerdown", function (event) {
  if (gameState === "victory") {
    startGame();
    return;
  }

  if (gameState !== "playing") {
    startGame();
    return;
  }

  const bounds = canvas.getBoundingClientRect();
  const scaleX = canvas.width / bounds.width;
  const scaleY = canvas.height / bounds.height;
  const x = (event.clientX - bounds.left) * scaleX;
  const y = (event.clientY - bounds.top) * scaleY;

  if (x >= 18 && x <= 70 && y >= 18 && y <= 70) {
    togglePause();
    return;
  }

  if (paused) {
    togglePause();
    return;
  }

  activePointerId = event.pointerId;
  canvas.setPointerCapture(event.pointerId);
  movePlayerToPointer(event);
});

canvas.addEventListener("pointermove", function (event) {
  if (
    gameState === "playing" &&
    !paused &&
    event.pointerId === activePointerId
  ) {
    movePlayerToPointer(event);
  }
});

function stopPointerControl(event) {
  if (event.pointerId === activePointerId) {
    activePointerId = null;
  }
}

canvas.addEventListener("pointerup", stopPointerControl);
canvas.addEventListener("pointercancel", stopPointerControl);
canvas.addEventListener("lostpointercapture", stopPointerControl);

function gameLoop(time) {
  let deltaTime = 0;

  if (lastTime) {
    deltaTime = (time - lastTime) / 1000;

    if (deltaTime > 0.04) {
      deltaTime = 0.04;
    }
  }

  lastTime = time;

  updateStars(deltaTime);

  if (gameState === "playing" && !paused) {
    updatePlayer(deltaTime);
    updateBullets(deltaTime);
    updateEnemies(deltaTime);
    updateEnemyBullets(deltaTime);
    updateExplosions(deltaTime);
    updatePowerUps(deltaTime);

    if (level >= 5 && level % 5 === 0 && bossSpawnedForLevel !== level) {
      bossSpawnedForLevel = level;
      createBoss();
    }

    updateBoss(deltaTime);
    checkCollisions();

    shotTimer = shotTimer - deltaTime;

    if (shotTimer <= 0) {
      firePlayerShot();
      shotTimer = 0.28;
    }
  } else if (!paused) {
    updateExplosions(deltaTime);
  }

  drawBackground();
  drawBullets();

  for (let i = 0; i < enemies.length; i++) {
    drawEnemy(enemies[i]);
  }

  drawBoss();
  drawExplosions();
  drawPowerUps();
  drawPlayer();

  if (gameState !== "playing") {
    drawScreenOverlay();
  }

  if (gameState === "playing") {
    drawPauseButton();
  }

  if (paused) {
    drawPauseOverlay();
  }

  requestAnimationFrame(gameLoop);
}

updateHud();
requestAnimationFrame(gameLoop);
