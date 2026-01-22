export function calculateVelocity(distance, angleDeg) {
  const g = 9.81;
  const angle = angleDeg * Math.PI / 180;
  if (Math.sin(2 * angle) <= 0) return 0;
  return Math.sqrt((distance * g) / Math.sin(2 * angle));
}

export function generateTrajectory({
  startX,
  startY,
  velocity,
  angleDeg,
  scale = 35,
  g = 9.81,
  steps = 70
}) {
  const angle = angleDeg * Math.PI / 180;
  const points = [];

  for (let i = 0; i < steps; i++) {
    const t = i * 0.1;
    const x = velocity * Math.cos(angle) * t;
    const y = velocity * Math.sin(angle) * t - 0.5 * g * t * t;
    if (y < 0) break;

    points.push({
      x: startX + x * scale,
      y: startY - y * scale
    });
  }
  return points;
}
