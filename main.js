import { loadModel, detectObjects } from "./cv/detector.js";
import { calculateVelocity, generateTrajectory } from "./physics/projectile.js";

const video = document.getElementById("camera");
const canvas = document.getElementById("overlay");
const ctx = canvas.getContext("2d");

// CONFIG
const REAL_OBJECT_HEIGHT_CM = 20;
const FOCAL_LENGTH = 500;
const SHOOT_ANGLE = 45;

async function startCamera() {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: "environment" },
    audio: false
  });
  video.srcObject = stream;

  await new Promise(r => (video.onloadedmetadata = r));
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
}

function estimateDistance(realHeightCm, focal, pixelHeight) {
  return (realHeightCm * focal) / pixelHeight / 100;
}

/* ===== HUD DRAWING ===== */

function drawCrosshair() {
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;

  ctx.strokeStyle = "red";
  ctx.lineWidth = 1;

  ctx.beginPath();
  ctx.moveTo(cx - 18, cy);
  ctx.lineTo(cx + 18, cy);
  ctx.moveTo(cx, cy - 18);
  ctx.lineTo(cx, cy + 18);
  ctx.stroke();
}

function drawHUDText({ target, distance, velocity }) {
  ctx.font = "14px monospace";
  ctx.fillStyle = "lime";
  ctx.textBaseline = "top";

  const lines = [
    "SYSTEM: ONLINE",
    `TARGET: ${target || "NONE"}`,
    `DIST: ${distance ? distance.toFixed(2) + " m" : "-"}`,
    `VEL: ${velocity ? velocity.toFixed(2) + " m/s" : "-"}`,
    `ANGLE: ${SHOOT_ANGLE} deg`
  ];

  let y = 10;
  for (const line of lines) {
    ctx.fillText(line, 10, y);
    y += 16;
  }
}

function drawTargetBox(pred, distance) {
  const [x, y, w, h] = pred.bbox;

  ctx.strokeStyle = "lime";
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);

  ctx.font = "12px monospace";
  ctx.fillStyle = "lime";
  ctx.fillText(
    `${pred.class.toUpperCase()} | ${distance.toFixed(2)}m`,
    x,
    y - 14
  );
}

function drawTrajectory(points) {
  if (points.length < 2) return;

  ctx.strokeStyle = "cyan";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (const p of points) ctx.lineTo(p.x, p.y);
  ctx.stroke();

  const impact = points[points.length - 1];
  ctx.fillStyle = "yellow";
  ctx.beginPath();
  ctx.arc(impact.x, impact.y, 5, 0, Math.PI * 2);
  ctx.fill();
}

/* ===== MAIN LOOP ===== */

async function loop() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  drawCrosshair();

  const predictions = await detectObjects(video);

  if (predictions.length > 0) {
    const p = predictions[0];
    const pixelHeight = p.bbox[3];
    const distance = estimateDistance(
      REAL_OBJECT_HEIGHT_CM,
      FOCAL_LENGTH,
      pixelHeight
    );

    const velocity = calculateVelocity(distance, SHOOT_ANGLE);

    drawTargetBox(p, distance);

    const trajectory = generateTrajectory({
      startX: canvas.width / 2,
      startY: canvas.height * 0.8,
      velocity,
      angleDeg: SHOOT_ANGLE
    });

    drawTrajectory(trajectory);
    drawHUDText({
      target: p.class,
      distance,
      velocity
    });
  } else {
    drawHUDText({});
  }

  requestAnimationFrame(loop);
}

(async function init() {
  await startCamera();
  await loadModel();
  loop();
})();
