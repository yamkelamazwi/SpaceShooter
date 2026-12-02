// Draw the player directly on the canvas instead of using an image sprite.
playerImage.src = "";

drawPlayer = function () {
  if (!playerVisible) {
    return;
  }

  ctx.save();
  ctx.translate(player.x, player.y);

  if (playerFlashTimer > 0) {
    ctx.globalAlpha = 0.35;
  }

  const engineGlow = ctx.createRadialGradient(0, 20, 2, 0, 20, 19);
  engineGlow.addColorStop(0, "rgba(82, 255, 246, 0.9)");
  engineGlow.addColorStop(1, "rgba(82, 255, 246, 0)");
  ctx.fillStyle = engineGlow;
  ctx.beginPath();
  ctx.ellipse(0, 20, 15, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  // Broad swept wings and cyan trim give the player's ship a distinct silhouette.
  ctx.fillStyle = "#176b9b";
  ctx.strokeStyle = "#8cfaff";
  ctx.lineWidth = 2;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.lineTo(8, -14);
  ctx.lineTo(25, 4);
  ctx.lineTo(20, 18);
  ctx.lineTo(8, 12);
  ctx.lineTo(5, 23);
  ctx.lineTo(-5, 23);
  ctx.lineTo(-8, 12);
  ctx.lineTo(-20, 18);
  ctx.lineTo(-25, 4);
  ctx.lineTo(-8, -14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#57d9ef";
  ctx.beginPath();
  ctx.moveTo(-10, -5);
  ctx.lineTo(-20, 5);
  ctx.lineTo(-15, 11);
  ctx.lineTo(-8, 7);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(10, -5);
  ctx.lineTo(20, 5);
  ctx.lineTo(15, 11);
  ctx.lineTo(8, 7);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#d8fbff";
  ctx.beginPath();
  ctx.moveTo(0, -23);
  ctx.lineTo(5, -10);
  ctx.lineTo(4, 13);
  ctx.lineTo(0, 19);
  ctx.lineTo(-4, 13);
  ctx.lineTo(-5, -10);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#087cae";
  ctx.beginPath();
  ctx.ellipse(0, -7, 3, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#15264b";
  ctx.fillRect(-9, 13, 6, 8);
  ctx.fillRect(3, 13, 6, 8);

  ctx.fillStyle = "#f8f871";
  ctx.beginPath();
  ctx.moveTo(-8, 20);
  ctx.lineTo(-6, 30);
  ctx.lineTo(-3, 20);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(3, 20);
  ctx.lineTo(6, 30);
  ctx.lineTo(8, 20);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
};

// Touch controls use a relative drag: touching the screen does not teleport the ship.
let touchPointerId = null;
let touchAnchorX = 0;
let touchAnchorPlayerX = 0;
let touchTargetX = player.x;

const updatePlayerWithKeyboardInput = updatePlayer;
updatePlayer = function (deltaTime) {
  if (touchPointerId === null) {
    updatePlayerWithKeyboardInput(deltaTime);
    touchTargetX = player.x;
    return;
  }

  // Ease toward the drag target to make movement feel smooth on phones.
  const easing = 1 - Math.exp(-14 * deltaTime);
  player.x += (touchTargetX - player.x) * easing;
};

movePlayerToPointer = function (event) {
  const bounds = canvas.getBoundingClientRect();
  const scaleX = canvas.width / bounds.width;
  const pointerX = (event.clientX - bounds.left) * scaleX;

  // The first call is from pointerdown; anchor the gesture without moving the ship.
  if (touchPointerId !== event.pointerId) {
    touchPointerId = event.pointerId;
    touchAnchorX = pointerX;
    touchAnchorPlayerX = player.x;
    touchTargetX = player.x;
    return;
  }

  const halfWidth = player.width / 2;
  touchTargetX = Math.max(
    halfWidth,
    Math.min(canvas.width - halfWidth, touchAnchorPlayerX + pointerX - touchAnchorX)
  );
};

function releaseTouchControl(event) {
  if (event.pointerId === touchPointerId) {
    touchPointerId = null;
    touchTargetX = player.x;
  }
}

canvas.addEventListener("pointerup", releaseTouchControl);
canvas.addEventListener("pointercancel", releaseTouchControl);
canvas.addEventListener("lostpointercapture", releaseTouchControl);
