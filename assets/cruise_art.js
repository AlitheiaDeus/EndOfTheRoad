// Smooth, zero-popping Canvas 2D road-cruise renderer with layered vehicles,
// live animated player rider/driver, equipment layers, and sliding convoy camera.
// Zero imports from src/ (strict asset layer isolation).

function wrap(val, span) {
  return ((val % span) + span) % span;
}

export class CruiseRenderer {
  constructor() {
    this.worldDist = 0;
    this.particles = [];
    this.exhaust = [];
    this.lastTime = 0;
    this.cameraPan = 0; // 0 = centered action, 1 = shifted left for convoy/event
  }

  initParticles() {
    this.particles = Array.from({ length: 42 }, () => ({
      x: Math.random(),
      y: Math.random(),
      s: 1.4 + Math.random() * 2.4,
      vx: -0.22 - Math.random() * 0.45,
      vy: 0.08 + Math.random() * 0.3
    }));
  }

  drawCruiseFrame(canvas, ts, viewModel) {
    if (!canvas || !viewModel) return;
    if (this.particles.length === 0) this.initParticles();

    const ctx = canvas.getContext("2d");
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(320, Math.floor(rect.width));
    const h = Math.max(180, Math.floor(rect.height));
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const dt = Math.min(0.05, Math.max(0.001, (ts - (this.lastTime || ts)) / 1000));
    this.lastTime = ts;

    const {
      zoneId = "permafrost",
      palette,
      timeMinutes = 480,
      moving = true,
      chassisId = "delivery_moped",
      integrityRatio = 1,
      mounts = [],
      gear = {},
      injured = false,
      fatigued = false,
      landmarkAreasRemaining = null,
      convoyPresent = false
    } = viewModel;

    const baseSpeed = chassisId === "rusty_tricycle" ? 68 : chassisId === "live_in_rv" ? 138 : 155;
    const speed = moving ? baseSpeed : 0;
    this.worldDist += speed * dt;

    const targetPan = convoyPresent ? 1 : 0;
    this.cameraPan += (targetPan - this.cameraPan) * Math.min(1, dt * 5.2);

    const hour = Math.floor((timeMinutes % 1440) / 60);
    const isNight = hour < 6 || hour >= 19;

    // 1. Sky gradient
    const skyH = h * 0.72;
    const grad = ctx.createLinearGradient(0, 0, 0, skyH);
    grad.addColorStop(0, isNight ? palette.skyNightTop : palette.skyDayTop);
    grad.addColorStop(1, isNight ? palette.skyNightBot : palette.skyDayBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Stars at night
    if (isNight) {
      ctx.fillStyle = "rgba(238, 248, 252, 0.45)";
      for (let i = 0; i < 28; i++) {
        const sx = wrap(i * 97.3 - this.worldDist * 0.015, w);
        const sy = (i * 37.1) % (h * 0.42);
        const tw = 1 + ((i % 3) * 0.5);
        ctx.fillRect(sx, sy, tw, tw);
      }
    }

    // Sun / Moon disc with soft atmospheric halo
    const orbX = w * 0.78 - this.cameraPan * 40;
    const orbY = h * 0.22;
    const halo = ctx.createRadialGradient(orbX, orbY, 4, orbX, orbY, 48);
    halo.addColorStop(0, isNight ? "rgba(220,234,248,0.52)" : "rgba(255,238,200,0.68)");
    halo.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(orbX, orbY, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isNight ? "rgba(232,242,250,0.8)" : "rgba(255,244,214,0.9)";
    ctx.beginPath();
    ctx.arc(orbX, orbY, 15, 0, Math.PI * 2);
    ctx.fill();

    // 2. Far continuous mountain/ridge skyline (zero wrap jump)
    const ridgeYBase = h * 0.57;
    ctx.fillStyle = palette.horizon;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.72);
    const farShift = this.worldDist * 0.14;
    for (let x = 0; x <= w + 24; x += 24) {
      const wx = x + farShift;
      const ry = ridgeYBase + Math.sin(wx * 0.008) * 20 + Math.cos(wx * 0.019) * 10 + Math.sin(wx * 0.003) * 8;
      ctx.lineTo(x, ry);
    }
    ctx.lineTo(w, h * 0.72);
    ctx.closePath();
    ctx.fill();

    // Emerging Landmark silhouette on horizon when <= 3 areas away
    if (typeof landmarkAreasRemaining === "number" && landmarkAreasRemaining <= 3) {
      const lmX = w * 0.68 - (3 - landmarkAreasRemaining) * 32;
      ctx.save();
      ctx.fillStyle = palette.mid;
      ctx.globalAlpha = 0.75;
      ctx.fillRect(lmX, h * 0.36, 42, h * 0.34);
      ctx.fillRect(lmX + 12, h * 0.26, 18, h * 0.12);
      ctx.fillStyle = palette.stripe;
      ctx.beginPath();
      ctx.arc(lmX + 21, h * 0.25, 3 + Math.sin(ts * 0.006) * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. Midground biome props (seamless spacing wrap)
    this.drawMidgroundProps(ctx, zoneId, palette, w, h);

    // 4. Roadside telegraph/milepost poles
    const roadY = h * 0.68;
    this.drawRoadsidePoles(ctx, palette, w, roadY);

    // 5. Roadbed + shoulder + seamless dashed center line
    ctx.fillStyle = palette.mid;
    ctx.fillRect(0, roadY - 4, w, 6);
    ctx.fillStyle = palette.road;
    ctx.fillRect(0, roadY, w, h - roadY);

    // Subtle asphalt texture strips
    ctx.fillStyle = "rgba(0,0,0,0.12)";
    ctx.fillRect(0, roadY + (h - roadY) * 0.72, w, h - roadY);

    const dashSpan = 96;
    const dashOffset = wrap(this.worldDist, dashSpan);
    ctx.fillStyle = palette.stripe;
    for (let x = -dashOffset; x < w + dashSpan; x += dashSpan) {
      ctx.fillRect(x, roadY + (h - roadY) * 0.44, 44, 4);
    }

    // 6. Exhaust & dust puffs behind vehicle
    const playerX = w * (0.46 - this.cameraPan * 0.18);
    const bob = moving ? Math.sin(ts * 0.014) * 1.8 : Math.sin(ts * 0.003) * 0.5;
    const playerY = roadY + (h - roadY) * 0.42 + bob;

    if (moving && (chassisId !== "rusty_tricycle" || integrityRatio < 0.45)) {
      if (Math.random() < 0.38) {
        this.exhaust.push({
          x: playerX - (chassisId === "live_in_rv" ? 56 : 30),
          y: playerY - (integrityRatio < 0.45 ? 18 : 2),
          r: 3 + Math.random() * 3,
          a: integrityRatio < 0.45 ? 0.55 : 0.28,
          dark: integrityRatio < 0.45
        });
      }
    }
    for (let i = this.exhaust.length - 1; i >= 0; i--) {
      const e = this.exhaust[i];
      e.x -= (speed * 0.65 + 24) * dt;
      e.y -= 18 * dt;
      e.r += 10 * dt;
      e.a -= 0.55 * dt;
      if (e.a <= 0) {
        this.exhaust.splice(i, 1);
      } else {
        ctx.fillStyle = e.dark ? `rgba(38,32,30,${e.a.toFixed(2)})` : `rgba(220,224,228,${e.a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 7. Layered Player Vehicle + Animated Player Rider/Driver
    this.drawLayeredVehicleAndPlayer(ctx, {
      chassisId,
      x: playerX,
      y: playerY,
      isNight,
      moving,
      ts,
      integrityRatio,
      mounts,
      gear,
      injured,
      fatigued
    });

    // 8. Sliding Convoy / Road Event Rig on right when cameraPan > 0.03
    if (this.cameraPan > 0.03) {
      const convoyX = w + 120 - this.cameraPan * (w * 0.28 + 120);
      const convoyY = roadY + (h - roadY) * 0.34 + (moving ? Math.sin(ts * 0.013 + 1.2) * 1.4 : 0);
      this.drawConvoyTruck(ctx, convoyX, convoyY, isNight, palette);
    }

    // 9. Weather particles (Frontier motes drift upward; Storm draws angled rain streaks)
    const upDir = zoneId === "frontier" ? -1 : 1;
    const isStorm = zoneId === "storm";
    ctx.fillStyle = palette.particle;
    ctx.strokeStyle = palette.particle;
    ctx.lineWidth = 1.4;
    for (const p of this.particles) {
      p.x = wrap(p.x + p.vx * (isStorm ? 2.4 : moving ? 1.4 : 0.5) * dt, 1);
      p.y = wrap(p.y + p.vy * (isStorm ? 2.8 : 1) * upDir * dt, 1);
      if (isStorm) {
        ctx.beginPath();
        ctx.moveTo(p.x * w, p.y * h);
        ctx.lineTo(p.x * w - 6, p.y * h + 11);
        ctx.stroke();
      } else {
        ctx.fillRect(p.x * w, p.y * h, p.s, p.s);
      }
    }
  }

  drawRoadsidePoles(ctx, palette, w, roadY) {
    const span = 220;
    const offset = wrap(this.worldDist * 0.72, span);
    ctx.strokeStyle = palette.mid;
    ctx.lineWidth = 2;
    let prevX = null;
    for (let x = -offset; x < w + span; x += span) {
      ctx.beginPath();
      ctx.moveTo(x, roadY);
      ctx.lineTo(x, roadY - 42);
      ctx.moveTo(x - 7, roadY - 36);
      ctx.lineTo(x + 7, roadY - 36);
      ctx.stroke();
      if (prevX !== null) {
        ctx.beginPath();
        ctx.strokeStyle = "rgba(0,0,0,0.22)";
        ctx.lineWidth = 1;
        ctx.moveTo(prevX, roadY - 36);
        ctx.quadraticCurveTo((prevX + x) * 0.5, roadY - 24, x, roadY - 36);
        ctx.stroke();
        ctx.strokeStyle = palette.mid;
        ctx.lineWidth = 2;
      }
      prevX = x;
    }
  }

  drawMidgroundProps(ctx, zoneId, palette, w, h) {
    const py = h * 0.68;
    const span = 160;
    const offset = wrap(this.worldDist * 0.42, span);
    ctx.fillStyle = palette.mid;

    for (let x = -offset - span; x < w + span; x += span) {
      if (zoneId === "permafrost") {
        ctx.beginPath();
        ctx.moveTo(x, py);
        ctx.lineTo(x + 15, py - 48);
        ctx.lineTo(x + 30, py);
        ctx.fill();
        ctx.fillStyle = palette.stripe;
        ctx.beginPath();
        ctx.moveTo(x + 9, py - 28);
        ctx.lineTo(x + 15, py - 48);
        ctx.lineTo(x + 21, py - 28);
        ctx.fill();
        ctx.fillStyle = palette.mid;
      } else if (zoneId === "mycelium_forest") {
        ctx.fillRect(x + 12, py - 34, 8, 34);
        ctx.beginPath();
        ctx.ellipse(x + 16, py - 34, 24, 10, 0, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = palette.stripe;
        ctx.beginPath();
        ctx.arc(x + 10, py - 37, 2.2, 0, Math.PI * 2);
        ctx.arc(x + 22, py - 36, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = palette.mid;
      } else if (zoneId === "urban_ruins") {
        ctx.fillRect(x, py - 44, 26, 44);
        ctx.fillRect(x + 28, py - 28, 16, 28);
        ctx.fillStyle = palette.road;
        ctx.fillRect(x + 5, py - 36, 6, 7);
        ctx.fillRect(x + 15, py - 36, 6, 7);
        ctx.fillRect(x + 5, py - 22, 6, 7);
        ctx.fillStyle = palette.mid;
      } else if (zoneId === "storm") {
        // Bent wind-whipped pines + flooded culvert marker
        ctx.beginPath();
        ctx.moveTo(x + 8, py);
        ctx.lineTo(x + 18, py - 42);
        ctx.lineTo(x + 32, py);
        ctx.fill();
        ctx.fillRect(x + 42, py - 18, 4, 18);
      } else if (zoneId === "frontier") {
        ctx.fillRect(x + 12, py - 32, 10, 20);
        ctx.fillStyle = palette.stripe;
        ctx.beginPath();
        ctx.moveTo(x + 17, py - 56);
        ctx.lineTo(x + 26, py - 38);
        ctx.lineTo(x + 8, py - 38);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = palette.mid;
      } else {
        // Drought sandstone hoodoo / scrub
        ctx.fillRect(x + 10, py - 36, 8, 36);
        ctx.fillRect(x + 2, py - 25, 10, 5);
        ctx.fillRect(x + 2, py - 33, 5, 10);
        ctx.fillRect(x + 16, py - 29, 10, 5);
        ctx.fillRect(x + 21, py - 37, 5, 10);
      }
    }
  }

  drawWheel(ctx, cx, cy, r, angle, rimColor = "#8ea4ae") {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = "#16171a";
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
    ctx.stroke();
    // 4 rotating spokes
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * -r * 0.6, Math.sin(a) * -r * 0.6);
      ctx.lineTo(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6);
      ctx.stroke();
    }
    ctx.fillStyle = "#d9dfe3";
    ctx.beginPath();
    ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawRider(ctx, x, y, opts) {
    const { lean = 0, pedalPhase = 0, isPedaling = false, gear = {}, injured = false, fatigued = false, ts = 0 } = opts;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(lean + (fatigued ? 0.08 : 0));

    // Fluttering scarf tail
    const wave = Math.sin(ts * 0.016) * 3.5;
    ctx.strokeStyle = "#9c4a3e";
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-2, -21);
    ctx.quadraticCurveTo(-13, -22 + wave, -22, -17 - wave * 0.6);
    ctx.stroke();

    // Backpack + optional strapped Tarp-Tent roll
    ctx.fillStyle = "#4f4335";
    ctx.fillRect(-13, -21, 9, 15);
    if (gear.shelter === "tarp_tent") {
      ctx.fillStyle = "#5a6338";
      ctx.fillRect(-15, -26, 12, 5);
    }

    // Optional Machete strapped across back
    if (gear.weapon === "machete") {
      ctx.strokeStyle = "#c8d6db";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-10, -25);
      ctx.lineTo(6, -8);
      ctx.stroke();
    }

    // Legs (animated pedaling on tricycle, seated on moped)
    ctx.strokeStyle = "#2c333a";
    ctx.lineWidth = 4.5;
    if (isPedaling) {
      const kx = Math.cos(pedalPhase) * 6;
      const ky = Math.sin(pedalPhase) * 6;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(6 + kx * 0.5, 2 + ky * 0.5);
      ctx.lineTo(8 + kx, 10 + ky);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(8, 2);
      ctx.lineTo(6, 11);
      ctx.stroke();
    }

    // Torso coat (Rain Jacket or basic shirt + optional Chest Plate)
    const slots = gear?.slots || {};
    const hasRain = slots.over === "rain_jacket";
    const hasPlate = gear?.armor === "shield_plate" || slots.over === "shield_plate";
    const hasHelmet = slots.head === "moped_helmet" || slots.upper_face === "moped_helmet";
    const hasMask = Boolean(gear?.mask || slots.lower_face === "cloth_mask");

    ctx.fillStyle = hasRain ? "#3fa396" : "#6e5a46";
    ctx.fillRect(-5, -22, 12, 17);
    if (hasPlate) {
      ctx.fillStyle = "#5e6b73";
      ctx.fillRect(-3, -20, 9, 12);
      ctx.strokeStyle = "#d9dfe3";
      ctx.lineWidth = 1;
      ctx.strokeRect(-3, -20, 9, 12);
    }
    if (injured) {
      ctx.strokeStyle = "#ede6da";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-4, -16);
      ctx.lineTo(7, -12);
      ctx.stroke();
    }

    // Arm reaching forward to handlebars
    ctx.strokeStyle = hasRain ? "#3fa396" : "#6e5a46";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(4, -18);
    ctx.lineTo(15, -14);
    ctx.stroke();

    // Head + Visored Moped Helmet or Cap
    ctx.fillStyle = "#d7b190";
    ctx.beginPath();
    ctx.arc(2, -29, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = hasHelmet ? "#31383d" : "#3a454d";
    ctx.beginPath();
    ctx.arc(2, -30, 7.2, Math.PI, 0);
    ctx.fill();
    if (hasHelmet) {
      ctx.fillStyle = "#7eb2cc";
      ctx.fillRect(3, -32, 6.5, 4);
    } else {
      ctx.fillRect(-3, -32, 13, 2.5);
    }

    // Live Road Bandana / Mask layer over lower face
    if (hasMask) {
      ctx.fillStyle = "#c4452d";
      ctx.fillRect(-1, -28, 9.5, 5.5);
      ctx.fillStyle = "#f0e7d8";
      ctx.fillRect(4, -26.5, 3, 2);
    }
    ctx.restore();
  }

  drawLayeredVehicleAndPlayer(ctx, p) {
    const { chassisId, x, y, isNight, moving, ts, integrityRatio, mounts, gear, injured, fatigued } = p;
    ctx.save();

    // Ground contact shadow
    ctx.fillStyle = "rgba(0,0,0,0.34)";
    ctx.beginPath();
    ctx.ellipse(x, y + 11, chassisId === "live_in_rv" ? 66 : 34, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    if (chassisId === "rusty_tricycle") {
      const wheelAngle = this.worldDist / 11;
      this.drawWheel(ctx, x - 20, y, 11, wheelAngle, "#c97b42");
      this.drawWheel(ctx, x + 22, y + 1, 10, wheelAngle, "#c97b42");

      // Rear cargo basket
      ctx.fillStyle = "#544943";
      ctx.fillRect(x - 30, y - 20, 18, 12);
      ctx.strokeStyle = "#16171a";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x - 30, y - 20, 18, 12);

      // Frame
      ctx.strokeStyle = "#8f563b";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 20, y);
      ctx.lineTo(x + 2, y - 16);
      ctx.lineTo(x + 22, y + 1);
      ctx.moveTo(x + 12, y - 24);
      ctx.lineTo(x + 22, y + 1);
      ctx.stroke();

      // Animated Pedaling Player
      this.drawRider(ctx, x - 1, y - 12, {
        lean: 0.14,
        isPedaling: true,
        pedalPhase: moving ? this.worldDist * 0.11 : 0,
        gear,
        injured,
        fatigued,
        ts
      });
    } else if (chassisId === "delivery_moped") {
      const wheelAngle = this.worldDist / 11;

      if (isNight) {
        const cone = ctx.createLinearGradient(x + 28, y - 14, x + 220, y - 14);
        cone.addColorStop(0, "rgba(255, 236, 170, 0.34)");
        cone.addColorStop(1, "rgba(255, 236, 170, 0)");
        ctx.fillStyle = cone;
        ctx.beginPath();
        ctx.moveTo(x + 28, y - 18);
        ctx.lineTo(x + 220, y - 46);
        ctx.lineTo(x + 220, y + 14);
        ctx.closePath();
        ctx.fill();
      }

      this.drawWheel(ctx, x - 20, y + 1, 11, wheelAngle, "#8ea4ae");
      this.drawWheel(ctx, x + 22, y + 1, 11, wheelAngle, "#8ea4ae");

      // Chassis body
      ctx.fillStyle = "#3d6b8c";
      ctx.beginPath();
      ctx.moveTo(x - 26, y - 8);
      ctx.lineTo(x + 24, y - 8);
      ctx.lineTo(x + 28, y - 22);
      ctx.lineTo(x + 14, y - 22);
      ctx.lineTo(x + 6, y - 12);
      ctx.lineTo(x - 22, y - 16);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#12192c";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Rear courier trunk box
      ctx.fillStyle = "#b8a378";
      ctx.fillRect(x - 32, y - 32, 22, 16);
      ctx.strokeStyle = "#221c14";
      ctx.strokeRect(x - 32, y - 32, 22, 16);
      ctx.fillStyle = "#c95126";
      ctx.fillRect(x - 30, y - 26, 18, 3);

      // Animated Leaning Rider
      this.drawRider(ctx, x + 1, y - 13, {
        lean: 0.2,
        isPedaling: false,
        gear,
        injured,
        fatigued,
        ts
      });

      // Front windshield & handlebars
      ctx.strokeStyle = "#d4942a";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x + 15, y - 22);
      ctx.lineTo(x + 20, y - 35);
      ctx.stroke();
      ctx.fillStyle = "rgba(191, 227, 242, 0.55)";
      ctx.beginPath();
      ctx.moveTo(x + 19, y - 35);
      ctx.lineTo(x + 27, y - 22);
      ctx.lineTo(x + 21, y - 22);
      ctx.closePath();
      ctx.fill();
    } else {
      // Live-In RV with roof mounts & visible driver in cab
      const wheelAngle = this.worldDist / 13;

      if (isNight) {
        const cone = ctx.createLinearGradient(x + 62, y - 12, x + 260, y - 12);
        cone.addColorStop(0, "rgba(255, 236, 170, 0.36)");
        cone.addColorStop(1, "rgba(255, 236, 170, 0)");
        ctx.fillStyle = cone;
        ctx.beginPath();
        ctx.moveTo(x + 62, y - 16);
        ctx.lineTo(x + 260, y - 48);
        ctx.lineTo(x + 260, y + 18);
        ctx.closePath();
        ctx.fill();
      }

      // Roof mounts
      if (mounts.includes("roof_solar")) {
        ctx.fillStyle = "#2d5d9f";
        ctx.fillRect(x - 48, y - 54, 48, 6);
        ctx.strokeStyle = "#9abed9";
        ctx.lineWidth = 1;
        ctx.strokeRect(x - 48, y - 54, 48, 6);
      }
      if (mounts.includes("fresh_water_tank")) {
        ctx.fillStyle = "#7eb2cc";
        ctx.fillRect(x + 4, y - 55, 22, 8);
      }
      if (mounts.includes("cabin_galley_toilet")) {
        ctx.fillStyle = "#8ea4ae";
        ctx.fillRect(x - 56, y - 56, 6, 9);
      }

      // Main hull
      ctx.fillStyle = "#5d737e";
      ctx.beginPath();
      ctx.moveTo(x - 58, y - 2);
      ctx.lineTo(x - 58, y - 46);
      ctx.lineTo(x + 34, y - 46);
      ctx.lineTo(x + 60, y - 26);
      ctx.lineTo(x + 60, y - 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#1b232a";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Stripe
      ctx.fillStyle = "#c95126";
      ctx.fillRect(x - 57, y - 16, 116, 4);

      // Cabin windows (warm glow at night)
      ctx.fillStyle = isNight ? "#f5d07a" : "#e9eff1";
      ctx.fillRect(x - 46, y - 38, 26, 14);
      ctx.fillRect(x - 12, y - 38, 22, 14);
      ctx.strokeStyle = "#1b232a";
      ctx.lineWidth = 1.4;
      ctx.strokeRect(x - 46, y - 38, 26, 14);
      ctx.strokeRect(x - 12, y - 38, 22, 14);

      // Front cab windshield + VISIBLE SEATED PLAYER DRIVER
      ctx.fillStyle = "#bfe3f2";
      ctx.beginPath();
      ctx.moveTo(x + 20, y - 38);
      ctx.lineTo(x + 42, y - 38);
      ctx.lineTo(x + 54, y - 24);
      ctx.lineTo(x + 20, y - 24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Driver silhouette inside windshield
      ctx.fillStyle = "#6e5a46";
      ctx.fillRect(x + 26, y - 30, 10, 6);
      ctx.fillStyle = "#d7b190";
      ctx.beginPath();
      ctx.arc(x + 32, y - 33, 4.5, 0, Math.PI * 2);
      ctx.fill();
      if (gear.mask) {
        ctx.fillStyle = "#4a1e24";
        ctx.fillRect(x + 30, y - 33, 6, 3.5);
      }

      this.drawWheel(ctx, x - 34, y + 1, 13, wheelAngle, "#c8d6db");
      this.drawWheel(ctx, x + 36, y + 1, 13, wheelAngle, "#c8d6db");
    }

    // Hull damage warning sparks when integrity < 45%
    if (integrityRatio < 0.45 && Math.sin(ts * 0.025) > 0.2) {
      ctx.fillStyle = "#d4942a";
      ctx.fillRect(x + 14, y - 24, 4, 4);
      ctx.fillStyle = "#c95126";
      ctx.fillRect(x + 19, y - 28, 3, 3);
    }

    ctx.restore();
  }

  drawConvoyTruck(ctx, x, y, isNight, palette) {
    ctx.save();
    const wheelAngle = this.worldDist / 12;

    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath();
    ctx.ellipse(x, y + 10, 52, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Armored cargo bed
    ctx.fillStyle = "#4b5748";
    ctx.fillRect(x - 48, y - 36, 62, 32);
    ctx.strokeStyle = "#181b1e";
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 48, y - 36, 62, 32);

    // Cab
    ctx.fillStyle = "#31383d";
    ctx.fillRect(x + 14, y - 28, 28, 24);
    ctx.strokeRect(x + 14, y - 28, 28, 24);
    ctx.fillStyle = "#9cb4bf";
    ctx.fillRect(x + 24, y - 24, 14, 10);

    // Convoy chevron stripe
    ctx.fillStyle = palette.stripe || "#d4942a";
    ctx.fillRect(x - 44, y - 16, 54, 4);

    if (isNight) {
      ctx.fillStyle = "rgba(255, 224, 150, 0.25)";
      ctx.beginPath();
      ctx.moveTo(x + 42, y - 12);
      ctx.lineTo(x + 140, y - 28);
      ctx.lineTo(x + 140, y + 10);
      ctx.closePath();
      ctx.fill();
    }

    this.drawWheel(ctx, x - 30, y, 11, wheelAngle, "#9cb4bf");
    this.drawWheel(ctx, x + 26, y, 11, wheelAngle, "#9cb4bf");
    ctx.restore();
  }
}

export function createCruiseRenderer() {
  return new CruiseRenderer();
}
