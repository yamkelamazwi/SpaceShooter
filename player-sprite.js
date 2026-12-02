// Draw the player directly on the canvas instead of using an image sprite.
playerImage.src = "";

// Keep the ship above a dedicated touch-control strip at the bottom of the canvas.
player.y = canvas.height - 110;
const touchControlHeight = 80;

const drawCanvasPlayer = function () {
  if (!playerVisible) {
    return;
  }

  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = "rgba(12, 35, 67, 0.55)";
  ctx.fillRect(0, canvas.height - touchControlHeight, canvas.width, touchControlHeight);
  ctx.strokeStyle = "rgba(105, 239, 255, 0.28)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(18, canvas.height - touchControlHeight);
  ctx.lineTo(canvas.width - 18, canvas.height - touchControlHeight);
  ctx.stroke();
  ctx.fillStyle = "rgba(180, 236, 255, 0.58)";
  ctx.font = "12px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("SWIPE LEFT  31  RIGHT TO MOVE", canvas.width / 2, canvas.height - touchControlHeight / 2);
  ctx.restore();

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

drawPlayer = drawCanvasPlayer;

// Touch control is a relative drag that starts only in the reserved strip below the ship.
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

  const easing = 1 - Math.exp(-14 * deltaTime);
  player.x += (touchTargetX - player.x) * easing;
};

movePlayerToPointer = function (event) {
  const bounds = canvas.getBoundingClientRect();
  const scaleX = canvas.width / bounds.width;
  const scaleY = canvas.height / bounds.height;
  const pointerX = (event.clientX - bounds.left) * scaleX;
  const pointerY = (event.clientY - bounds.top) * scaleY;

  if (touchPointerId !== event.pointerId) {
    // Ignore touches outside the bottom strip and never jump on touch-down.
    if (pointerY < canvas.height - touchControlHeight) {
      return;
    }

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
