const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const ui = {
  score: document.getElementById("score"),
  best: document.getElementById("best-score"),
  level: document.getElementById("level"),
  lives: document.getElementById("lives"),
  weapon: document.getElementById("weapon")
};

let paused = true;
let gameOver = false;
let level = 1;
let lives = 3;
let score = 0;
let weaponLevel = 1;
let lastTime = 0;

let bestScore = Number(
  localStorage.getItem("spaceShooterBestScore") || 0
);
