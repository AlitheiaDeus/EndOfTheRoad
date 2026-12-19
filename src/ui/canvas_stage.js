/**
 * Procedural Canvas 2D renderer for #stage-canvas.
 * Supports 60 FPS multi-layer parallax Cruise Mode and illustrated Stop / Checkpoint / Raid backdrops.
 */
import { formatClock } from '../engine/state.js';
import { VEHICLES } from '../data/vehicles.js';
import { ZONES } from '../data/zones.js';

const ZONE_PROPS = {
  permafrost: [
    { key: 'pine_snow_a', src: './assets/props/pine_snow_a.svg', w: 64, h: 110, weight: 4 },
    { key: 'pine_snow_b', src: './assets/props/pine_snow_b.svg', w: 56, h: 84, weight: 4 },
    { key: 'ski_pylon', src: './assets/props/ski_pylon.svg', w: 72, h: 120, weight: 2 },
    { key: 'frost_shack', src: './assets/props/frost_shack.svg', w: 96, h: 76, weight: 1 },
  ],
  fungal: [
    { key: 'fungal_stalk_a', src: './assets/props/fungal_stalk_a.svg', w: 76, h: 112, weight: 4 },
    { key: 'fungal_cluster', src: './assets/props/fungal_cluster.svg', w: 80, h: 78, weight: 4 },
    { key: 'spore_pod', src: './assets/props/spore_pod.svg', w: 56, h: 64, weight: 3 },
    { key: 'vine_ruin', src: './assets/props/vine_ruin.svg', w: 84, h: 88, weight: 1 },
  ],
  dustbowl: [
    { key: 'utility_pole', src: './assets/props/utility_pole.svg', w: 56, h: 110, weight: 4 },
    { key: 'cactus_saguaro', src: './assets/props/cactus_saguaro.svg', w: 56, h: 84, weight: 4 },
    { key: 'ruined_shack', src: './assets/props/ruined_shack.svg', w: 100, h: 72, weight: 1 },
    { key: 'water_tower', src: './assets/props/water_tower.svg', w: 72, h: 116, weight: 1 },
  ],
};

function hashSlot(n) {
  let x = (n ^ 0x9e3779b9) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

export class StageRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.scroll = 0;
    this.time = 0;
    this.vehicleSprites = {};
    this.parkedVehicleSprites = {};
    for (const veh of Object.values(VEHICLES)) {
      const asset = veh.pngAsset || veh.svgAsset;
      if (asset && typeof Image !== 'undefined') {
        const img = new Image();
        img.src = asset;
        this.vehicleSprites[veh.id] = img;
      }
      if (veh.parkedPngAsset && typeof Image !== 'undefined') {
        const pImg = new Image();
        pImg.src = veh.parkedPngAsset;
        this.parkedVehicleSprites[veh.id] = pImg;
      }
    }
    this.survivorSprite = typeof Image !== 'undefined' ? new Image() : null;
    if (this.survivorSprite) {
      this.survivorSprite.src = './assets/png/characters/survivor_idle.png';
    }
    this.survivorWalkSheet = typeof Image !== 'undefined' ? new Image() : null;
    if (this.survivorWalkSheet) {
      this.survivorWalkSheet.src = './assets/png/characters/survivor_walk_sheet.png';
    }
    this.propSprites = {};
    for (const pool of Object.values(ZONE_PROPS)) {
      for (const prop of pool) {
        if (!this.propSprites[prop.key] && typeof Image !== 'undefined') {
          const img = new Image();
          img.src = prop.src;
          this.propSprites[prop.key] = img;
        }
      }
    }
    this.particles = Array.from({ length: 85 }, () => {
      const depth = 0.25 + Math.random() * 0.75; // 0.25 = far, 1.0 = near
      return {
        x: Math.random() * 1000,
        y: Math.random() * 500,
        depth,
        speed: (0.45 + Math.random() * 0.85) * (0.4 + depth * 0.8),
        size: (1.0 + Math.random() * 2.0) * (0.5 + depth * 0.75),
        phase: Math.random() * Math.PI * 2,
        drift: (Math.random() - 0.5) * 24,
      };
    });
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
      const speed = state.vehicle.id === 'mauve_camper' || state.vehicle.id === 'patchwork_freighter'
        ? 210
        : state.vehicle.id === 'on_foot'
          ? 85
          : 175;
      this.scroll += speed * dtSeconds;
    }

    const clock = formatClock(state.clock.totalMinutes);
    const zoneId = state.world.zoneId || 'permafrost';
    const sky = this.getSkyPalette(clock.hour, zoneId);

    // Sky backdrop (darkens dramatically when Rolling Death Surge warning is active)
    const surgeWarn = state.surge?.phase === 'warning';
    const grad = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    grad.addColorStop(0, surgeWarn ? '#1a0f10' : sky.top);
    grad.addColorStop(1, surgeWarn ? '#4a2621' : sky.bot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    if (sky.nightFactor > 0.5) {
      this.drawStars(ctx, w, h * 0.45);
    }

    if (state.mode === 'cruise') {
      this.drawHorizon(ctx, w, h, zoneId, state.world.landmarkClue);
      this.drawMidground(ctx, w, h, zoneId);
      this.drawRoad(ctx, w, h, zoneId);
      this.drawVehicle(ctx, w * 0.48, h * 0.75, state.vehicle.id, sky.nightFactor, true);
    } else {
      const stop = state.world.currentStop;
      const sceneType = state.mode === 'checkpoint' ? 'checkpoint' : (stop?.sceneType || 'camp');
      this.drawHorizon(ctx, w, h, zoneId, null, true);
      this.drawStopBackdrop(ctx, w, h, sceneType, zoneId, sky.nightFactor);
      if (state.vehicle.id !== 'on_foot') {
        this.drawVehicle(ctx, w * 0.17, h * 0.79, state.vehicle.id, sky.nightFactor, false);
      }
      if (this.survivorSprite && this.survivorSprite.complete && this.survivorSprite.naturalWidth > 0) {
        const sh = 60; // matched to user-calibrated vehicle scales
        const sw = Math.round(sh * (this.survivorSprite.naturalWidth / this.survivorSprite.naturalHeight));
        ctx.drawImage(this.survivorSprite, w * 0.31, h * 0.79 - sh + 4, sw, sh);
      }
    }

    this.drawWeather(ctx, w, h, zoneId, dtSeconds, isMoving);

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
    const farOffset = staticScene ? 0 : this.scroll * 0.04;
    const nearOffset = staticScene ? 0 : this.scroll * 0.10;
    const step = 48;

    const getRidgeY = (worldX, layer) => {
      const idx = Math.floor(worldX / step);
      const t = (worldX - idx * step) / step;
      const smoothT = t * t * (3 - 2 * t);
      const seed = (zoneId === 'permafrost' ? 17 : zoneId === 'fungal' ? 43 : 71) + layer * 101;
      const h0 = hashSlot(idx * 37 + seed);
      const h1 = hashSlot((idx + 1) * 37 + seed);
      const n = h0 + (h1 - h0) * smoothT;

      if (zoneId === 'permafrost') {
        // Jagged alpine peaks
        const peak = Math.abs(Math.sin(worldX * 0.011 + layer)) * 22;
        return horizonY - (layer === 0 ? 34 : 18) - n * 24 - peak * 0.5;
      }
      if (zoneId === 'fungal') {
        // Rolling canopy domes
        return horizonY - (layer === 0 ? 28 : 14) - n * 22;
      }
      // Dustbowl: smooth-edged mesas & buttes (interpolated between h0 and h1 to avoid snapping)
      const mesa = (v) => (v > 0.62 ? 26 : v > 0.35 ? 10 : 0);
      const p0 = mesa(h0);
      const p1 = mesa(h1);
      const plateau = p0 + (p1 - p0) * smoothT;
      return horizonY - (layer === 0 ? 22 : 10) - plateau - n * 8;
    };

    // Far ridge
    ctx.fillStyle = zoneId === 'permafrost' ? '#1e2930' : zoneId === 'fungal' ? '#1a2419' : '#2e2419';
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let sx = -step; sx <= w + step; sx += 16) {
      ctx.lineTo(sx, getRidgeY(sx + farOffset, 0));
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Procedural distant silhouettes (towers, spires, giant stalks)
    const distSlotW = 190;
    const distOffset = staticScene ? 0 : this.scroll * 0.06;
    const startDist = Math.floor(distOffset / distSlotW) - 1;
    const endDist = Math.ceil((distOffset + w) / distSlotW) + 1;
    const distColor = zoneId === 'permafrost' ? '#182127' : zoneId === 'fungal' ? '#161f15' : '#261d14';

    ctx.fillStyle = distColor;
    ctx.strokeStyle = distColor;
    ctx.lineWidth = 1.5;
    for (let slot = startDist; slot <= endDist; slot++) {
      const r = hashSlot(slot * 59 + (zoneId === 'permafrost' ? 3 : zoneId === 'fungal' ? 7 : 13));
      if (r < 0.45) continue; // ~55% have a distant silhouette
      const sx = slot * distSlotW - distOffset + (hashSlot(slot * 23) - 0.5) * 60;
      const sy = horizonY - 12;
      const kind = Math.floor(hashSlot(slot * 89) * 3);

      if (zoneId === 'permafrost') {
        if (kind === 0) {
          // Distant radio/radar mast
          ctx.beginPath();
          ctx.moveTo(sx - 5, sy);
          ctx.lineTo(sx, sy - 38);
          ctx.lineTo(sx + 5, sy);
          ctx.fill();
        } else if (kind === 1) {
          // Craggy spire
          ctx.beginPath();
          ctx.moveTo(sx - 14, sy + 6);
          ctx.lineTo(sx - 2, sy - 32);
          ctx.lineTo(sx + 12, sy + 6);
          ctx.fill();
        } else {
          // Distant wind turbine
          ctx.fillRect(sx - 1, sy - 30, 2, 30);
          ctx.beginPath();
          ctx.moveTo(sx, sy - 30);
          ctx.lineTo(sx - 10, sy - 38);
          ctx.moveTo(sx, sy - 30);
          ctx.lineTo(sx + 10, sy - 24);
          ctx.moveTo(sx, sy - 30);
          ctx.lineTo(sx + 2, sy - 42);
          ctx.stroke();
        }
      } else if (zoneId === 'fungal') {
        if (kind === 0) {
          // Giant distant mushroom silhouette
          ctx.fillRect(sx - 3, sy - 28, 6, 28);
          ctx.beginPath();
          ctx.ellipse(sx, sy - 28, 18, 8, 0, Math.PI, 0);
          ctx.fill();
        } else {
          // Ruined smokestack / monolith
          ctx.fillRect(sx - 5, sy - 34, 10, 34);
        }
      } else {
        if (kind === 0) {
          // Distant mesa butte
          ctx.beginPath();
          ctx.moveTo(sx - 26, sy + 6);
          ctx.lineTo(sx - 16, sy - 26);
          ctx.lineTo(sx + 16, sy - 26);
          ctx.lineTo(sx + 26, sy + 6);
          ctx.fill();
        } else if (kind === 1) {
          // Distant transmission tower
          ctx.beginPath();
          ctx.moveTo(sx - 6, sy);
          ctx.lineTo(sx, sy - 36);
          ctx.lineTo(sx + 6, sy);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(sx - 8, sy - 24);
          ctx.lineTo(sx + 8, sy - 24);
          ctx.stroke();
        } else {
          // Distant windmill
          ctx.fillRect(sx - 1.5, sy - 28, 3, 28);
          ctx.beginPath();
          ctx.arc(sx, sy - 28, 7, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }

    // Near ridge
    ctx.fillStyle = zoneId === 'permafrost' ? '#253139' : zoneId === 'fungal' ? '#202c1f' : '#3a2d1f';
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let sx = -step; sx <= w + step; sx += 16) {
      ctx.lineTo(sx, getRidgeY(sx + nearOffset, 1));
    }
    ctx.lineTo(w, h);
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
    const baseY = h * 0.67 + 2;
    const pool = ZONE_PROPS[zoneId] || ZONE_PROPS.permafrost;
    const totalWeight = pool.reduce((sum, p) => sum + p.weight, 0);
    const slotWidth = 96;
    const worldOffset = this.scroll * 0.35;
    const startSlot = Math.floor(worldOffset / slotWidth) - 1;
    const endSlot = Math.ceil((worldOffset + w) / slotWidth) + 1;
    const zoneSeed = zoneId === 'permafrost' ? 11 : zoneId === 'fungal' ? 29 : 47;

    for (let slot = startSlot; slot <= endSlot; slot++) {
      // ~28% chance of an empty gap for natural, non-uniform spacing
      if (hashSlot(slot * 31 + zoneSeed) < 0.28) continue;

      let roll = hashSlot(slot * 73 + zoneSeed) * totalWeight;
      let chosen = pool[0];
      for (const prop of pool) {
        roll -= prop.weight;
        if (roll <= 0) {
          chosen = prop;
          break;
        }
      }

      const sprite = this.propSprites[chosen.key];
      if (!sprite || !sprite.complete || sprite.naturalWidth <= 0) continue;

      const jitterX = (hashSlot(slot * 19 + 3) - 0.5) * 34;
      const scale = 0.58 + hashSlot(slot * 53 + 11) * 0.34;
      const dw = Math.round(chosen.w * scale);
      const dh = Math.round(chosen.h * scale);
      const px = slot * slotWidth - worldOffset + jitterX - dw * 0.5;

      ctx.drawImage(sprite, px, baseY - dh, dw, dh);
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
    if (vehicleId === 'on_foot') {
      const sh = 60;
      if (moving && this.survivorWalkSheet && this.survivorWalkSheet.complete && this.survivorWalkSheet.naturalWidth > 0) {
        const frames = 16;
        const frameIdx = Math.floor(this.time * 14) % frames;
        const fw = this.survivorWalkSheet.naturalWidth / frames;
        const fh = this.survivorWalkSheet.naturalHeight;
        const sw = Math.round(sh * (fw / fh));
        ctx.drawImage(
          this.survivorWalkSheet,
          frameIdx * fw, 0, fw, fh,
          x - sw * 0.5, y - sh + 4, sw, sh
        );
      } else if (this.survivorSprite && this.survivorSprite.complete && this.survivorSprite.naturalWidth > 0) {
        const sw = Math.round(sh * (this.survivorSprite.naturalWidth / this.survivorSprite.naturalHeight));
        ctx.drawImage(this.survivorSprite, x - sw * 0.5, y - sh + 4, sw, sh);
      }
      return;
    }
    const veh = VEHICLES[vehicleId] || VEHICLES.sunburst_moped;
    const sprite = (!moving && this.parkedVehicleSprites[veh.id]) ? this.parkedVehicleSprites[veh.id] : this.vehicleSprites[veh.id];
    const bounce = moving ? Math.sin(this.time * 5) * 0.45 : 0;
    const vy = y + bounce;

    // True-to-scale stage factor (1m = 100 SVG px * 0.44), preserving natural sprite aspect ratio
    const scale = 0.44;
    const drawW = Math.round(veh.widthPx * scale);
    const drawH = (sprite && sprite.complete && sprite.naturalWidth > 0)
      ? Math.round(drawW * (sprite.naturalHeight / sprite.naturalWidth))
      : Math.round(veh.heightPx * scale);

    ctx.save();
    // Headlight cone at dusk/night
    if (nightFactor > 0.35 && veh.maxFuel > 0) {
      const lx = x + drawW * 0.45;
      const ly = vy - drawH * 0.38;
      const cone = ctx.createLinearGradient(lx, ly, lx + 260, ly + 22);
      cone.addColorStop(0, 'rgba(217, 155, 38, 0.42)');
      cone.addColorStop(1, 'rgba(217, 155, 38, 0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(lx, ly - 6);
      ctx.lineTo(lx + 270, ly - 44);
      ctx.lineTo(lx + 270, ly + 36);
      ctx.closePath();
      ctx.fill();
    }

    if (sprite && sprite.complete && sprite.naturalWidth > 0) {
      ctx.drawImage(sprite, x - drawW * 0.5, vy - drawH + 4, drawW, drawH);
    } else {
      ctx.fillStyle = '#5c6650';
      ctx.strokeStyle = '#090A08';
      ctx.lineWidth = 2;
      ctx.fillRect(x - drawW * 0.45, vy - drawH * 0.7, drawW * 0.9, drawH * 0.6);
      ctx.strokeRect(x - drawW * 0.45, vy - drawH * 0.7, drawW * 0.9, drawH * 0.6);
    }

    // Exhaust puffs when moving on motorized rig
    if (moving && veh.maxFuel > 0) {
      for (let i = 0; i < 3; i++) {
        const age = ((this.time * 2.4 + i * 0.33) % 1);
        const px = x - drawW * 0.48 - age * 46;
        const py = vy - 10 - age * 14;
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

  drawWeather(ctx, w, h, zoneId, dt, isMoving = false) {
    const driveWind = isMoving ? 140 : 0;

    for (const p of this.particles) {
      const parallax = 0.3 + p.depth * 0.9;
      const alphaBase = 0.22 + p.depth * 0.48;

      if (zoneId === 'permafrost') {
        p.x -= (40 * p.speed + driveWind * parallax + p.drift) * dt;
        p.y += (85 * p.speed + Math.sin(this.time * 1.5 + p.phase) * 10) * dt;
        if (p.x < 0) {
          p.x += 1000;
          p.y = Math.random() * 500;
        } else if (p.x >= 1000) {
          p.x -= 1000;
        }
        if (p.y >= 500) {
          p.y -= 500;
          p.x = Math.random() * 1000;
        }
        ctx.fillStyle = `rgba(223, 216, 200, ${alphaBase.toFixed(2)})`;
        ctx.fillRect((p.x / 1000) * w, (p.y / 500) * h, p.size, p.size);
      } else if (zoneId === 'fungal') {
        const sway = Math.sin(this.time * 1.8 + p.phase) * 18 * p.depth;
        p.x += (16 * p.speed + sway - driveWind * 0.6 * parallax) * dt;
        p.y -= 24 * p.speed * dt;
        if (p.x < 0) p.x += 1000;
        if (p.x >= 1000) p.x -= 1000;
        if (p.y < 0) {
          p.y += 500;
          p.x = Math.random() * 1000;
        }
        ctx.fillStyle = `rgba(110, 143, 82, ${(alphaBase * 0.85).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc((p.x / 1000) * w, (p.y / 500) * h, p.size * 0.85, 0, Math.PI * 2);
        ctx.fill();
      } else {
        p.x -= (150 * p.speed + driveWind * parallax) * dt;
        p.y += (14 * p.speed + Math.sin(this.time * 2.2 + p.phase) * 8) * dt;
        if (p.x < 0) {
          p.x += 1000;
          p.y = Math.random() * 500;
        }
        if (p.y >= 500) {
          p.y -= 500;
          p.x = Math.random() * 1000;
        }
        ctx.fillStyle = `rgba(217, 155, 38, ${(alphaBase * 0.65).toFixed(2)})`;
        ctx.fillRect((p.x / 1000) * w, (p.y / 500) * h, p.size * (2.0 + p.depth * 1.8), 1.2);
      }
    }
  }
}
