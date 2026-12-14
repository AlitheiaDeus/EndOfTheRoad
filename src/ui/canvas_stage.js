/**
 * Procedural Canvas 2D renderer for #stage-canvas.
 * Supports 60 FPS multi-layer parallax Cruise Mode and illustrated Stop / Checkpoint / Raid backdrops.
 */
import { formatClock } from '../engine/state.js';
import { ZONES } from '../data/zones.js';

export class StageRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.scroll = 0;
    this.time = 0;
    this.particles = Array.from({ length: 55 }, (_, i) => ({
      x: (i * 73) % 1000,
      y: (i * 137) % 500,
      speed: 0.6 + (i % 5) * 0.35,
      size: 1.5 + (i % 3),
    }));
  }

  resizeIfNeeded() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(320, Math.floor(rect.width * dpr));
    const h = Math.max(160, Math.floor(rect.height * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    return { width: rect.width, height: rect.height, dpr };
  }

  getSkyPalette(hour, zoneId) {
    const zone = ZONES[zoneId] || ZONES.permafrost;
    let top = '#1d262b';
    let bot = '#3b494e';
    let nightFactor = 0;

    if (hour >= 5 && hour < 8) {
      top = '#272a36';
      bot = '#8b5f42';
      nightFactor = 0.3;
    } else if (hour >= 8 && hour < 17) {
      top = zoneId === 'dustbowl' ? '#584830' : zoneId === 'fungal' ? '#2c3d2d' : '#354856';
      bot = zoneId === 'dustbowl' ? '#9e7c4d' : zoneId === 'fungal' ? '#4f6448' : '#738c99';
      nightFactor = 0;
    } else if (hour >= 17 && hour < 20) {
      top = '#211c24';
      bot = '#8a462b';
      nightFactor = 0.55;
    } else {
      top = '#0d0f12';
      bot = zone.skyTint;
      nightFactor = 0.92;
    }

    return { top, bot, nightFactor };
  }

  render(state, dtSeconds) {
    const { width: w, height: h, dpr } = this.resizeIfNeeded();
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(dpr, dpr);

    this.time += dtSeconds;
    const isMoving = state.mode === 'cruise' && !state.gameOver;
    if (isMoving) {
      const speed = state.vehicle.id === 'camper_van' ? 210 : state.vehicle.id === 'delivery_moped' ? 175 : 105;
      this.scroll += speed * dtSeconds;
    }

    const clock = formatClock(state.clock.totalMinutes);
    const zoneId = state.world.zoneId || 'permafrost';
    const sky = this.getSkyPalette(clock.hour, zoneId);

    // Sky backdrop
    const grad = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    grad.addColorStop(0, sky.top);
    grad.addColorStop(1, sky.bot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    if (sky.nightFactor > 0.5) {
      this.drawStars(ctx, w, h * 0.45);
    }

    if (state.mode === 'cruise') {
      this.drawHorizon(ctx, w, h, zoneId, state.world.landmarkClue);
      this.drawMidground(ctx, w, h, zoneId);
      this.drawRoad(ctx, w, h, zoneId);
      this.drawVehicle(ctx, w * 0.28, h * 0.75, state.vehicle.id, sky.nightFactor, true);
    } else {
      const stop = state.world.currentStop;
      const sceneType = state.mode === 'checkpoint' ? 'checkpoint' : (stop?.sceneType || 'camp');
      this.drawHorizon(ctx, w, h, zoneId, null, true);
      this.drawStopBackdrop(ctx, w, h, sceneType, zoneId, sky.nightFactor);
      this.drawVehicle(ctx, w * 0.17, h * 0.79, state.vehicle.id, sky.nightFactor, false);
    }

    this.drawWeather(ctx, w, h, zoneId, dtSeconds);

    // Subtle graphic-novel ink vignette border
    ctx.strokeStyle = '#090A08';
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, w - 3, h - 3);

    ctx.restore();
  }

  drawStars(ctx, w, h) {
    ctx.fillStyle = 'rgba(223, 216, 200, 0.55)';
    for (let i = 0; i < 28; i++) {
      const sx = ((i * 97 + 19) % 100) * 0.01 * w;
      const sy = ((i * 53 + 7) % 100) * 0.01 * h;
      ctx.fillRect(sx, sy, 1.5, 1.5);
    }
  }

  drawHorizon(ctx, w, h, zoneId, landmarkClue, staticScene = false) {
    const horizonY = h * 0.62;
    const offset = staticScene ? 0 : (this.scroll * 0.08) % w;

    ctx.fillStyle = zoneId === 'permafrost' ? '#253139' : zoneId === 'fungal' ? '#202c1f' : '#3a2d1f';
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    for (let x = -w; x <= w * 2; x += 64) {
      const drawX = x - offset;
      const ridge = zoneId === 'permafrost'
        ? Math.sin(x * 0.013) * 28 + Math.cos(x * 0.027) * 14
        : zoneId === 'fungal'
          ? Math.sin(x * 0.02) * 18
          : (Math.floor((x + 1200) / 128) % 2 === 0 ? -24 : -4);
      ctx.lineTo(drawX, horizonY - 22 + ridge);
    }
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Approaching landmark silhouette if clue active
    if (landmarkClue) {
      const lx = w * 0.78;
      const ly = horizonY - 12;
      ctx.fillStyle = '#141613';
      ctx.strokeStyle = '#090A08';
      ctx.lineWidth = 2;
      if (landmarkClue.id === 'frozen_observatory') {
        ctx.beginPath();
        ctx.arc(lx, ly - 16, 24, Math.PI, 0);
        ctx.lineTo(lx + 24, ly + 8);
        ctx.lineTo(lx - 24, ly + 8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (landmarkClue.id === 'mycelial_cathedral') {
        ctx.fillRect(lx - 18, ly - 38, 36, 46);
        ctx.beginPath();
        ctx.moveTo(lx - 22, ly - 38);
        ctx.lineTo(lx, ly - 62);
        ctx.lineTo(lx + 22, ly - 38);
        ctx.fill();
      } else {
        // Radio array
        ctx.beginPath();
        ctx.moveTo(lx - 10, ly + 8);
        ctx.lineTo(lx, ly - 54);
        ctx.lineTo(lx + 10, ly + 8);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(lx, ly - 48, 13, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
    }
  }

  drawMidground(ctx, w, h, zoneId) {
    const baseY = h * 0.67;
    const spacing = 110;
    const offset = (this.scroll * 0.35) % spacing;

    ctx.strokeStyle = '#090A08';
    ctx.lineWidth = 1.5;

    for (let x = -spacing; x < w + spacing; x += spacing) {
      const px = x - offset;
      if (zoneId === 'permafrost') {
        // Snow-laden pines + occasional ski pylon
        ctx.fillStyle = '#1b2728';
        ctx.beginPath();
        ctx.moveTo(px, baseY - 56);
        ctx.lineTo(px - 18, baseY);
        ctx.lineTo(px + 18, baseY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#c9d5da';
        ctx.beginPath();
        ctx.moveTo(px, baseY - 56);
        ctx.lineTo(px - 8, baseY - 34);
        ctx.lineTo(px + 8, baseY - 34);
        ctx.closePath();
        ctx.fill();
      } else if (zoneId === 'fungal') {
        // Towering fungal stalks
        ctx.fillStyle = '#334029';
        ctx.fillRect(px - 4, baseY - 58, 8, 58);
        ctx.fillStyle = '#536e42';
        ctx.beginPath();
        ctx.ellipse(px, baseY - 58, 26, 11, 0, Math.PI, 0);
        ctx.fill();
        ctx.stroke();
      } else {
        // Dustbowl leaning utility poles
        ctx.strokeStyle = '#2d2419';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(px, baseY);
        ctx.lineTo(px + 5, baseY - 62);
        ctx.moveTo(px - 8, baseY - 52);
        ctx.lineTo(px + 16, baseY - 52);
        ctx.stroke();
      }
    }
  }

  drawRoad(ctx, w, h, zoneId) {
    const roadTop = h * 0.67;
    const roadH = h - roadTop;

    // Shoulder
    ctx.fillStyle = zoneId === 'permafrost' ? '#4d585e' : zoneId === 'fungal' ? '#2c3325' : '#614e35';
    ctx.fillRect(0, roadTop, w, roadH);

    // Asphalt deck
    ctx.fillStyle = '#1c1d1a';
    ctx.fillRect(0, roadTop + 12, w, roadH - 22);
    ctx.fillStyle = '#090A08';
    ctx.fillRect(0, roadTop + 12, w, 2);
    ctx.fillRect(0, h - 10, w, 2);

    // Scrolling center dashes
    const dashStep = 72;
    const offset = this.scroll % dashStep;
    ctx.fillStyle = '#928E82';
    const lineY = roadTop + roadH * 0.48;
    for (let x = -dashStep; x < w + dashStep; x += dashStep) {
      ctx.fillRect(x - offset, lineY, 34, 4);
    }
  }

  drawVehicle(ctx, x, y, vehicleId, nightFactor, moving) {
    const bounce = moving ? Math.sin(this.time * 18) * 1.4 : 0;
    const vy = y + bounce;

    ctx.save();
    // Headlight cone at dusk/night
    if (nightFactor > 0.35 && vehicleId !== 'rusty_trike') {
      const cone = ctx.createLinearGradient(x + 36, vy - 14, x + 280, vy + 10);
      cone.addColorStop(0, 'rgba(217, 155, 38, 0.42)');
      cone.addColorStop(1, 'rgba(217, 155, 38, 0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(x + 36, vy - 18);
      ctx.lineTo(x + 290, vy - 55);
      ctx.lineTo(x + 290, vy + 24);
      ctx.closePath();
      ctx.fill();
    }

    ctx.strokeStyle = '#090A08';
    ctx.lineWidth = 2;

    if (vehicleId === 'camper_van') {
      // Camper Van silhouette
      ctx.fillStyle = '#5c6650';
      ctx.fillRect(x - 56, vy - 48, 108, 36);
      ctx.fillStyle = '#3b4235';
      ctx.fillRect(x + 26, vy - 38, 22, 14); // cab window
      ctx.fillStyle = '#928E82';
      ctx.fillRect(x - 42, vy - 38, 28, 12); // bunk window
      ctx.fillStyle = '#D99B26';
      ctx.fillRect(x - 56, vy - 20, 108, 4); // trim stripe
      ctx.strokeRect(x - 56, vy - 48, 108, 36);
      this.drawWheel(ctx, x - 34, vy - 10, 12, moving);
      this.drawWheel(ctx, x + 32, vy - 10, 12, moving);
    } else if (vehicleId === 'delivery_moped') {
      // Delivery Moped + rear box + canopy
      ctx.fillStyle = '#8b5e2b';
      ctx.fillRect(x - 32, vy - 34, 24, 18); // rear cargo box
      ctx.strokeRect(x - 32, vy - 34, 24, 18);
      ctx.fillStyle = '#6E8F52';
      ctx.beginPath();
      ctx.moveTo(x - 16, vy - 18);
      ctx.lineTo(x + 26, vy - 18);
      ctx.lineTo(x + 18, vy - 36);
      ctx.lineTo(x - 8, vy - 36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Rider silhouette
      ctx.fillStyle = '#252A21';
      ctx.fillRect(x - 4, vy - 44, 12, 20);
      ctx.beginPath();
      ctx.arc(x + 2, vy - 49, 6, 0, Math.PI * 2);
      ctx.fill();
      this.drawWheel(ctx, x - 20, vy - 10, 10, moving);
      this.drawWheel(ctx, x + 22, vy - 10, 10, moving);
    } else {
      // Rusty Trike
      ctx.strokeStyle = '#928E82';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 24, vy - 12);
      ctx.lineTo(x + 18, vy - 12);
      ctx.lineTo(x + 12, vy - 30);
      ctx.moveTo(x - 10, vy - 12);
      ctx.lineTo(x - 4, vy - 28);
      ctx.stroke();
      ctx.fillStyle = '#5a3a29';
      ctx.fillRect(x - 26, vy - 24, 14, 10);
      this.drawWheel(ctx, x - 22, vy - 10, 10, moving);
      this.drawWheel(ctx, x + 18, vy - 10, 10, moving);
    }

    // Exhaust puffs when moving on motorized rig
    if (moving && vehicleId !== 'rusty_trike') {
      for (let i = 0; i < 3; i++) {
        const age = ((this.time * 2.4 + i * 0.33) % 1);
        const px = x - 44 - age * 46;
        const py = vy - 14 - age * 14;
        ctx.fillStyle = `rgba(146, 142, 130, ${(1 - age) * 0.35})`;
        ctx.beginPath();
        ctx.arc(px, py, 3 + age * 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawWheel(ctx, cx, cy, r, moving) {
    ctx.save();
    ctx.translate(cx, cy);
    if (moving) ctx.rotate(this.scroll * 0.09);
    ctx.fillStyle = '#111210';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#928E82';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r + 2, 0);
    ctx.lineTo(r - 2, 0);
    ctx.moveTo(0, -r + 2);
    ctx.lineTo(0, r - 2);
    ctx.stroke();
    ctx.restore();
  }

  drawStopBackdrop(ctx, w, h, sceneType, zoneId) {
    const groundY = h * 0.72;
    ctx.fillStyle = zoneId === 'permafrost' ? '#3d484d' : zoneId === 'fungal' ? '#252d20' : '#4d3e2b';
    ctx.fillRect(0, groundY, w, h - groundY);
    ctx.fillStyle = '#181a17';
    ctx.fillRect(0, groundY, w, 4);

    const cx = w * 0.56;
    ctx.strokeStyle = '#090A08';
    ctx.lineWidth = 2;

    if (sceneType === 'checkpoint') {
      // Fortified concrete gate + watchtower + floodlight
      ctx.fillStyle = '#383b36';
      ctx.fillRect(cx - 160, groundY - 90, 320, 90);
      ctx.strokeRect(cx - 160, groundY - 90, 320, 90);
      ctx.fillStyle = '#141613';
      ctx.fillRect(cx - 42, groundY - 62, 84, 62);
      ctx.fillStyle = '#252A21';
      ctx.fillRect(cx - 140, groundY - 140, 54, 50);
      ctx.fillStyle = 'rgba(217, 155, 38, 0.75)';
      ctx.fillRect(cx - 128, groundY - 126, 30, 12);
    } else if (sceneType === 'geothermal') {
      // Steaming geothermal shack
      ctx.fillStyle = '#2e3538';
      ctx.fillRect(cx - 110, groundY - 76, 200, 76);
      ctx.strokeRect(cx - 110, groundY - 76, 200, 76);
      ctx.fillStyle = '#D99B26';
      ctx.fillRect(cx - 80, groundY - 54, 34, 22);
      // Rising steam plumes
      for (let i = 0; i < 4; i++) {
        const age = (this.time * 0.5 + i * 0.25) % 1;
        ctx.fillStyle = `rgba(223, 216, 200, ${(1 - age) * 0.22})`;
        ctx.beginPath();
        ctx.arc(cx + 110, groundY - 25 - age * 80, 10 + age * 18, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (sceneType === 'greenhouse') {
      // Arched glass & vine ribs
      ctx.fillStyle = '#253322';
      ctx.beginPath();
      ctx.arc(cx, groundY, 120, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#6E8F52';
      for (let a = -90; a <= 90; a += 30) {
        ctx.beginPath();
        ctx.moveTo(cx + a, groundY);
        ctx.lineTo(cx + a * 0.7, groundY - 95);
        ctx.stroke();
      }
    } else if (sceneType === 'saloon' || sceneType === 'ranch') {
      // Porch + awning
      ctx.fillStyle = '#473422';
      ctx.fillRect(cx - 130, groundY - 86, 240, 86);
      ctx.strokeRect(cx - 130, groundY - 86, 240, 86);
      ctx.fillStyle = '#2b2016';
      ctx.fillRect(cx - 145, groundY - 52, 270, 10);
      ctx.fillStyle = '#D99B26';
      ctx.fillRect(cx - 40, groundY - 40, 26, 22);
    } else {
      // Gas pump / convoy / camp / landmark silhouette
      ctx.fillStyle = '#2a2d26';
      ctx.fillRect(cx - 130, groundY - 14, 260, 14);
      ctx.fillStyle = '#3b3228';
      ctx.fillRect(cx - 120, groundY - 96, 240, 12);
      ctx.fillRect(cx - 95, groundY - 84, 10, 70);
      ctx.fillRect(cx + 85, groundY - 84, 10, 70);
      // Warm burn barrel glow
      const flicker = 0.75 + Math.sin(this.time * 11) * 0.2;
      ctx.fillStyle = `rgba(217, 155, 38, ${flicker})`;
      ctx.beginPath();
      ctx.arc(cx - 10, groundY - 24, 14, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawWeather(ctx, w, h, zoneId, dt) {
    for (const p of this.particles) {
      if (zoneId === 'permafrost') {
        p.x = (p.x - 45 * p.speed * dt + 1000) % 1000;
        p.y = (p.y + 85 * p.speed * dt) % 500;
        ctx.fillStyle = 'rgba(223, 216, 200, 0.55)';
        ctx.fillRect((p.x / 1000) * w, (p.y / 500) * h, p.size, p.size);
      } else if (zoneId === 'fungal') {
        p.x = (p.x + 18 * p.speed * dt) % 1000;
        p.y = (p.y - 22 * p.speed * dt + 500) % 500;
        ctx.fillStyle = 'rgba(110, 143, 82, 0.45)';
        ctx.beginPath();
        ctx.arc((p.x / 1000) * w, (p.y / 500) * h, p.size * 0.9, 0, Math.PI * 2);
        ctx.fill();
      } else {
        p.x = (p.x - 140 * p.speed * dt + 1000) % 1000;
        p.y = (p.y + 12 * p.speed * dt) % 500;
        ctx.fillStyle = 'rgba(217, 155, 38, 0.32)';
        ctx.fillRect((p.x / 1000) * w, (p.y / 500) * h, p.size * 3, 1.2);
      }
    }
  }
}
