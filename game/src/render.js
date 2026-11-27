// Everything the player sees, drawn with canvas paths: the turkey, the
// farmer, the farm, the kitchen yard and the forest gate, plus the HUD and
// the title and end screens. No images, no fonts from the network.
import { VIEW, TURKEY, FARMER, ZONES } from './config.js';
import {
  KIND_FENCE, KIND_BALE, KIND_OVEN, KIND_LINE, KIND_KNIFE_GROUND, KIND_KNIFE_FALL,
  KIND_PUMPKIN, KIND_HAYSTACK, KIND_CORN, KIND_CRANBERRY, KIND_FEATHER, KIND_GATE,
} from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_PAUSE = 'pause';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = 'bold', font = 'system-ui, sans-serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function outlineText(ctx, str, x, y, size, color, stroke, align = 'center', weight = '900') {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 9);
  ctx.strokeStyle = stroke;
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

// --- Backgrounds ---------------------------------------------------------

function drawSky(ctx, zone, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, zone.sky[0]);
  grad.addColorStop(0.62, zone.sky[1]);
  grad.addColorStop(1, '#7a4a26');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Low autumn sun.
  ctx.fillStyle = '#fff3c4';
  ellipse(ctx, 1080, 110, 52, 52);
  ctx.fillStyle = 'rgba(255, 243, 196, 0.35)';
  ellipse(ctx, 1080, 110, 78, 78);
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255, 250, 235, 0.85)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 340 + time * 12) % 1500) - 120;
    const cy = 70 + i * 42;
    ellipse(ctx, cx, cy, 64, 20);
    ellipse(ctx, cx + 44, cy + 6, 48, 16);
    ellipse(ctx, cx - 46, cy + 8, 42, 14);
  }
  // Rolling hills, two layers.
  ctx.fillStyle = zone.hill;
  ctx.beginPath();
  ctx.moveTo(0, 480);
  for (let x = 0; x <= VIEW.width; x += 80) {
    ctx.lineTo(x, 470 + Math.sin((x + time * 20) * 0.004) * 22);
  }
  ctx.lineTo(VIEW.width, VIEW.height);
  ctx.lineTo(0, VIEW.height);
  ctx.closePath();
  ctx.fill();
}

function drawScenery(ctx, zone, distancePx) {
  // Fence posts and trees scrolling at half speed, then the ground.
  const off = distancePx * 0.5;
  ctx.fillStyle = '#6b4a2a';
  for (let i = -1; i < 9; i += 1) {
    const x = i * 170 - (off % 170);
    ctx.fillRect(x, 520, 10, 64);
    ctx.fillRect(x - 80, 540, 170, 8);
    ctx.fillRect(x - 80, 562, 170, 8);
  }
  const off2 = distancePx * 0.8;
  for (let i = -1; i < 7; i += 1) {
    const x = i * 230 - (off2 % 230);
    drawTree(ctx, x, 560, i % 2 === 0);
  }
  if (zone.name === 'PUMPKIN PATCH' || zone.name === 'KITCHEN YARD') {
    drawBarn(ctx, 980 - (off % 1900), 470);
  }
  if (zone.name === 'KITCHEN YARD') {
    drawKitchenHouse(ctx, 420 - (off % 1700), 430);
  }
  ctx.fillStyle = zone.ground;
  ctx.fillRect(0, VIEW.groundY, VIEW.width, VIEW.height - VIEW.groundY);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(0, VIEW.groundY, VIEW.width, 6);
  // Grass tufts and fallen leaves on the ground.
  ctx.fillStyle = '#7d8f43';
  for (let i = 0; i < 26; i += 1) {
    const x = (i * 97 - (distancePx % 97) + 1300) % 1300;
    ctx.fillRect(x, VIEW.groundY + 24 + (i % 5) * 16, 3, 12);
    ctx.fillRect(x + 5, VIEW.groundY + 24 + (i % 5) * 16, 3, 9);
  }
  ctx.fillStyle = '#d97b2e';
  for (let i = 0; i < 12; i += 1) {
    const x = (i * 173 - (distancePx % 173) + 1300) % 1300;
    ellipse(ctx, x, VIEW.groundY + 90 + (i % 4) * 18, 7, 4);
  }
}

function drawTree(ctx, x, baseY, orange) {
  ctx.fillStyle = '#5d3d22';
  ctx.fillRect(x - 6, baseY - 70, 12, 70);
  ctx.fillStyle = orange ? '#c96a1e' : '#7d8f43';
  ellipse(ctx, x, baseY - 96, 52, 40);
  ellipse(ctx, x - 34, baseY - 74, 34, 26);
  ellipse(ctx, x + 34, baseY - 74, 34, 26);
  ctx.fillStyle = orange ? '#e8892e' : '#93a854';
  ellipse(ctx, x, baseY - 108, 34, 24);
}

function drawBarn(ctx, x, baseY) {
  if (x < -260 || x > VIEW.width + 60) return;
  ctx.fillStyle = '#a83c22';
  ctx.fillRect(x, baseY - 110, 200, 110);
  ctx.fillStyle = '#7e2c18';
  ctx.beginPath();
  ctx.moveTo(x - 14, baseY - 108);
  ctx.lineTo(x + 100, baseY - 168);
  ctx.lineTo(x + 214, baseY - 108);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5d3d22';
  ctx.fillRect(x + 78, baseY - 62, 44, 62);
  ctx.strokeStyle = '#e8d8b0';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 78, baseY - 62);
  ctx.lineTo(x + 122, baseY);
  ctx.moveTo(x + 122, baseY - 62);
  ctx.lineTo(x + 78, baseY);
  ctx.stroke();
}

function drawKitchenHouse(ctx, x, baseY) {
  if (x < -300 || x > VIEW.width + 60) return;
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(x, baseY - 130, 240, 130);
  ctx.fillStyle = '#8a3b2e';
  ctx.beginPath();
  ctx.moveTo(x - 16, baseY - 128);
  ctx.lineTo(x + 120, baseY - 196);
  ctx.lineTo(x + 256, baseY - 128);
  ctx.closePath();
  ctx.fill();
  // Chimney with a curl of smoke.
  ctx.fillStyle = '#7a6a58';
  ctx.fillRect(x + 180, baseY - 210, 30, 60);
  ctx.fillStyle = 'rgba(240,240,240,0.7)';
  ellipse(ctx, x + 195, baseY - 230, 16, 10);
  ellipse(ctx, x + 205, baseY - 252, 12, 8);
  // Warm lit windows.
  ctx.fillStyle = '#ffd94a';
  ctx.fillRect(x + 30, baseY - 96, 44, 44);
  ctx.fillRect(x + 150, baseY - 96, 44, 44);
  ctx.strokeStyle = '#5d3d22';
  ctx.lineWidth = 4;
  ctx.strokeRect(x + 30, baseY - 96, 44, 44);
  ctx.strokeRect(x + 150, baseY - 96, 44, 44);
}

// --- Characters and props ------------------------------------------------

function drawTurkey(ctx, x, bottomY, phase, sliding, hidden, blink) {
  // (x, bottomY) is the centre of the turkey's feet on the ground line.
  if (hidden) return;
  if (blink) return;
  const bob = sliding ? 0 : Math.sin(phase) * 3;
  ctx.save();
  ctx.translate(x, bottomY - 16 + bob);
  if (sliding) {
    // Low slide: body flattened, head tucked forward, tail up.
    ctx.fillStyle = '#b5651d';
    ellipse(ctx, -14, -16, 12, 20);
    ctx.fillStyle = '#7a4a21';
    ellipse(ctx, 2, -10, 32, 13);
    ctx.fillStyle = '#5d3d1a';
    ctx.beginPath();
    ctx.ellipse(0, -10, 18, 7, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9c9a8';
    ellipse(ctx, 32, -16, 11, 9);
    ctx.fillStyle = '#e8a020';
    ctx.beginPath();
    ctx.moveTo(40, -18);
    ctx.lineTo(52, -14);
    ctx.lineTo(40, -11);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ellipse(ctx, 33, -18, 2.4, 3);
    ctx.strokeStyle = '#e8a020';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, 2);
    ctx.lineTo(6, 12);
    ctx.moveTo(10, 2);
    ctx.lineTo(20, 12);
    ctx.stroke();
    ctx.restore();
    return;
  }
  // Tail fan.
  const featherColors = ['#b5651d', '#d97b2e', '#8a5a2e', '#e8a34c', '#a34d1e'];
  for (let i = 0; i < 5; i += 1) {
    const angle = -0.9 + i * 0.45;
    ctx.save();
    ctx.translate(6, -26);
    ctx.rotate(angle);
    ctx.fillStyle = featherColors[i];
    ellipse(ctx, 0, -26, 9, 26);
    ctx.fillStyle = '#f2e3c0';
    ellipse(ctx, 0, -40, 4, 10);
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = '#7a4a21';
  ellipse(ctx, 0, -22, 30, 26);
  ctx.fillStyle = '#8a5a2e';
  ellipse(ctx, -4, -18, 22, 18);
  // Wing.
  ctx.fillStyle = '#5d3d1a';
  ctx.beginPath();
  ctx.ellipse(-6, -20, 16, 10, -0.4, 0, Math.PI * 2);
  ctx.fill();
  // Head and neck.
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(20, -58, 12, 36);
  ctx.fillStyle = '#d9c9a8';
  ellipse(ctx, 28, -60, 13, 12);
  // Beak and wattle.
  ctx.fillStyle = '#e8a020';
  ctx.beginPath();
  ctx.moveTo(38, -62);
  ctx.lineTo(52, -57);
  ctx.lineTo(38, -53);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c94f2e';
  ellipse(ctx, 34, -48, 4, 8);
  // Eye.
  ctx.fillStyle = '#1a1a1a';
  ellipse(ctx, 30, -63, 2.6, 3.4);
  ctx.fillStyle = '#ffffff';
  ellipse(ctx, 31, -64, 1, 1.4);
  // Legs, running.
  const legSwing = Math.sin(phase) * 10;
  ctx.strokeStyle = '#e8a020';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, 2);
  ctx.lineTo(-8 + legSwing, 16);
  ctx.moveTo(8, 2);
  ctx.lineTo(8 - legSwing, 16);
  ctx.stroke();
  ctx.restore();
}

function drawFarmer(ctx, x, y, phase, state) {
  const bob = Math.abs(Math.sin(phase)) * 4;
  ctx.save();
  ctx.translate(x, y - bob);
  // Legs.
  const swing = Math.sin(phase) * 12;
  ctx.strokeStyle = '#3a4a6b';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -52);
  ctx.lineTo(-6 + swing, 0);
  ctx.moveTo(6, -52);
  ctx.lineTo(6 - swing, 0);
  ctx.stroke();
  // Overalls.
  ctx.fillStyle = '#3a5a8a';
  ctx.fillRect(-16, -104, 32, 54);
  ctx.fillStyle = '#c94f2e';
  ctx.fillRect(-16, -104, 32, 12);
  // Shirt arms pumping.
  ctx.strokeStyle = '#e8e0c8';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(-14, -96);
  ctx.lineTo(-26, -70 - swing * 0.5);
  ctx.moveTo(14, -96);
  ctx.lineTo(26, -70 + swing * 0.5);
  ctx.stroke();
  // Head, beard, straw hat.
  ctx.fillStyle = '#e8b88a';
  ellipse(ctx, 0, -118, 15, 14);
  ctx.fillStyle = '#e8e0c8';
  ellipse(ctx, 0, -106, 12, 7);
  ctx.fillStyle = '#d9a020';
  ctx.beginPath();
  ctx.moveTo(-30, -126);
  ctx.lineTo(30, -126);
  ctx.lineTo(16, -138);
  ctx.lineTo(-16, -138);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-12, -152, 24, 16);
  // Angry eyes.
  ctx.fillStyle = '#1a1a1a';
  ellipse(ctx, -6, -120, 2.4, 3);
  ellipse(ctx, 6, -120, 2.4, 3);
  ctx.strokeStyle = '#1a1a1a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-10, -126);
  ctx.lineTo(-2, -123);
  ctx.moveTo(10, -126);
  ctx.lineTo(2, -123);
  ctx.stroke();
  // Pitchfork held high.
  ctx.strokeStyle = '#8a6a3a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(24, -66);
  ctx.lineTo(40, -150);
  ctx.stroke();
  ctx.strokeStyle = '#c0c0c0';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(40 + i * 7, -150);
    ctx.lineTo(40 + i * 7, -168);
    ctx.stroke();
  }
  if (state === 'close') {
    text(ctx, '!', 52, -150, 34, '#ff3b2e', 'center', '900');
  }
  ctx.restore();
}

function drawOven(ctx, x, y, w, h, seed) {
  ctx.fillStyle = '#2b2b30';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.fillStyle = '#45454c';
  roundRect(ctx, x + 8, y + 10, w - 16, 54, 6);
  ctx.fill();
  // Glowing door window with a pie inside.
  const flicker = 0.75 + Math.sin(seed * 7 + Date.now() / 300) * 0.25;
  ctx.fillStyle = `rgba(255, ${Math.floor(140 * flicker)}, 40, 0.95)`;
  roundRect(ctx, x + 18, y + 22, w - 36, 30, 5);
  ctx.fill();
  ctx.fillStyle = '#8a5a2e';
  ellipse(ctx, x + w / 2, y + 40, 16, 7);
  ctx.fillStyle = '#e8d8b0';
  ellipse(ctx, x + w / 2, y + 38, 12, 4);
  // Door handle and legs.
  ctx.fillStyle = '#c0c0c0';
  ctx.fillRect(x + 14, y + 70, w - 28, 7);
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(x + 10, y + h - 12, 10, 12);
  ctx.fillRect(x + w - 20, y + h - 12, 10, 12);
  // Chimney.
  ctx.fillStyle = '#2b2b30';
  ctx.fillRect(x + w - 30, y - 26, 20, 26);
  text(ctx, 'HOT!', x + w / 2, y - 14, 20, '#ff6b3d', 'center', '900');
}

function drawKnife(ctx, x, y, falling) {
  ctx.save();
  ctx.translate(x + 13, y + 29);
  if (falling) ctx.rotate(0.5);
  // Blade.
  ctx.fillStyle = '#d8dce2';
  ctx.beginPath();
  ctx.moveTo(-8, -26);
  ctx.lineTo(8, -26);
  ctx.lineTo(6, 14);
  ctx.lineTo(0, 24);
  ctx.lineTo(-6, 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-5, -24, 3, 34);
  // Handle.
  ctx.fillStyle = '#3a2a1a';
  roundRect(ctx, -7, -40, 14, 16, 4);
  ctx.fill();
  ctx.restore();
  if (!falling) {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ellipse(ctx, x + 13, y + 56, 18, 4);
  }
}

function drawFence(ctx, x, y, w, h) {
  ctx.fillStyle = '#8a6a3a';
  ctx.fillRect(x + 4, y + 8, 8, h - 8);
  ctx.fillRect(x + w - 12, y + 8, 8, h - 8);
  ctx.fillRect(x, y + 18, w, 9);
  ctx.fillRect(x, y + 44, w, 9);
  ctx.fillStyle = '#a8814a';
  ctx.fillRect(x, y + 18, w, 3);
}

function drawBale(ctx, x, y, w, h) {
  ctx.fillStyle = '#d9a83e';
  ellipse(ctx, x + w / 2, y + h / 2, w / 2, h / 2);
  ctx.fill();
  ctx.strokeStyle = '#a8814a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h / 2, w / 2 - 6, h / 2 - 6, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h / 2, w / 4, h / 4, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawPumpkin(ctx, x, y, w, h, seed) {
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i === 1 ? '#e8892e' : '#d97b2e';
    ellipse(ctx, x + w / 2 + (i - 1) * 20, y + h / 2 + 4, 18, h / 2 - 4);
  }
  ctx.fillStyle = '#4f7038';
  ctx.fillRect(x + w / 2 - 3, y - 6, 6, 12);
  ctx.fillStyle = '#1a1a1a';
  ellipse(ctx, x + w / 2 - 8, y + h / 2 - 4, 2.5, 3.5);
  ellipse(ctx, x + w / 2 + 8, y + h / 2 - 4, 2.5, 3.5);
}

function drawLine(ctx, x, y, w, h) {
  // A washing line strung between two posts: slide under it.
  ctx.fillStyle = '#6b4a2a';
  ctx.fillRect(x + 2, y, 7, h);
  ctx.fillRect(x + w - 9, y, 7, h);
  ctx.strokeStyle = '#e8e0c8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 5, y + 8);
  ctx.quadraticCurveTo(x + w / 2, y + 26, x + w - 5, y + 8);
  ctx.stroke();
  // A dangling apron and a sock on the line.
  ctx.fillStyle = '#c94f2e';
  ctx.fillRect(x + 14, y + 20, 18, 26);
  ctx.fillStyle = '#3a5a8a';
  ctx.fillRect(x + w - 34, y + 22, 14, 18);
}

function drawHaystack(ctx, x, y, w, h, seed) {
  ctx.fillStyle = '#d9b84a';
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.quadraticCurveTo(x + w / 2, y - 30, x + w, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#a8814a';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + 14 + i * 16, y + h - 8);
    ctx.quadraticCurveTo(x + 20 + i * 16, y + 40, x + 26 + i * 16, y + h - 4);
    ctx.stroke();
  }
  // A little doorway of shadow: the hiding spot.
  ctx.fillStyle = 'rgba(60,40,10,0.55)';
  ellipse(ctx, x + w / 2, y + h - 22, 26, 20);
  text(ctx, 'HIDE!  (press DOWN)', x + w / 2, y - 26, 17, '#fff2c0', 'center', '900');
}

function drawGate(ctx, x, y, w, h) {
  ctx.fillStyle = '#4f7038';
  ctx.fillRect(x - 14, y, 16, h);
  ctx.fillRect(x + w - 2, y, 16, h);
  ctx.fillStyle = '#8a6a3a';
  ctx.fillRect(x - 14, y - 8, w + 28, 14);
  text(ctx, 'FOREST  •  FREEDOM', x + w / 2, y - 26, 20, '#e8f5c8', 'center', '900');
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(x, y + 20, w, h - 20);
}

function drawPickup(ctx, p, time) {
  const y = p.y + Math.sin(p.bob) * 5;
  if (p.kind === KIND_CORN) {
    ctx.fillStyle = '#ffd94a';
    ellipse(ctx, p.x, y, 12, 18);
    ctx.strokeStyle = '#c9a020';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(p.x + i * 6, y - 14);
      ctx.lineTo(p.x + i * 6, y + 14);
      ctx.stroke();
    }
    ctx.fillStyle = '#4f7038';
    ellipse(ctx, p.x - 6, y - 20, 8, 5);
    ellipse(ctx, p.x + 6, y - 20, 8, 5);
  } else if (p.kind === KIND_CRANBERRY) {
    ctx.fillStyle = '#c92e4a';
    ellipse(ctx, p.x, y, 9, 9);
    ctx.fillStyle = '#ff6b85';
    ellipse(ctx, p.x - 3, y - 3, 3, 3);
  } else {
    // Golden feather.
    ctx.save();
    ctx.translate(p.x, y);
    ctx.rotate(Math.sin(time * 2 + p.bob) * 0.3);
    ctx.fillStyle = '#ffd94a';
    ellipse(ctx, 0, 0, 7, 20);
    ctx.fillStyle = '#fff2c0';
    ellipse(ctx, 0, -8, 3, 10);
    ctx.restore();
  }
}

// --- HUD and screens -----------------------------------------------------

function drawHud(ctx, s, best) {
  // Top bar.
  ctx.fillStyle = 'rgba(30, 18, 8, 0.55)';
  roundRect(ctx, 16, 12, 1248, 64, 12);
  ctx.fill();
  text(ctx, `SCORE  ${Math.floor(s.score)}`, 36, 44, 26, '#fff2c0', 'left', '900');
  text(ctx, `DISTANCE  ${Math.floor(s.metres)} m / ${1500} m`, 330, 44, 26, '#ffe9b0', 'left', '900');
  text(ctx, s.zone.name, 760, 44, 22, '#ffd94a', 'left', '900');
  // Hearts.
  for (let i = 0; i < 3; i += 1) {
    const cx = 1120 + i * 40;
    ctx.fillStyle = i < s.lives ? '#ff4d6d' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.moveTo(cx, 52);
    ctx.bezierCurveTo(cx - 14, 38, cx - 22, 50, cx, 62);
    ctx.bezierCurveTo(cx + 22, 50, cx + 14, 38, cx, 52);
    ctx.fill();
  }
  text(ctx, `BEST ${Math.floor(Math.max(best, s.score))}`, 1000, 44, 20, '#fff2c0', 'left', '700');
  // Farmer proximity gauge.
  const frac = Math.max(0, Math.min(1, s.gap / 520));
  ctx.fillStyle = 'rgba(30, 18, 8, 0.55)';
  roundRect(ctx, 16, 88, 300, 30, 10);
  ctx.fill();
  text(ctx, 'FARMER', 28, 103, 15, '#fff2c0', 'left', '900');
  ctx.fillStyle = frac < 0.25 ? '#ff3b2e' : frac < 0.5 ? '#ff9e2e' : '#7ec850';
  roundRect(ctx, 108, 94, 180 * frac, 18, 6);
  ctx.fill();
  if (s.gap < FARMER.closeWarning) {
    const blink = Math.floor(Date.now() / 250) % 2 === 0;
    if (blink) outlineText(ctx, 'HE IS RIGHT BEHIND YOU!', 640, 130, 26, '#ff3b2e', '#4a0e08');
  }
  // Escape progress bar along the bottom.
  const prog = Math.min(1, s.metres / 1500);
  ctx.fillStyle = 'rgba(30, 18, 8, 0.55)';
  roundRect(ctx, 240, 684, 800, 18, 9);
  ctx.fill();
  ctx.fillStyle = '#ffd94a';
  roundRect(ctx, 240, 684, 800 * prog, 18, 9);
  ctx.fill();
  // A little gold marker for the turkey's position on the run.
  const mx = 240 + 800 * prog;
  ctx.fillStyle = '#ffd94a';
  ellipse(ctx, mx, 693, 11, 11);
  ctx.strokeStyle = '#7a3a08';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(mx, 693, 11, 0, Math.PI * 2);
  ctx.stroke();
  text(ctx, 'FOREST GATE', 1060, 693, 14, '#fff2c0', 'left', '900');
}

function drawButton(ctx, label, x, y, w, h, hot) {
  ctx.fillStyle = hot ? '#ff9e2e' : '#e8892e';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = '#7a3a08';
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 12);
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, 26, '#fff8e8', 'center', '900');
}

export function drawTitle(ctx, world, best) {
  const s = world.state;
  drawSky(ctx, ZONES[0], s.time);
  drawScenery(ctx, ZONES[0], s.metres * 12);
  // A posed turkey and a distant farmer on the title scene.
  drawTurkey(ctx, 320, VIEW.groundY, s.time * 2, false, false, false);
  drawFarmer(ctx, 1010, VIEW.groundY, s.time * 2 + 1, 'chase');
  // Title panel.
  ctx.fillStyle = 'rgba(30, 18, 8, 0.62)';
  roundRect(ctx, 240, 96, 800, 300, 20);
  ctx.fill();
  outlineText(ctx, 'GOBBLE DASH', 640, 170, 84, '#ffd94a', '#5d2a08');
  outlineText(ctx, 'The Great Thanksgiving Escape', 640, 238, 32, '#fff2c0', '#5d2a08');
  text(ctx, 'Thanksgiving is coming. The farmer has the oven hot', 640, 292, 22, '#ffe9b0');
  text(ctx, 'and the carving knife out. Run, little turkey, run!', 640, 322, 22, '#ffe9b0');
  text(ctx, 'SPACE / CLICK jump  •  DOWN slide & hide in haystacks', 640, 352, 19, '#fff2c0');
  text(ctx, 'RIGHT burst  •  LEFT slow down  •  P pause  •  M mute', 640, 380, 19, '#fff2c0');
  drawButton(ctx, '▶  START THE ESCAPE', 440, 430, 400, 64, true);
  text(ctx, `Best escape yet: ${Math.floor(best)} points`, 640, 530, 20, '#fff2c0');
  text(ctx, 'Escape 1500 m to the forest gate. 3 lives. Corn is courage.', 640, 566, 18, '#ffe9b0');
}

export function drawOver(ctx, world, best) {
  const s = world.state;
  drawSky(ctx, s.zone, s.time);
  drawScenery(ctx, s.zone, s.metres * 12);
  if (s.escaped) {
    drawTurkey(ctx, 1060, VIEW.groundY, s.time * 2, false, false, false);
    drawTree(ctx, 420, 600, false);
    drawTree(ctx, 880, 600, true);
  } else {
    drawTurkey(ctx, 300, VIEW.groundY, 0, false, false, false);
    drawFarmer(ctx, 990, VIEW.groundY, 0, 'close');
  }
  ctx.fillStyle = 'rgba(30, 18, 8, 0.68)';
  roundRect(ctx, 280, 110, 720, 330, 20);
  ctx.fill();
  if (s.escaped) {
    outlineText(ctx, 'ESCAPED!', 640, 180, 72, '#7ec850', '#1e3d0e');
    text(ctx, 'You made it to the forest. No Thanksgiving dinner today!', 640, 250, 23, '#fff2c0');
  } else {
    outlineText(ctx, 'CAUGHT!', 640, 180, 72, '#ff6b4a', '#4a0e08');
    text(ctx, s.lives <= 0 ? 'Three strikes, and the farmer finally grabbed you.' : 'The farmer caught up with you.', 640, 250, 23, '#fff2c0');
  }
  text(ctx, `SCORE  ${Math.floor(s.score)}    DISTANCE  ${Math.floor(s.metres)} m    BEST  ${Math.floor(Math.max(best, s.score))}`, 640, 306, 24, '#ffd94a');
  text(ctx, s.escaped ? 'The woods are yours. Gobble freely.' : 'Tip: corn feeds your legs, haystacks hide you, burst on the straights.', 640, 344, 20, '#ffe9b0');
  text(ctx, s.escaped ? 'You escaped with all your feathers. The farmer is still looking.' : 'The oven stays hot. Try again, faster this time.', 640, 378, 20, '#ffe9b0');
  drawButton(ctx, '↻  RUN AGAIN  (R)', 440, 470, 400, 64, true);
  text(ctx, 'Press R, Enter, or click the button', 640, 566, 18, '#fff2c0');
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(20, 12, 4, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  outlineText(ctx, 'PAUSED', 640, 300, 64, '#fff2c0', '#2a1a08');
  text(ctx, 'Press P to keep running', 640, 370, 24, '#ffe9b0');
}

export function drawWorld(ctx, world, time) {
  const s = world.state;
  const distancePx = s.metres * 12;
  drawSky(ctx, s.zone, time);
  drawScenery(ctx, s.zone, distancePx);
  // Pickups behind obstacles, obstacles, then the turkey and farmer.
  for (const p of s.pickups) drawPickup(ctx, p, time);
  for (const o of s.obstacles) {
    if (o.kind === KIND_FENCE) drawFence(ctx, o.x, o.y, o.w, o.h);
    else if (o.kind === KIND_BALE) drawBale(ctx, o.x, o.y, o.w, o.h);
    else if (o.kind === KIND_OVEN) drawOven(ctx, o.x, o.y, o.w, o.h, o.seed);
    else if (o.kind === KIND_LINE) drawLine(ctx, o.x, o.y, o.w, o.h);
    else if (o.kind === KIND_PUMPKIN) drawPumpkin(ctx, o.x, o.y, o.w, o.h, o.seed);
    else if (o.kind === KIND_HAYSTACK) drawHaystack(ctx, o.x, o.y, o.w, o.h, o.seed);
    else if (o.kind === KIND_GATE) drawGate(ctx, o.x, o.y, o.w, o.h);
    else if (o.kind === KIND_KNIFE_GROUND) drawKnife(ctx, o.x, o.y, false);
    else if (o.kind === KIND_KNIFE_FALL) drawKnife(ctx, o.x, o.y, true);
  }
  // Dust puffs at the turkey's feet.
  for (const p of s.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ellipse(ctx, p.x, p.y, p.size, p.size * 0.7);
  }
  ctx.globalAlpha = 1;
  // Farmer, behind the turkey.
  const farmerX = TURKEY.x - s.gap;
  if (farmerX > -160) {
    drawFarmer(ctx, farmerX, VIEW.groundY, s.turkey.runPhase * 1.15 + 2, s.farmerState);
  }
  // The turkey.
  const t = s.turkey;
  const blink = t.invulnerableTimer > 0 && Math.floor(time * 12) % 2 === 0;
  if (t.hidden) {
    text(ctx, '…', TURKEY.x + 32, VIEW.groundY - 190, 30, '#fff2c0', 'center', '900');
  } else {
    drawTurkey(ctx, TURKEY.x + 32, t.y + TURKEY.height, t.runPhase, t.sliding, false, blink);
  }
  // Floating score texts.
  for (const f of s.floats) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    text(ctx, f.text, f.x, f.y, 20, f.color, 'center', '900');
  }
  ctx.globalAlpha = 1;
  drawHud(ctx, s, s.best);
}
