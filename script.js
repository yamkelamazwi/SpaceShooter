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
let enemySpawnTimer = 0.8;
let playerFlashTimer = 0;
let invulnerableTimer = 0;
let gameState = "start";
let paused = false;
let playerVisible = true;
let boss = null;
let bossSpawnedForLevel = 0;
const keys = { left: false, right: false };
const stars = [];
const bullets = [];
const enemyBullets = [];
const enemies = [];
const explosions = [];
const powerUps = [];
const playerImage = new Image();
playerImage.src = "PlayerBattleShip.png";
const bossImages = { 5: new Image(), 10: new Image(), 15: new Image(), 20: new Image(), 25: new Image() };
bossImages[5].src = "BossEnemyLevel5.png";
bossImages[10].src = "BossEnemyLevel10.png";
bossImages[15].src = "BossEnemyLevel15.jpg";
bossImages[20].src = "BossEnemyLevel20.png";
bossImages[25].src = "BossEnemyLevel25.jpg";

for (let i = 0; i < 75; i++) stars.push({ x: Math.random() * canvas.width, y: Math.random() * canvas.height, size: Math.random() * 2 + 1, speed: 25 + Math.random() * 70 });
const player = { x: canvas.width / 2, y: canvas.height - 110, width: 50, height: 58, speed: 300 };

function updateHud() {
  ui.score.textContent = score;
  ui.best.textContent = bestScore;
  ui.level.textContent = level;
  ui.lives.textContent = Number.isInteger(lives) ? lives : lives.toFixed(1);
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
  level = Math.max(level, Math.floor(score / 1000) + 1);
  updateHud();
}
function resetGame() {
  score = 0; level = 1; lives = 3; weaponLevel = 1;
  shotTimer = 0; enemySpawnTimer = 0.8; playerFlashTimer = 0; invulnerableTimer = 1.5;
  playerVisible = true; paused = false; boss = null; bossSpawnedForLevel = 0;
  player.x = canvas.width / 2;
  bullets.length = 0; enemyBullets.length = 0; enemies.length = 0; explosions.length = 0; powerUps.length = 0;
  updateHud();
}
function startGame() { resetGame(); gameState = "playing"; }
function togglePause() { if (gameState === "playing") paused = !paused; }
function keepPlayerOnCanvas() { player.x = Math.max(player.width / 2, Math.min(canvas.width - player.width / 2, player.x)); }
function updatePlayer(deltaTime) {
  if (keys.left) player.x -= player.speed * deltaTime;
  if (keys.right) player.x += player.speed * deltaTime;
  keepPlayerOnCanvas();
}
function movePlayerToPointer(event) {
  const bounds = canvas.getBoundingClientRect();
  const scaleX = canvas.width / bounds.width;
  const pointerX = (event.clientX - bounds.left) * scaleX;
  if (typeof touchPointerId !== "undefined" && touchPointerId !== event.pointerId) {
    touchPointerId = event.pointerId;
    touchAnchorX = pointerX;
    touchAnchorPlayerX = player.x;
    touchTargetX = player.x;
    return;
  }
  if (typeof touchPointerId !== "undefined") {
    const halfWidth = player.width / 2;
    touchTargetX = Math.max(halfWidth, Math.min(canvas.width - halfWidth, touchAnchorPlayerX + pointerX - touchAnchorX));
  } else {
    player.x = pointerX;
    keepPlayerOnCanvas();
  }
}
function firePlayerShot() {
  const offsets = weaponLevel >= 3 ? [-12, 0, 12] : weaponLevel === 2 ? [-9, 9] : [0];
  offsets.forEach((offset) => bullets.push({ x: player.x + offset, y: player.y - player.height / 2, width: 5, height: 14, vx: 0, vy: -470 }));
}
function fireEnemyShot(enemy) {
  enemyBullets.push({ x: enemy.x, y: enemy.y + enemy.height / 2, width: 6, height: 12, vx: 0, vy: 180 + level * 4, speed: 180 + level * 4 });
}
function fireAimedBossShot(offset = 0, speed = 230) {
  const dx = player.x - (boss.x + offset);
  const dy = player.y - (boss.y + boss.height / 2);
  const length = Math.hypot(dx, dy) || 1;
  enemyBullets.push({ x: boss.x + offset, y: boss.y + boss.height / 2, width: 7, height: 14, vx: dx / length * speed, vy: dy / length * speed });
}
function createEnemy() {
  const size = 28 + Math.random() * 12;
  const health = 1 + Math.floor((level - 1) / 4);
  enemies.push({ x: size / 2 + Math.random() * (canvas.width - size), y: -size, width: size, height: size * 0.8, speed: 65 + level * 7 + Math.random() * 30, health, maxHealth: health, shotTimer: 1.5 + Math.random() * 2.5 });
}
function loseLife(amount = 1) {
  if (gameState !== "playing") return;
  // Escaped enemies use a half-life penalty and do not trigger hit invulnerability.
  if (amount >= 1) {
    if (invulnerableTimer > 0) return;
    createExplosion(player.x, player.y);
    playerFlashTimer = 0.18;
    invulnerableTimer = 1.5;
  }
  lives = Math.max(0, lives - amount);
  updateHud();
  if (lives <= 0) {
    saveBestScore();
    playerVisible = false;
    gameState = "gameover";
  }
}
function updateEnemies(deltaTime) {
  enemySpawnTimer -= deltaTime;
  if (enemySpawnTimer <= 0) {
    createEnemy();
    enemySpawnTimer = Math.max(0.35, 1.1 - level * 0.035);
  }
  for (let i = enemies.length - 1; i >= 0; i--) {
    const enemy = enemies[i];
    enemy.y += enemy.speed * deltaTime;
    enemy.shotTimer -= deltaTime;
    if (enemy.shotTimer <= 0) { fireEnemyShot(enemy); enemy.shotTimer = 2 + Math.random() * 2.5; }
    if (enemy.y > canvas.height + enemy.height) {
      enemies.splice(i, 1);
      loseLife(0.5);
    }
  }
}
function getBossImage() {
  if (level >= 25) return bossImages[25];
  if (level >= 20) return bossImages[20];
  if (level >= 15) return bossImages[15];
  if (level >= 10) return bossImages[10];
  return bossImages[5];
}
function createBoss() {
  const health = 15 + level * 2;
  boss = { x: canvas.width / 2, y: -130, width: 180, height: 110, speed: 55, health, maxHealth: health, shotTimer: 1, active: false, age: 0, phase: 1 };
}
function updateBoss(deltaTime) {
  if (!boss) return;
  if (!boss.active) {
    boss.y += boss.speed * deltaTime;
    if (boss.y >= 100) { boss.y = 100; boss.active = true; }
    return;
  }
  boss.age += deltaTime;
  const tier = level >= 25 ? 5 : level >= 20 ? 4 : level >= 15 ? 3 : level >= 10 ? 2 : 1;
  const healthRatio = boss.health / boss.maxHealth;
  boss.phase = healthRatio < 1 / 3 ? 3 : healthRatio < 2 / 3 ? 2 : 1;
  // Each boss tier moves differently: sweep, tighter weave, slower arc, wide sweep, then fast weave.
  const amplitude = [0, 125, 90, 145, 165, 175][tier];
  const frequency = [0, 0.8, 1.25, 0.65, 0.95, 1.45][tier];
  boss.x = canvas.width / 2 + Math.sin(boss.age * frequency) * amplitude;
  boss.shotTimer -= deltaTime;
  if (boss.shotTimer > 0) return;
  const originY = boss.y + boss.height / 2;
  const baseSpeed = 195 + tier * 9 + (boss.phase - 1) * 22;
  if (boss.phase === 1) {
    fireAimedBossShot(0, baseSpeed);
    boss.shotTimer = tier >= 4 ? 1.05 : 1.3;
  } else if (boss.phase === 2) {
    // Three-way spread; later bosses add two outer lanes.
    const offsets = tier >= 3 ? [-38, 0, 38] : [-25, 0, 25];
    offsets.forEach((offset) => enemyBullets.push({ x: boss.x + offset, y: originY, width: 7, height: 13, vx: offset * 1.15, vy: baseSpeed }));
    boss.shotTimer = 1.25;
  } else {
    // Enraged phase fires a five-shot fan plus one aimed bolt.
    [-52, -26, 0, 26, 52].forEach((offset) => enemyBullets.push({ x: boss.x + offset, y: originY, width: 8, height: 14, vx: offset * 1.25, vy: baseSpeed + 30 }));
    fireAimedBossShot(0, baseSpeed + 25);
    boss.shotTimer = tier >= 4 ? 1.05 : 1.35;
  }
}
function updateProjectiles(list, deltaTime, direction) {
  for (let i = list.length - 1; i >= 0; i--) {
    const shot = list[i];
    shot.x += (shot.vx || 0) * deltaTime;
    shot.y += (shot.vy !== undefined ? shot.vy : direction * (shot.speed || 0)) * deltaTime;
    if (shot.y < -shot.height || shot.y > canvas.height + shot.height || shot.x < -shot.width || shot.x > canvas.width + shot.width) list.splice(i, 1);
  }
}
function createExplosion(x, y) {
  for (let i = 0; i < 18; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 50 + Math.random() * 140;
    explosions.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, size: 2 + Math.random() * 4, life: 0.35 + Math.random() * 0.35, maxLife: 0.7 });
  }
}
function updateEffects(deltaTime) {
  for (let i = explosions.length - 1; i >= 0; i--) {
    const p = explosions[i]; p.life -= deltaTime; p.x += p.vx * deltaTime; p.y += p.vy * deltaTime; p.vx *= 0.97; p.vy *= 0.97;
    if (p.life <= 0) explosions.splice(i, 1);
  }
  if (playerFlashTimer > 0) playerFlashTimer -= deltaTime;
  if (invulnerableTimer > 0) invulnerableTimer -= deltaTime;
}
function rectanglesOverlap(a, b) {
  return a.x + a.width / 2 > b.x - b.width / 2 && a.x - a.width / 2 < b.x + b.width / 2 && a.y + a.height / 2 > b.y - b.height / 2 && a.y - a.height / 2 < b.y + b.height / 2;
}
function updatePowerUps(deltaTime) {
  for (let i = powerUps.length - 1; i >= 0; i--) {
    powerUps[i].y += powerUps[i].speed * deltaTime;
    if (powerUps[i].y > canvas.height + powerUps[i].height) powerUps.splice(i, 1);
  }
}
function checkCollisions() {
  for (let i = powerUps.length - 1; i >= 0; i--) if (rectanglesOverlap(powerUps[i], player)) {
    if (powerUps[i].type === "life") lives = Math.min(3, lives + 1); else weaponLevel = Math.min(3, weaponLevel + 1);
    powerUps.splice(i, 1); updateHud();
  }
  for (let i = bullets.length - 1; i >= 0; i--) {
    const shot = bullets[i];
    if (boss && rectanglesOverlap(shot, boss)) {
      bullets.splice(i, 1); boss.health--;
      if (boss.health <= 0) {
        createExplosion(boss.x, boss.y);
        score += level >= 25 ? 5000 : 1000;
        boss = null; saveBestScore(); updateLevelFromScore();
        if (level >= 25) gameState = "victory";
      }
      continue;
    }
    for (let j = enemies.length - 1; j >= 0; j--) if (rectanglesOverlap(shot, enemies[j])) {
      bullets.splice(i, 1); enemies[j].health--;
      if (enemies[j].health <= 0) {
        const enemy = enemies[j]; createExplosion(enemy.x, enemy.y);
        if (Math.random() < 0.18) powerUps.push({ x: enemy.x, y: enemy.y, width: 22, height: 22, speed: 95, type: lives < 3 && Math.random() < 0.25 ? "life" : "weapon" });
        enemies.splice(j, 1); score += 100; updateLevelFromScore();
        if (score >= 500) weaponLevel = Math.max(weaponLevel, 2);
        if (score >= 1500) weaponLevel = 3;
        saveBestScore();
      }
      break;
    }
  }
  for (let i = enemyBullets.length - 1; i >= 0; i--) if (rectanglesOverlap(enemyBullets[i], player)) { enemyBullets.splice(i, 1); loseLife(); }
  for (let i = enemies.length - 1; i >= 0; i--) if (rectanglesOverlap(enemies[i], player)) { createExplosion(enemies[i].x, enemies[i].y); enemies.splice(i, 1); loseLife(); }
  if (boss && rectanglesOverlap(boss, player)) loseLife();
}
function drawBackground() {
  ctx.fillStyle = "#03050d"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (const star of stars) { ctx.globalAlpha = 0.4 + star.size * 0.18; ctx.fillStyle = "#a9c7ff"; ctx.fillRect(star.x, star.y, star.size, star.size); }
  ctx.globalAlpha = 1;
  for (const star of stars) { star.y += star.speed / 60; if (star.y > canvas.height) { star.y = -star.size; star.x = Math.random() * canvas.width; } }
  // Mark the swipe space at the bottom of the playfield.
  ctx.fillStyle = "rgba(12, 35, 67, 0.38)"; ctx.fillRect(0, canvas.height - 75, canvas.width, 75);
  ctx.strokeStyle = "rgba(105, 239, 255, 0.25)"; ctx.beginPath(); ctx.moveTo(12, canvas.height - 75); ctx.lineTo(canvas.width - 12, canvas.height - 75); ctx.stroke();
  ctx.fillStyle = "rgba(180, 236, 255, 0.6)"; ctx.font = "12px sans-serif"; ctx.textAlign = "center"; ctx.fillText("SWIPE LEFT OR RIGHT TO MOVE", canvas.width / 2, canvas.height - 37);
}
function drawPlayerFallback() {
  ctx.fillStyle = "#176b9b"; ctx.strokeStyle = "#8cfaff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -28); ctx.lineTo(25, 4); ctx.lineTo(20, 18); ctx.lineTo(8, 12); ctx.lineTo(5, 23); ctx.lineTo(-5, 23); ctx.lineTo(-8, 12); ctx.lineTo(-20, 18); ctx.lineTo(-25, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#d8fbff"; ctx.beginPath(); ctx.moveTo(0, -23); ctx.lineTo(5, -10); ctx.lineTo(4, 13); ctx.lineTo(0, 19); ctx.lineTo(-4, 13); ctx.lineTo(-5, -10); ctx.closePath(); ctx.fill();
}
function drawPlayer() {
  if (!playerVisible) return;
  ctx.save(); ctx.translate(player.x, player.y);
  if (playerFlashTimer > 0) ctx.globalAlpha = 0.35;
  if (playerImage.complete && playerImage.naturalWidth) ctx.drawImage(playerImage, -player.width / 2, -player.height / 2, player.width, player.height); else drawPlayerFallback();
  ctx.restore(); ctx.globalAlpha = 1;
}
function drawBullets() {
  for (const shot of bullets) { ctx.fillStyle = "#69efff"; ctx.fillRect(shot.x - shot.width / 2, shot.y - shot.height / 2, shot.width, shot.height); }
  for (const shot of enemyBullets) { ctx.fillStyle = "#ff5577"; ctx.fillRect(shot.x - shot.width / 2, shot.y - shot.height / 2, shot.width, shot.height); }
}
function drawEnemy(enemy) {
  ctx.save(); ctx.translate(enemy.x, enemy.y); ctx.fillStyle = "#52216f"; ctx.strokeStyle = "#df6bff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, enemy.height / 2); ctx.lineTo(-enemy.width / 2, -enemy.height / 2); ctx.lineTo(0, -enemy.height / 4); ctx.lineTo(enemy.width / 2, -enemy.height / 2); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#ff5577"; ctx.fillRect(-3, -4, 6, 8); ctx.restore();
}
function drawBoss() {
  if (!boss) return;
  const image = getBossImage();
  if (image && image.complete && image.naturalWidth) ctx.drawImage(image, boss.x - boss.width / 2, boss.y - boss.height / 2, boss.width, boss.height);
  else { ctx.fillStyle = "#52216f"; ctx.strokeStyle = "#df6bff"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(boss.x, boss.y + boss.height / 2); ctx.lineTo(boss.x - boss.width / 2, boss.y - boss.height / 3); ctx.lineTo(boss.x - boss.width / 3, boss.y - boss.height / 2); ctx.lineTo(boss.x + boss.width / 3, boss.y - boss.height / 2); ctx.lineTo(boss.x + boss.width / 2, boss.y - boss.height / 3); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  const ratio = Math.max(0, boss.health / boss.maxHealth); ctx.fillStyle = "#35152e"; ctx.fillRect(boss.x - 80, boss.y + boss.height / 2 + 10, 160, 8); ctx.fillStyle = "#ff5577"; ctx.fillRect(boss.x - 80, boss.y + boss.height / 2 + 10, 160 * ratio, 8);
  ctx.fillStyle = "#dffcff"; ctx.font = "12px sans-serif"; ctx.textAlign = "center"; ctx.fillText("BOSS PHASE " + boss.phase, boss.x, boss.y - boss.height / 2 - 12);
}
function drawEffects() {
  for (const p of explosions) { ctx.globalAlpha = p.life / p.maxLife; ctx.fillStyle = "#f8f871"; ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size); }
  ctx.globalAlpha = 1;
}
function drawPowerUps() {
  for (const p of powerUps) { ctx.fillStyle = p.type === "life" ? "#ff5577" : "#69efff"; ctx.beginPath(); ctx.arc(p.x, p.y, 10, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#15264b"; ctx.fillText(p.type === "life" ? "+" : "W", p.x, p.y + 4); }
}
function drawPauseButton() {
  ctx.fillStyle = "rgba(21, 38, 75, 0.9)"; ctx.strokeStyle = "#69efff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(44, 44, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#dffcff";
  if (paused) { ctx.beginPath(); ctx.moveTo(39, 32); ctx.lineTo(58, 44); ctx.lineTo(39, 56); ctx.closePath(); ctx.fill(); } else { ctx.fillRect(35, 33, 7, 22); ctx.fillRect(47, 33, 7, 22); }
}
function drawOverlay() {
  ctx.fillStyle = "rgba(3, 5, 13, 0.78)"; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.textAlign = "center"; ctx.textBaseline = "middle";
  if (gameState === "start") { ctx.fillStyle = "#dffcff"; ctx.font = "bold 38px sans-serif"; ctx.fillText("SPACE SHOOTER", canvas.width / 2, 260); ctx.fillStyle = "#69efff"; ctx.font = "22px sans-serif"; ctx.fillText("TAP TO START", canvas.width / 2, 330); }
  if (gameState === "gameover" || gameState === "victory") { ctx.fillStyle = gameState === "victory" ? "#f8f871" : "#ff5577"; ctx.font = "bold 38px sans-serif"; ctx.fillText(gameState === "victory" ? "VICTORY!" : "GAME OVER", canvas.width / 2, 260); ctx.fillStyle = "#dffcff"; ctx.font = "22px sans-serif"; ctx.fillText("Score: " + score, canvas.width / 2, 315); ctx.fillText("Best: " + bestScore, canvas.width / 2, 350); ctx.fillStyle = "#69efff"; ctx.fillText("TAP TO RESTART", canvas.width / 2, 405); }
}
function drawPauseOverlay() { ctx.fillStyle = "rgba(3, 5, 13, 0.72)"; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.fillStyle = "#dffcff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = "bold 38px sans-serif"; ctx.fillText("PAUSED", canvas.width / 2, 300); ctx.fillStyle = "#69efff"; ctx.font = "22px sans-serif"; ctx.fillText("Tap to resume", canvas.width / 2, 350); }
window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (event.key === "Escape" || key === "p") togglePause();
  if (event.key === "ArrowLeft" || key === "a") { keys.left = true; event.preventDefault(); }
  if (event.key === "ArrowRight" || key === "d") { keys.right = true; event.preventDefault(); }
  if (event.key === "Enter" || event.key === " ") { event.preventDefault(); if (gameState !== "playing") startGame(); }
});
window.addEventListener("keyup", (event) => {
  const key = event.key.toLowerCase();
  if (event.key === "ArrowLeft" || key === "a") keys.left = false;
  if (event.key === "ArrowRight" || key === "d") keys.right = false;
});
canvas.addEventListener("pointerdown", (event) => {
  const bounds = canvas.getBoundingClientRect(); const scaleX = canvas.width / bounds.width; const scaleY = canvas.height / bounds.height;
  const x = (event.clientX - bounds.left) * scaleX; const y = (event.clientY - bounds.top) * scaleY;
  if (gameState !== "playing") { startGame(); return; }
  if (x >= 18 && x <= 70 && y >= 18 && y <= 70) { togglePause(); return; }
  if (paused) { togglePause(); return; }
  activePointerId = event.pointerId; canvas.setPointerCapture(event.pointerId); movePlayerToPointer(event);
});
canvas.addEventListener("pointermove", (event) => { if (gameState === "playing" && !paused && event.pointerId === activePointerId) movePlayerToPointer(event); });
function stopPointerControl(event) { if (event.pointerId === activePointerId) activePointerId = null; }
canvas.addEventListener("pointerup", stopPointerControl); canvas.addEventListener("pointercancel", stopPointerControl); canvas.addEventListener("lostpointercapture", stopPointerControl);
function gameLoop(time) {
  let deltaTime = lastTime ? Math.min((time - lastTime) / 1000, 0.04) : 0; lastTime = time;
  if (gameState === "playing" && !paused) {
    updatePlayer(deltaTime); updateProjectiles(bullets, deltaTime, -1); updateProjectiles(enemyBullets, deltaTime, 1); updateEnemies(deltaTime); updatePowerUps(deltaTime); updateEffects(deltaTime);
    if (level >= 5 && level % 5 === 0 && bossSpawnedForLevel !== level) { bossSpawnedForLevel = level; createBoss(); }
    updateBoss(deltaTime); checkCollisions();
    shotTimer -= deltaTime; if (shotTimer <= 0 && gameState === "playing") { firePlayerShot(); shotTimer = 0.28; }
  } else { updateEffects(deltaTime); }
  drawBackground(); drawBullets(); enemies.forEach(drawEnemy); drawBoss(); drawEffects(); drawPowerUps(); drawPlayer();
  if (gameState !== "playing") drawOverlay();
  if (gameState === "playing") drawPauseButton();
  if (paused) drawPauseOverlay();
  requestAnimationFrame(gameLoop);
}
updateHud();
requestAnimationFrame(gameLoop);
