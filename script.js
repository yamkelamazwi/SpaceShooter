          const healthRatio = boss.health / boss.maxHealth;
          const tier = level >= 25 ? 5 : level >= 20 ? 4 : level >= 15 ? 3 : level >= 10 ? 2 : 1;

          if (healthRatio < 0.34) {
            boss.attackPattern = "rage";
          } else if (healthRatio < 0.67) {
            boss.attackPattern = tier >= 3 ? "fan" : "spread";
          } else {
            boss.attackPattern = tier >= 4 ? "zigzag" : "single";
          }

          boss.phaseTransitionTimer = boss.phaseTransitionTimer - deltaTime;
          boss.shotTimer = boss.shotTimer - deltaTime;

          if (boss.shotTimer <= 0) {
            const x = boss.x;
            const y = boss.y + boss.height / 2;
            const speed = 220 + tier * 12;

            if (boss.attackPattern === "single") {
              enemyBullets.push({ x: x, y: y, width: 6, height: 12, speed: speed });
              boss.shotTimer = 1.2;
            } else if (boss.attackPattern === "spread") {
              [-24, 0, 24].forEach((offset) => {
                enemyBullets.push({ x: x + offset, y: y, width: 6, height: 12, speed: speed });
              });
              boss.shotTimer = 1.35;
            } else if (boss.attackPattern === "fan") {
              [-42, -21, 0, 21, 42].forEach((offset) => {
                enemyBullets.push({ x: x + offset, y: y, width: 6, height: 12, speed: speed });
              });
              boss.shotTimer = 1.5;
            } else if (boss.attackPattern === "zigzag") {
              [-32, 32].forEach((offset) => {
                enemyBullets.push({ x: x + offset, y: y, width: 7, height: 14, speed: speed + 20 });
              });
              boss.shotTimer = 0.85;
            } else {
              [-55, -35, -18, 0, 18, 35, 55].forEach((offset) => {
                enemyBullets.push({ x: x + offset, y: y, width: 7, height: 14, speed: speed + 35 });
              });
              boss.shotTimer = 1.7;
            }
          }
