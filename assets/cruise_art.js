export class CruiseRenderer {
  constructor() {
    this.scrollX = 0;
    this.particles = [];
    this.lastTime = 0;
  }

  initParticles() {
    this.particles = Array.from({ length: 42 }, () => ({
      x: Math.random(),
      y: Math.random(),
      s: 1 + Math.random() * 2.2,
      vx: -0.25 - Math.random() * 0.4,
      vy: 0.1 + Math.random() * 0.35
    }));
  }

  drawCruiseFrame(canvas, ts, viewModel) {
    if (!canvas || !viewModel) return;
    if (this.particles.length === 0) this.initParticles();

    const ctx = canvas.getContext("2d");
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(300, Math.floor(rect.width));
    const h = Math.max(160, Math.floor(rect.height));
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const dt = Math.min(0.05, (ts - (this.lastTime || ts)) / 1000);
    this.lastTime = ts;

    const { zoneId, palette, timeTicks, moving, chassisId, landmarkAreasRemaining } = viewModel;
    const speed = moving ? (chassisId === "rusty_tricycle" ? 55 : 130) : 0;
    this.scrollX = (this.scrollX + speed * dt) % 1200;

    // Sky
    const hour = timeTicks % 24;
    const isNight = hour < 6 || hour >= 19;
    const grad = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    grad.addColorStop(0, isNight ? palette.skyNightTop : palette.skyDayTop);
    grad.addColorStop(1, isNight ? palette.skyNightBot : palette.skyDayBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Sun / Moon disc
    ctx.fillStyle = isNight ? "rgba(224,232,240,0.45)" : "rgba(246,214,154,0.55)";
    ctx.beginPath();
    ctx.arc(w * 0.82, h * 0.22, 18, 0, Math.PI * 2);
    ctx.fill();

    // Distant parallax ridges
    ctx.fillStyle = palette.horizon;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.68);
    for (let x = 0; x <= w + 60; x += 60) {
      const worldX = x + this.scrollX * 0.18;
      const ridgeY = h * 0.56 + Math.sin(worldX * 0.011) * 18 + Math.cos(worldX * 0.025) * 9;
      ctx.lineTo(x, ridgeY);
    }
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Emerging Landmark silhouette on horizon when <= 3 areas away
    if (typeof landmarkAreasRemaining === "number" && landmarkAreasRemaining <= 3) {
      const lmX = w * 0.72 - (3 - landmarkAreasRemaining) * 28;
      ctx.fillStyle = "rgba(78, 143, 166, 0.55)";
      ctx.fillRect(lmX, h * 0.42, 46, h * 0.26);
      ctx.fillRect(lmX + 12, h * 0.34, 22, h * 0.08);
    }

    // Midground biome props across all 7 themes
    this.drawMidgroundProps(ctx, zoneId, palette, w, h);

    // Roadbed
    const roadY = h * 0.69;
    ctx.fillStyle = palette.road;
    ctx.fillRect(0, roadY, w, h - roadY);
    ctx.fillStyle = palette.stripe;
    for (let i = 0; i < 12; i++) {
      const dx = ((i * 110 - this.scrollX) % (w + 110) + (w + 110)) % (w + 110) - 55;
      ctx.fillRect(dx, roadY + (h - roadY) * 0.42, 46, 4);
    }

    // Player Vehicle Silhouette
    const bob = moving ? Math.sin(ts * 0.015) * 1.6 : 0;
    const vx = w * 0.24;
    const vy = roadY + 10 + bob;
    this.drawVehicle(ctx, chassisId, vx, vy, isNight);

    // Weather particles (anomalous alien frontier motes drift upward)
    const upDir = zoneId === "alien_frontier" ? -1 : 1;
    ctx.fillStyle = palette.particle;
    for (const p of this.particles) {
      p.x = (p.x + (p.vx * (moving ? 1.5 : 0.7)) * dt + 1) % 1;
      p.y = (p.y + (p.vy * upDir) * dt + 1) % 1;
      ctx.fillRect(p.x * w, p.y * h, p.s, p.s);
    }
  }

  drawMidgroundProps(ctx, zoneId, palette, w, h) {
    ctx.fillStyle = palette.mid;
    const py = h * 0.68;
    for (let i = 0; i < 8; i++) {
      const px = ((i * 150 - this.scrollX * 0.45) % (w + 160) + (w + 160)) % (w + 160) - 80;
      if (zoneId === "frosted_over") {
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + 14, py - 44);
        ctx.lineTo(px + 28, py);
        ctx.fill();
      } else if (zoneId === "fungal_overgrowth") {
        ctx.fillRect(px + 10, py - 32, 7, 32);
        ctx.beginPath();
        ctx.ellipse(px + 14, py - 32, 22, 9, 0, Math.PI, 0);
        ctx.fill();
      } else if (zoneId === "infested_ruins") {
        ctx.fillRect(px, py - 38, 22, 38);
        ctx.fillRect(px + 24, py - 24, 14, 24);
        ctx.fillRect(px + 8, py - 46, 3, 8);
      } else if (zoneId === "cultist_territories") {
        ctx.beginPath();
        ctx.moveTo(px + 4, py);
        ctx.lineTo(px + 14, py - 36);
        ctx.lineTo(px + 24, py);
        ctx.fill();
        ctx.fillRect(px + 30, py - 28, 3, 28);
      } else if (zoneId === "alien_frontier") {
        ctx.fillRect(px + 12, py - 34, 8, 22);
        ctx.beginPath();
        ctx.moveTo(px + 16, py - 52);
        ctx.lineTo(px + 24, py - 38);
        ctx.lineTo(px + 8, py - 38);
        ctx.fill();
      } else if (zoneId === "alien_occupation") {
        ctx.fillRect(px + 10, py - 46, 8, 46);
        ctx.fillStyle = palette.stripe;
        ctx.fillRect(px + 8, py - 44, 12, 4);
        ctx.fillStyle = palette.mid;
      } else {
        // wild_west
        ctx.fillRect(px + 9, py - 34, 7, 34);
        ctx.fillRect(px + 2, py - 24, 9, 5);
        ctx.fillRect(px + 16, py - 28, 9, 5);
      }
    }
  }

  drawVehicle(ctx, chassisId, x, y, isNight) {
    ctx.save();
    if (chassisId === "rusty_tricycle") {
      ctx.strokeStyle = "#a67553";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x - 16, y, 10, 0, Math.PI * 2);
      ctx.arc(x + 18, y + 1, 9, 0, Math.PI * 2);
      ctx.moveTo(x - 16, y);
      ctx.lineTo(x + 2, y - 14);
      ctx.lineTo(x + 18, y + 1);
      ctx.stroke();
      ctx.fillStyle = "#c9bca8";
      ctx.fillRect(x - 4, y - 28, 9, 14);
      ctx.beginPath();
      ctx.arc(x + 1, y - 33, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (chassisId === "delivery_moped") {
      ctx.fillStyle = "#3f6573";
      ctx.fillRect(x - 24, y - 22, 42, 16);
      ctx.fillStyle = "#5f707a";
      ctx.fillRect(x - 26, y - 34, 22, 12);
      ctx.strokeStyle = "#c79d4b";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 4, y - 22);
      ctx.lineTo(x + 8, y - 40);
      ctx.lineTo(x + 24, y - 32);
      ctx.stroke();
      ctx.fillStyle = "#121417";
      ctx.beginPath();
      ctx.arc(x - 16, y + 2, 9, 0, Math.PI * 2);
      ctx.arc(x + 18, y + 2, 9, 0, Math.PI * 2);
      ctx.fill();
      if (isNight) {
        ctx.fillStyle = "rgba(244, 214, 130, 0.24)";
        ctx.beginPath();
        ctx.moveTo(x + 22, y - 16);
        ctx.lineTo(x + 150, y - 35);
        ctx.lineTo(x + 150, y + 12);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      ctx.fillStyle = "#6c7673";
      ctx.fillRect(x - 52, y - 44, 102, 38);
      ctx.fillStyle = "#485258";
      ctx.fillRect(x + 26, y - 34, 28, 28);
      ctx.fillStyle = "#eab863";
      ctx.fillRect(x - 36, y - 34, 22, 14);
      ctx.fillRect(x - 4, y - 34, 18, 14);
      ctx.fillStyle = "#121417";
      ctx.beginPath();
      ctx.arc(x - 32, y + 2, 11, 0, Math.PI * 2);
      ctx.arc(x + 32, y + 2, 11, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function createCruiseRenderer() {
  return new CruiseRenderer();
}
