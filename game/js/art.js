/* The Last Light — art.js
   Every picture in the game is painted here in code: the cottage, the
   lantern room, the keeper, the cat, the portraits and the inventory
   icons. No image files are loaded; the canvas is the canvas. The look
   is a soft storybook painting: layered gradients, warm lamplight
   against a cold storm, and characters that read by silhouette. */

'use strict';

const Art = (function () {
  const W = 1280;
  const H = 720;
  const SCENE_TOP = 40;
  const SCENE_BOTTOM = 580;

  function rr(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  function ellipse(g, x, y, rx, ry) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  }

  function vgrad(g, x0, y0, x1, y1, stops) {
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(function (s) { gr.addColorStop(s[0], s[1]); });
    return gr;
  }

  function rgrad(g, x, y, r0, r1, stops) {
    const gr = g.createRadialGradient(x, y, r0, x, y, r1);
    stops.forEach(function (s) { gr.addColorStop(s[0], s[1]); });
    return gr;
  }

  function vignette(g) {
    const gr = g.createRadialGradient(640, 340, 260, 640, 340, 760);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(1, 'rgba(10,8,6,0.42)');
    g.fillStyle = gr;
    g.fillRect(0, SCENE_TOP, W, SCENE_BOTTOM - SCENE_TOP);
  }

  /* ---------------- storm sky, sea and rain (shared) ---------------- */

  function stormSky(g, x, y, w, h, t, flash) {
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    const base = vgrad(g, x, y, x, y + h, [
      [0, flash > 0 ? '#5a6a8c' : '#232c42'],
      [0.55, flash > 0 ? '#3d4a68' : '#1a2233'],
      [1, '#0e1420'],
    ]);
    g.fillStyle = base;
    g.fillRect(x, y, w, h);
    // drifting cloud bellies
    g.fillStyle = flash > 0 ? 'rgba(140,150,180,0.25)' : 'rgba(90,100,130,0.20)';
    for (let i = 0; i < 4; i++) {
      const cx = x + ((i * 173 + t * 6) % (w + 120)) - 60;
      const cy = y + 26 + i * 22;
      ellipse(g, cx, cy, 90, 20);
      g.fill();
      ellipse(g, cx + 50, cy + 8, 60, 15);
      g.fill();
    }
    // sea at the bottom of the window
    const seaY = y + h * 0.72;
    g.fillStyle = vgrad(g, x, seaY, x, y + h, [[0, '#1d2f45'], [1, '#0a121e']]);
    g.fillRect(x, seaY, w, y + h - seaY);
    g.strokeStyle = 'rgba(150,180,210,0.35)';
    g.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      const wy = seaY + 8 + i * 12;
      for (let px = x; px <= x + w; px += 14) {
        const yy = wy + Math.sin(px * 0.05 + t * 1.4 + i * 2) * 2.5;
        if (px === x) g.moveTo(px, yy); else g.lineTo(px, yy);
      }
      g.stroke();
    }
    g.restore();
  }

  function drawBoat(g, x, y, scale, t) {
    g.save();
    g.translate(x, y + Math.sin(t * 1.2) * 2);
    g.scale(scale, scale);
    g.fillStyle = '#2c2118';
    g.beginPath();
    g.moveTo(-26, 0); g.lineTo(26, 0); g.lineTo(18, 10); g.lineTo(-18, 10);
    g.closePath(); g.fill();
    g.fillStyle = '#4a3626';
    g.fillRect(-2, -26, 3, 26);
    g.fillStyle = '#d8c9a8';
    g.beginPath();
    g.moveTo(1, -25); g.lineTo(1, -4); g.lineTo(18, -4);
    g.closePath(); g.fill();
    // the boat's own small lamp, the reason the light matters
    g.fillStyle = '#ffd98a';
    g.beginPath(); g.arc(0, -30, 3, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,217,138,0.35)';
    g.beginPath(); g.arc(0, -30, 8, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  function rainIn(g, x, y, w, h, t, count) {
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.strokeStyle = 'rgba(180,200,230,0.4)';
    g.lineWidth = 1.2;
    for (let i = 0; i < count; i++) {
      const rx = x + ((i * 97 + 13) % w);
      const ry = y + ((i * 61 + t * 260) % h);
      g.beginPath();
      g.moveTo(rx, ry);
      g.lineTo(rx - 5, ry + 16);
      g.stroke();
    }
    g.restore();
  }

  // A four-pointed sparkle star, gold and twinkling: the sign that
  // something here can be used. Never an X, which reads as "no".
  function glint(g, x, y, t, phase) {
    const a = 0.45 + 0.45 * Math.abs(Math.sin(t * 2 + phase));
    const s = 8 + 3.5 * Math.sin(t * 2 + phase);
    g.save();
    g.translate(x, y);
    g.fillStyle = 'rgba(255,240,190,' + (a * 0.22).toFixed(3) + ')';
    g.beginPath(); g.arc(0, 0, s * 1.4, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,230,150,' + a.toFixed(3) + ')';
    g.beginPath();
    g.moveTo(0, -s);
    g.quadraticCurveTo(2, -2, s, 0);
    g.quadraticCurveTo(2, 2, 0, s);
    g.quadraticCurveTo(-2, 2, -s, 0);
    g.quadraticCurveTo(-2, -2, 0, -s);
    g.fill();
    g.restore();
  }

  /* ---------------- the keeper and the cat ---------------- */

  function drawKeeper(g, x, y, facing, walkPhase, walking) {
    // y is the floor under her boots. About 96 px tall.
    g.save();
    g.translate(x, y);
    const bob = walking ? Math.abs(Math.sin(walkPhase)) * 3 : Math.sin(walkPhase * 0.5) * 1.2;
    g.translate(0, -bob);
    if (facing < 0) g.scale(-1, 1);
    // soft shadow
    g.fillStyle = 'rgba(0,0,0,0.30)';
    ellipse(g, 0, 2 + bob, 26, 6);
    g.fill();
    // legs / boots
    const swing = walking ? Math.sin(walkPhase) * 9 : 0;
    g.fillStyle = '#2e2620';
    g.fillRect(-11 + swing, -26, 9, 24);
    g.fillRect(3 - swing, -26, 9, 24);
    g.fillStyle = '#1c1712';
    g.fillRect(-13 + swing, -6, 13, 6);
    g.fillRect(1 - swing, -6, 13, 6);
    // yellow raincoat, flared
    g.fillStyle = '#e8a91c';
    g.beginPath();
    g.moveTo(-14, -24);
    g.quadraticCurveTo(-20, -58, -11, -66);
    g.lineTo(11, -66);
    g.quadraticCurveTo(20, -58, 14, -24);
    g.quadraticCurveTo(0, -18, -14, -24);
    g.closePath();
    g.fill();
    g.fillStyle = '#c98d12';
    g.fillRect(-14, -30, 28, 3);
    // red scarf, fluttering
    g.fillStyle = '#b3372e';
    g.fillRect(-10, -68, 20, 7);
    const flutter = Math.sin(walkPhase * 1.3) * 3;
    g.beginPath();
    g.moveTo(-8, -64);
    g.quadraticCurveTo(-22, -58 + flutter, -30, -52 + flutter);
    g.lineTo(-26, -46 + flutter);
    g.quadraticCurveTo(-14, -56, -6, -61);
    g.closePath();
    g.fill();
    // hood + face
    g.fillStyle = '#e8a91c';
    g.beginPath();
    g.arc(0, -76, 15, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#f2c9a0';
    g.beginPath();
    g.arc(3, -75, 10, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#e8a91c';
    g.beginPath();
    g.arc(0, -76, 15, Math.PI * 0.9, Math.PI * 2.1);
    g.fill();
    // eye
    g.fillStyle = '#241a12';
    g.beginPath(); g.arc(7, -76, 1.6, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  function drawCat(g, x, y, pose, t) {
    // pose: 'shelf' (curled tight) | 'rug' (sitting, eating) | 'proud' (sitting tall)
    g.save();
    g.translate(x, y);
    g.fillStyle = 'rgba(0,0,0,0.28)';
    ellipse(g, 0, 2, 34, 7);
    g.fill();
    const tailWave = Math.sin(t * 2.2) * 4;
    // tail
    g.strokeStyle = '#c96a28';
    g.lineWidth = 7;
    g.lineCap = 'round';
    g.beginPath();
    if (pose === 'shelf') {
      g.moveTo(-26, 0);
      g.quadraticCurveTo(-38, -6 + tailWave, -30, -14 + tailWave);
    } else {
      g.moveTo(24, -2);
      g.quadraticCurveTo(38, -14 + tailWave, 30, -26 + tailWave);
    }
    g.stroke();
    // body
    g.fillStyle = '#d97b2f';
    if (pose === 'shelf') {
      ellipse(g, 0, -8, 32, 15);
      g.fill();
      // stripes
      g.strokeStyle = '#a8541a';
      g.lineWidth = 3;
      for (let i = -2; i <= 2; i++) {
        g.beginPath();
        g.moveTo(i * 11 - 4, -21);
        g.lineTo(i * 11 - 2, -12);
        g.stroke();
      }
      // head tucked
      g.beginPath(); g.arc(24, -14, 12, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#d97b2f';
      g.beginPath(); g.moveTo(14, -24); g.lineTo(17, -34); g.lineTo(22, -25); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(26, -25); g.lineTo(30, -34); g.lineTo(33, -24); g.closePath(); g.fill();
      // closed eye
      g.strokeStyle = '#5a2c10';
      g.lineWidth = 1.6;
      g.beginPath(); g.arc(26, -14, 3, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
    } else {
      ellipse(g, 0, -14, 22, 20);
      g.fill();
      g.strokeStyle = '#a8541a';
      g.lineWidth = 3;
      for (let i = -1; i <= 1; i++) {
        g.beginPath();
        g.moveTo(i * 12 - 3, -30);
        g.lineTo(i * 12 - 1, -22);
        g.stroke();
      }
      // head
      g.fillStyle = '#d97b2f';
      g.beginPath(); g.arc(0, -38, 14, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.moveTo(-11, -47); g.lineTo(-8, -58); g.lineTo(-2, -49); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(2, -49); g.lineTo(8, -58); g.lineTo(11, -47); g.closePath(); g.fill();
      g.fillStyle = '#f2b88a';
      g.beginPath(); g.moveTo(-9, -52); g.lineTo(-7, -55); g.lineTo(-4, -51); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(4, -51); g.lineTo(7, -55); g.lineTo(9, -52); g.closePath(); g.fill();
      // eyes
      g.fillStyle = '#2c1c0e';
      g.beginPath(); g.arc(-5, -40, 2, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(5, -40, 2, 0, Math.PI * 2); g.fill();
      // nose + whiskers
      g.fillStyle = '#c95f7a';
      g.beginPath(); g.moveTo(-2, -34); g.lineTo(2, -34); g.lineTo(0, -31); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(240,220,200,0.8)';
      g.lineWidth = 1;
      [-1, 0, 1].forEach(function (k) {
        g.beginPath(); g.moveTo(-8, -33 + k * 2); g.lineTo(-22, -36 + k * 3); g.stroke();
        g.beginPath(); g.moveTo(8, -33 + k * 2); g.lineTo(22, -36 + k * 3); g.stroke();
      });
      if (pose === 'rug') {
        // fish on the floor in front of her
        g.fillStyle = '#9fb4c4';
        ellipse(g, 0, 2, 12, 4);
        g.fill();
        g.beginPath(); g.moveTo(11, 2); g.lineTo(18, -3); g.lineTo(18, 7); g.closePath(); g.fill();
      }
    }
    g.restore();
  }

  /* ---------------- cottage scene ---------------- */

  function drawCottage(g, S, t) {
    const flash = S.lightning;
    // wall
    g.fillStyle = vgrad(g, 0, SCENE_TOP, 0, 530, [[0, '#4a3423'], [0.6, '#5d422c'], [1, '#3c2a1c']]);
    g.fillRect(0, SCENE_TOP, W, 490);
    // plaster panels + beams
    g.fillStyle = 'rgba(0,0,0,0.12)';
    g.fillRect(0, 200, W, 4);
    g.fillStyle = '#2e1f14';
    [330, 660, 880].forEach(function (x) { g.fillRect(x, SCENE_TOP, 14, 480); });
    g.fillRect(0, SCENE_TOP, W, 10);
    // wainscot
    g.fillStyle = '#33241a';
    g.fillRect(0, 470, W, 50);
    g.fillStyle = 'rgba(255,220,160,0.08)';
    g.fillRect(0, 470, W, 3);
    // floor
    g.fillStyle = vgrad(g, 0, 520, 0, SCENE_BOTTOM, [[0, '#6b4a2e'], [1, '#4a3018']]);
    g.fillRect(0, 520, W, SCENE_BOTTOM - 520);
    g.strokeStyle = 'rgba(0,0,0,0.25)';
    g.lineWidth = 2;
    for (let x = 40; x < W; x += 90) {
      g.beginPath(); g.moveTo(x, 520); g.lineTo(x - 14, SCENE_BOTTOM); g.stroke();
    }
    g.fillStyle = 'rgba(0,0,0,0.18)';
    g.fillRect(0, 520, W, 3);

    /* window with the storm (right of centre) */
    const wx = 880, wy = 100, ww = 200, wh = 210;
    g.fillStyle = '#241a12';
    rr(g, wx - 10, wy - 10, ww + 20, wh + 20, 8);
    g.fill();
    stormSky(g, wx, wy, ww, wh, t, flash);
    drawBoat(g, wx + 150, wy + wh - 26, 0.7, t);
    rainIn(g, wx, wy, ww, wh, t, 26);
    g.strokeStyle = '#241a12';
    g.lineWidth = 8;
    g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); g.stroke();
    g.beginPath(); g.moveTo(wx, wy + wh / 2); g.lineTo(wx + ww, wy + wh / 2); g.stroke();
    if (flash > 0) {
      g.fillStyle = 'rgba(220,230,255,' + (flash * 0.25).toFixed(3) + ')';
      g.fillRect(wx, wy, ww, wh);
    }

    /* fireplace (left) */
    const fx = 70, fy = 250, fw = 220, fh = 270;
    g.fillStyle = '#453b33';
    rr(g, fx, fy, fw, fh, 10);
    g.fill();
    const stoneTones = ['#5d534a', '#6b6156', '#52483f', '#655b4f'];
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 3; j++) {
        g.fillStyle = stoneTones[(i + j * 2) % 4];
        rr(g, fx + 12 + i * 52, fy + 14 + j * 62, 44, 52, 4);
        g.fill();
      }
    }
    // firebox
    g.fillStyle = '#17100a';
    g.beginPath();
    g.moveTo(fx + 45, fy + fh);
    g.lineTo(fx + 45, fy + 150);
    g.quadraticCurveTo(fx + fw / 2, fy + 110, fx + fw - 45, fy + 150);
    g.lineTo(fx + fw - 45, fy + fh);
    g.closePath();
    g.fill();
    // fire glow + flames (tall, lively, warm)
    const flick = 0.75 + 0.25 * Math.sin(t * 9) * Math.sin(t * 5.3);
    const fireGlow = rgrad(g, fx + fw / 2, fy + fh - 30, 10, 200, [
      [0, 'rgba(255,170,60,' + (0.55 * flick).toFixed(3) + ')'],
      [1, 'rgba(255,120,30,0)'],
    ]);
    g.fillStyle = fireGlow;
    g.fillRect(fx - 70, fy + 20, fw + 140, fh + 60);
    drawFlames(g, fx + fw / 2, fy + fh - 6, t, flick);
    // logs
    g.fillStyle = '#3a2415';
    g.save();
    g.translate(fx + fw / 2, fy + fh - 10);
    g.rotate(0.12); g.fillRect(-42, -6, 84, 10);
    g.rotate(-0.24); g.fillRect(-42, -6, 84, 10);
    g.restore();
    // mantel + clock + candle
    g.fillStyle = '#2e1f14';
    g.fillRect(fx - 12, fy - 14, fw + 24, 18);
    g.fillStyle = '#8a6a3a';
    g.beginPath(); g.arc(fx + 55, fy - 34, 16, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#e8dcc0';
    g.beginPath(); g.arc(fx + 55, fy - 34, 12, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#2e1f14';
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(fx + 55, fy - 34); g.lineTo(fx + 55, fy - 43); g.stroke();
    g.beginPath(); g.moveTo(fx + 55, fy - 34); g.lineTo(fx + 62, fy - 30); g.stroke();
    drawCandle(g, fx + fw - 50, fy - 14, t);
    // kettle hanging over the fire, on its hook
    g.strokeStyle = '#1c1712';
    g.lineWidth = 3;
    g.beginPath(); g.moveTo(fx + fw / 2, fy + 128); g.lineTo(fx + fw / 2, fy + 150); g.stroke();
    g.fillStyle = '#22242a';
    g.beginPath();
    g.moveTo(fx + fw / 2 - 26, fy + 168);
    g.quadraticCurveTo(fx + fw / 2 - 28, fy + 148, fx + fw / 2, fy + 146);
    g.quadraticCurveTo(fx + fw / 2 + 28, fy + 148, fx + fw / 2 + 26, fy + 168);
    g.quadraticCurveTo(fx + fw / 2, fy + 188, fx + fw / 2 - 26, fy + 168);
    g.fill();
    // spout + handle
    g.beginPath();
    g.moveTo(fx + fw / 2 + 22, fy + 158);
    g.lineTo(fx + fw / 2 + 38, fy + 144);
    g.lineTo(fx + fw / 2 + 40, fy + 152);
    g.lineTo(fx + fw / 2 + 26, fy + 164);
    g.closePath();
    g.fill();
    g.strokeStyle = '#22242a';
    g.lineWidth = 4;
    g.beginPath(); g.arc(fx + fw / 2 - 24, fy + 156, 10, Math.PI * 0.5, Math.PI * 1.5); g.stroke();

    /* desk with the logbook (centre-left) */
    const dx = 400, dy = 400;
    g.fillStyle = '#4a3018';
    g.fillRect(dx, dy, 240, 16);
    g.fillStyle = '#3a2415';
    g.fillRect(dx + 8, dy + 16, 14, 104);
    g.fillRect(dx + 218, dy + 16, 14, 104);
    // drawer front
    g.fillStyle = S.flags.drawerOpen ? '#5d3a1e' : '#4a3018';
    g.fillRect(dx + 60, dy + 22, 120, 52);
    g.strokeStyle = '#2a1a0c';
    g.lineWidth = 2;
    g.strokeRect(dx + 60, dy + 22, 120, 52);
    if (S.flags.drawerOpen) {
      g.fillStyle = '#1c1006';
      g.fillRect(dx + 60, dy + 22, 120, 26);
      if (!S.flags.tookFlint) {
        // the flint striker glints inside the open drawer
        g.fillStyle = '#8a8f96';
        g.beginPath(); g.moveTo(dx + 108, dy + 30); g.lineTo(dx + 132, dy + 30); g.lineTo(dx + 128, dy + 44); g.lineTo(dx + 112, dy + 44); g.closePath(); g.fill();
        glint(g, dx + 120, dy + 36, t, 0.4);
      }
    } else {
      // brass keyhole
      g.fillStyle = '#c9a227';
      g.beginPath(); g.arc(dx + 120, dy + 44, 5, 0, Math.PI * 2); g.fill();
      g.fillRect(dx + 117, dy + 44, 6, 10);
    }
    // open logbook: two cream pages, a fold, and lines of handwriting
    g.fillStyle = '#8a6a3a';
    g.beginPath();
    g.moveTo(dx + 28, dy - 8); g.lineTo(dx + 120, dy - 8); g.lineTo(dx + 120, dy + 4); g.lineTo(dx + 212, dy + 4); g.lineTo(dx + 212, dy - 8);
    g.closePath(); g.fill();
    g.fillStyle = '#efe3c2';
    g.beginPath();
    g.moveTo(dx + 32, dy - 6); g.lineTo(dx + 118, dy - 6); g.lineTo(dx + 118, dy + 2); g.lineTo(dx + 32, dy + 2);
    g.closePath(); g.fill();
    g.beginPath();
    g.moveTo(dx + 122, dy - 6); g.lineTo(dx + 208, dy - 6); g.lineTo(dx + 208, dy + 2); g.lineTo(dx + 122, dy + 2);
    g.closePath(); g.fill();
    g.strokeStyle = 'rgba(90,60,30,0.65)';
    g.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      g.beginPath(); g.moveTo(dx + 40, dy - 2 + i * 0); g.lineTo(dx + 110, dy - 2); g.stroke();
    }
    // handwriting squiggles on both pages
    g.strokeStyle = 'rgba(70,45,25,0.7)';
    for (let i = 0; i < 3; i++) {
      g.beginPath(); g.moveTo(dx + 40, dy - 3 + i * 2); g.lineTo(dx + 108, dy - 3 + i * 2); g.stroke();
      g.beginPath(); g.moveTo(dx + 130, dy - 3 + i * 2); g.lineTo(dx + 198, dy - 3 + i * 2); g.stroke();
    }
    g.fillStyle = '#7a5a34';
    g.fillRect(dx + 118, dy - 6, 2, 8);
    drawCandle(g, dx + 215, dy, t);
    // inkwell
    g.fillStyle = '#1c1c22';
    ellipse(g, dx + 30, dy - 2, 8, 5);
    g.fill();

    /* shelf with the oil can (high, centre-right) */
    const sx = 660, sy = 150;
    g.fillStyle = '#33241a';
    g.fillRect(sx, sy + 26, 180, 12);
    g.fillStyle = '#6b4a2e';
    g.fillRect(sx + 10, sy + 38, 10, 26);
    g.fillRect(sx + 160, sy + 38, 10, 26);
    // jars
    g.fillStyle = '#7a6a4a';
    rr(g, sx + 12, sy - 6, 26, 32, 4); g.fill();
    g.fillStyle = '#5a6a52';
    rr(g, sx + 46, sy - 2, 22, 28, 4); g.fill();
    if (S.flags.catFed) {
      // the oil can, revealed once the cat has moved
      drawOilCan(g, sx + 108, sy + 26, 1);
      glint(g, sx + 128, sy - 6, t, 1.2);
    } else {
      // the cat is curled on the shelf, hiding the can
      drawCat(g, sx + 118, sy + 26, 'shelf', t);
    }

    /* rug */
    g.fillStyle = '#7a2e2e';
    ellipse(g, 480, 548, 190, 24);
    g.fill();
    g.strokeStyle = '#c9a227';
    g.lineWidth = 3;
    ellipse(g, 480, 548, 160, 18);
    g.stroke();
    g.strokeStyle = 'rgba(201,162,39,0.6)';
    g.lineWidth = 2;
    ellipse(g, 480, 548, 120, 12);
    g.stroke();

    /* the cat, after her fish, on the rug */
    if (S.flags.catFed) {
      drawCat(g, 350, 540, S.flags.lampLit ? 'proud' : 'rug', t);
    }

    /* bucket with the fish */
    const bx = 1050, by = 480;
    g.fillStyle = '#5a4632';
    g.beginPath();
    g.moveTo(bx, by); g.lineTo(bx + 56, by); g.lineTo(bx + 50, by + 76); g.lineTo(bx + 6, by + 76);
    g.closePath(); g.fill();
    g.fillStyle = '#3a2c1e';
    ellipse(g, bx + 28, by, 28, 7);
    g.fill();
    if (!S.flags.tookFish) {
      g.fillStyle = '#9fb4c4';
      g.beginPath();
      g.moveTo(bx + 18, by - 2);
      g.quadraticCurveTo(bx + 34, by - 22, bx + 44, by - 4);
      g.quadraticCurveTo(bx + 34, by + 2, bx + 18, by - 2);
      g.fill();
      glint(g, bx + 32, by - 12, t, 2.0);
    }

    /* side table with the rag */
    const tx = 700, ty = 430;
    g.fillStyle = '#4a3018';
    g.fillRect(tx, ty, 150, 12);
    g.fillStyle = '#3a2415';
    g.fillRect(tx + 10, ty + 12, 12, 108);
    g.fillRect(tx + 128, ty + 12, 12, 108);
    if (!S.flags.tookRag) {
      // a folded cloth: soft, pale, with a blue stripe and a folded corner
      g.fillStyle = '#ddd6c6';
      g.beginPath();
      g.moveTo(tx + 38, ty - 4); g.lineTo(tx + 112, ty - 4);
      g.lineTo(tx + 120, ty + 8); g.lineTo(tx + 30, ty + 8);
      g.closePath(); g.fill();
      g.fillStyle = '#c9c2ae';
      g.beginPath();
      g.moveTo(tx + 30, ty + 8); g.lineTo(tx + 120, ty + 8); g.lineTo(tx + 116, ty + 14); g.lineTo(tx + 34, ty + 14);
      g.closePath(); g.fill();
      g.strokeStyle = '#7a8aa8';
      g.lineWidth = 3;
      g.beginPath(); g.moveTo(tx + 44, ty + 1); g.lineTo(tx + 106, ty + 1); g.stroke();
      g.strokeStyle = 'rgba(120,110,90,0.6)';
      g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(tx + 60, ty - 4); g.lineTo(tx + 58, ty + 8); g.stroke();
      glint(g, tx + 76, ty - 10, t, 2.6);
    }

    /* door to the lamp room (far right) */
    const drx = 1150, dry = 190;
    g.fillStyle = '#2e1f14';
    rr(g, drx, dry, 116, 330, 46);
    g.fill();
    g.fillStyle = '#4a3018';
    rr(g, drx + 8, dry + 8, 100, 322, 40);
    g.fill();
    g.strokeStyle = '#2a1a0c';
    g.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      g.beginPath(); g.moveTo(drx + 14, dry + 90 + i * 80); g.lineTo(drx + 102, dry + 90 + i * 80); g.stroke();
    }
    g.fillStyle = '#c9a227';
    g.beginPath(); g.arc(drx + 92, dry + 200, 6, 0, Math.PI * 2); g.fill();
    // small sign above the door
    g.fillStyle = '#e8dcc0';
    rr(g, drx + 8, dry - 34, 100, 26, 4);
    g.fill();
    g.fillStyle = '#3a2415';
    g.font = 'bold 13px Georgia, serif';
    g.textAlign = 'center';
    g.fillText('LAMP ROOM', drx + 58, dry - 16);
    // key hook beside the door
    g.fillStyle = '#1c1712';
    g.beginPath(); g.arc(1132, 300, 4, 0, Math.PI * 2); g.fill();
    if (!S.flags.tookKey) {
      drawKeyIcon(g, 1132, 306, 0.9);
      glint(g, 1132, 312, t, 3.1);
    }

    vignette(g);
  }

  function drawFlames(g, x, baseY, t, flick) {
    const heights = [62, 46, 34];
    const cols = ['#ffdd66', '#ff9933', '#ff5522'];
    for (let i = 0; i < 3; i++) {
      const h = heights[i] * (0.85 + 0.3 * flick * Math.sin(t * 7 + i * 2.1));
      const w = 20 - i * 4;
      g.fillStyle = cols[i];
      g.beginPath();
      g.moveTo(x - w, baseY);
      g.quadraticCurveTo(x - w * 0.6, baseY - h * 0.7, x + Math.sin(t * 6 + i) * 4, baseY - h);
      g.quadraticCurveTo(x + w * 0.6, baseY - h * 0.7, x + w, baseY);
      g.closePath();
      g.fill();
    }
  }

  function drawCandle(g, x, baseY, t) {
    g.fillStyle = '#e8dcc0';
    g.fillRect(x - 4, baseY - 22, 8, 22);
    const flick = 0.8 + 0.2 * Math.sin(t * 11);
    g.fillStyle = 'rgba(255,200,90,' + (0.35 * flick).toFixed(3) + ')';
    g.beginPath(); g.arc(x, baseY - 26, 14 * flick, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffcc55';
    g.beginPath();
    g.moveTo(x, baseY - 34);
    g.quadraticCurveTo(x + 4, baseY - 26, x, baseY - 22);
    g.quadraticCurveTo(x - 4, baseY - 26, x, baseY - 34);
    g.fill();
  }

  /* ---------------- lantern room scene ---------------- */

  function drawLanternRoom(g, S, t) {
    const flash = S.lightning;
    // curved back wall
    g.fillStyle = vgrad(g, 0, SCENE_TOP, 0, 560, [[0, '#2c3444'], [0.6, '#232a38'], [1, '#181d28']]);
    g.fillRect(0, SCENE_TOP, W, 520);
    // wall ribs
    g.fillStyle = '#161b26';
    [300, 640, 980].forEach(function (x) { g.fillRect(x, SCENE_TOP, 16, 520); });
    // floor
    g.fillStyle = vgrad(g, 0, 540, 0, SCENE_BOTTOM, [[0, '#3a3230'], [1, '#241f1e']]);
    g.fillRect(0, 540, W, SCENE_BOTTOM - 540);
    g.strokeStyle = 'rgba(0,0,0,0.3)';
    g.lineWidth = 2;
    for (let x = 60; x < W; x += 110) {
      g.beginPath(); g.moveTo(x, 540); g.lineTo(x - 10, SCENE_BOTTOM); g.stroke();
    }

    /* three arched windows */
    const wins = [
      { x: 90, y: 90, w: 210, h: 290 },
      { x: 520, y: 80, w: 240, h: 300 },
      { x: 980, y: 90, w: 210, h: 290 },
    ];
    wins.forEach(function (wn, idx) {
      g.fillStyle = '#10141d';
      rr(g, wn.x - 8, wn.y - 8, wn.w + 16, wn.h + 16, 60);
      g.fill();
      g.save();
      g.beginPath();
      rr(g, wn.x, wn.y, wn.w, wn.h, 56);
      g.clip();
      stormSky(g, wn.x, wn.y, wn.w, wn.h, t, flash);
      rainIn(g, wn.x, wn.y, wn.w, wn.h, t, 22);
      if (idx === 2) drawBoat(g, wn.x + 150, wn.y + wn.h - 30, S.flags.lampLit ? 1.1 : 0.7, t);
      g.restore();
      g.strokeStyle = '#10141d';
      g.lineWidth = 7;
      g.beginPath(); g.moveTo(wn.x + wn.w / 2, wn.y + 30); g.lineTo(wn.x + wn.w / 2, wn.y + wn.h); g.stroke();
      g.beginPath(); g.moveTo(wn.x, wn.y + wn.h / 2); g.lineTo(wn.x + wn.w, wn.y + wn.h / 2); g.stroke();
      if (flash > 0) {
        g.fillStyle = 'rgba(220,230,255,' + (flash * 0.2).toFixed(3) + ')';
        g.fillRect(wn.x, wn.y, wn.w, wn.h);
      }
    });

    /* wall chart (left) */
    g.fillStyle = '#6b4a2e';
    g.fillRect(330, 120, 120, 150);
    g.fillStyle = '#e8dcc0';
    g.fillRect(338, 128, 104, 134);
    g.strokeStyle = '#4a6a8a';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(350, 240); g.quadraticCurveTo(390, 200, 430, 160);
    g.stroke();
    g.fillStyle = '#b3372e';
    g.beginPath(); g.arc(430, 160, 4, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#3a2415';
    g.font = '11px Georgia, serif';
    g.textAlign = 'center';
    g.fillText('CHART OF THE BAY', 390, 252);

    /* oil drum (right) */
    g.fillStyle = '#4a4a52';
    rr(g, 1120, 460, 90, 96, 8);
    g.fill();
    g.fillStyle = '#33333a';
    g.fillRect(1120, 486, 90, 6);
    g.fillRect(1120, 522, 90, 6);
    g.fillStyle = '#8a8f96';
    g.font = 'bold 13px Georgia, serif';
    g.fillText('OIL', 1165, 516);

    /* stairs down (bottom-left): real descending steps with a rail */
    g.fillStyle = '#17110c';
    g.beginPath();
    g.moveTo(60, SCENE_BOTTOM); g.lineTo(60, 496); g.lineTo(264, 496); g.lineTo(264, SCENE_BOTTOM);
    g.closePath(); g.fill();
    g.fillStyle = '#4a3018';
    for (let i = 0; i < 4; i++) {
      g.fillRect(72 + i * 10, 506 + i * 18, 176 - i * 20, 12);
      g.fillStyle = i % 2 ? '#4a3018' : '#5d3a1e';
    }
    // handrail
    g.strokeStyle = '#6b4a2e';
    g.lineWidth = 5;
    g.beginPath(); g.moveTo(70, 500); g.lineTo(252, 560); g.stroke();
    g.strokeStyle = '#3a2415';
    g.lineWidth = 3;
    g.beginPath(); g.moveTo(90, 512); g.lineTo(90, 540); g.stroke();
    g.beginPath(); g.moveTo(160, 530); g.lineTo(160, 560); g.stroke();
    g.beginPath(); g.moveTo(230, 548); g.lineTo(230, 574); g.stroke();
    g.fillStyle = '#e8dcc0';
    g.font = 'bold 13px Georgia, serif';
    g.textAlign = 'left';
    g.fillText('DOWN TO THE COTTAGE', 70, 494);

    /* crank (right wall) */
    g.fillStyle = '#6b4a2e';
    g.beginPath(); g.arc(1215, 400, 26, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#c9a227';
    g.beginPath(); g.arc(1215, 400, 10, 0, Math.PI * 2); g.fill();
    const crankAngle = S.flags.lampLit ? t * 0.8 : 0.6;
    g.strokeStyle = '#8a8f96';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(1215, 400);
    g.lineTo(1215 + Math.cos(crankAngle) * 34, 400 + Math.sin(crankAngle) * 34);
    g.stroke();

    /* the great Fresnel lens, centre stage */
    const cx = 640, cy = 300;
    const lit = S.flags.lampLit;
    const polished = S.flags.lensPolished;
    // glow behind the lens when lit
    if (lit) {
      const glow = rgrad(g, cx, cy, 20, 340, [
        [0, 'rgba(255,220,130,0.55)'],
        [1, 'rgba(255,200,90,0)'],
      ]);
      g.fillStyle = glow;
      g.fillRect(cx - 340, cy - 340, 680, 680);
    }
    // pedestal
    g.fillStyle = '#3a3230';
    g.fillRect(cx - 90, 470, 180, 20);
    g.fillStyle = '#2a2422';
    g.fillRect(cx - 60, 490, 120, 50);
    g.fillStyle = '#c9a227';
    g.fillRect(cx - 90, 468, 180, 4);
    // brass frame
    g.fillStyle = '#8a6a2a';
    g.beginPath(); g.arc(cx, cy, 148, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#a8873a';
    g.beginPath(); g.arc(cx, cy, 138, 0, Math.PI * 2); g.fill();
    // glass prisms: concentric rings, dusty or bright
    const rings = 6;
    for (let i = rings; i >= 1; i--) {
      const r = (138 / rings) * i;
      const dusty = polished ? 0 : 0.45;
      const base = lit ? 255 : 150;
      g.fillStyle = 'rgba(' + base + ',' + (200 - i * 8) + ',110,' + (0.16 + dusty * 0.4).toFixed(3) + ')';
      g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(240,220,170,0.5)';
      g.lineWidth = 2;
      g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
    }
    // prism spokes
    g.strokeStyle = 'rgba(240,220,170,0.35)';
    g.lineWidth = 1.5;
    for (let a = 0; a < 12; a++) {
      const ang = (a / 12) * Math.PI * 2;
      g.beginPath();
      g.moveTo(cx + Math.cos(ang) * 30, cy + Math.sin(ang) * 30);
      g.lineTo(cx + Math.cos(ang) * 136, cy + Math.sin(ang) * 136);
      g.stroke();
    }
    // salt dust on the lens until polished
    if (!polished) {
      g.fillStyle = 'rgba(200,205,210,0.20)';
      for (let i = 0; i < 26; i++) {
        const px = cx + Math.cos(i * 2.4) * (20 + (i * 37) % 110);
        const py = cy + Math.sin(i * 2.4) * (16 + (i * 53) % 100);
        g.beginPath(); g.arc(px, py, 3 + (i % 4), 0, Math.PI * 2); g.fill();
      }
      glint(g, cx - 90, cy - 90, t, 0.8);
    }
    // the lamp itself, at the heart of the lens
    const lampGlow = lit
      ? rgrad(g, cx, cy, 4, 70, [[0, 'rgba(255,240,180,0.95)'], [1, 'rgba(255,200,90,0)']])
      : rgrad(g, cx, cy, 4, 46, [[0, 'rgba(120,110,90,0.5)'], [1, 'rgba(120,110,90,0)']]);
    g.fillStyle = lampGlow;
    g.beginPath(); g.arc(cx, cy, lit ? 70 : 46, 0, Math.PI * 2); g.fill();
    g.fillStyle = lit ? '#fff3c4' : '#6a6258';
    g.beginPath(); g.arc(cx, cy, 16, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#3a3230';
    g.lineWidth = 3;
    g.beginPath(); g.arc(cx, cy, 16, 0, Math.PI * 2); g.stroke();
    // lamp oil level
    if (S.flags.lampFilled) {
      g.fillStyle = 'rgba(90,60,20,0.8)';
      g.fillRect(cx - 14, cy + 4, 28, 8);
    }
    // rotating beam once lit
    if (lit) {
      const ang = t * 0.7;
      drawBeam(g, cx, cy, ang, t);
      drawBeam(g, cx, cy, ang + Math.PI, t);
    }

    vignette(g);
  }

  function drawBeam(g, cx, cy, ang, t) {
    g.save();
    g.translate(cx, cy);
    g.rotate(ang);
    const grad = g.createLinearGradient(0, 0, 700, 0);
    grad.addColorStop(0, 'rgba(255,230,150,0.5)');
    grad.addColorStop(1, 'rgba(255,230,150,0)');
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(0, -16);
    g.lineTo(700, -90);
    g.lineTo(700, 90);
    g.lineTo(0, 16);
    g.closePath();
    g.fill();
    g.restore();
  }

  /* ---------------- inventory icons ---------------- */

  function drawOilCan(g, x, y, scale) {
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    g.fillStyle = '#8a6a2a';
    rr(g, -16, -26, 32, 26, 5);
    g.fill();
    g.fillStyle = '#a8873a';
    g.beginPath();
    g.moveTo(14, -22);
    g.lineTo(30, -34);
    g.lineTo(34, -30);
    g.lineTo(18, -14);
    g.closePath();
    g.fill();
    g.strokeStyle = '#6b4a1e';
    g.lineWidth = 4;
    g.beginPath(); g.arc(-14, -14, 10, Math.PI * 0.6, Math.PI * 1.6); g.stroke();
    g.fillStyle = '#c9a227';
    g.beginPath(); g.arc(0, -28, 5, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  function drawKeyIcon(g, x, y, scale) {
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    g.rotate(-0.5);
    g.strokeStyle = '#c9a227';
    g.lineWidth = 4;
    g.beginPath(); g.arc(-8, 0, 7, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(-1, 0); g.lineTo(16, 0); g.stroke();
    g.beginPath(); g.moveTo(11, 0); g.lineTo(11, 7); g.stroke();
    g.beginPath(); g.moveTo(16, 0); g.lineTo(16, 7); g.stroke();
    g.restore();
  }

  function drawItemIcon(g, itemId, x, y, size) {
    const s = size / 56;
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    if (itemId === 'rag') {
      g.fillStyle = '#ddd6c6';
      g.beginPath();
      g.moveTo(-20, -10); g.lineTo(20, -10); g.lineTo(24, 8); g.lineTo(-24, 8);
      g.closePath(); g.fill();
      g.fillStyle = '#c9c2ae';
      g.beginPath();
      g.moveTo(-24, 8); g.lineTo(24, 8); g.lineTo(20, 14); g.lineTo(-20, 14);
      g.closePath(); g.fill();
      g.strokeStyle = '#7a8aa8';
      g.lineWidth = 3;
      g.beginPath(); g.moveTo(-14, -3); g.lineTo(14, -3); g.stroke();
      g.strokeStyle = 'rgba(120,110,90,0.6)';
      g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(2, -10); g.lineTo(0, 8); g.stroke();
    } else if (itemId === 'key') {
      drawKeyIcon(g, 0, 0, 1.4);
    } else if (itemId === 'fish') {
      g.fillStyle = '#9fb4c4';
      g.beginPath();
      g.moveTo(-22, 0);
      g.quadraticCurveTo(0, -16, 16, 0);
      g.quadraticCurveTo(0, 16, -22, 0);
      g.fill();
      g.beginPath(); g.moveTo(16, 0); g.lineTo(26, -8); g.lineTo(26, 8); g.closePath(); g.fill();
      g.fillStyle = '#2c1c0e';
      g.beginPath(); g.arc(-14, -3, 2.4, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#6a8296';
      g.lineWidth = 2;
      g.beginPath(); g.moveTo(-2, -8); g.lineTo(-2, 8); g.stroke();
      g.beginPath(); g.moveTo(5, -7); g.lineTo(5, 7); g.stroke();
    } else if (itemId === 'oil') {
      drawOilCan(g, 0, 8, 1.3);
    } else if (itemId === 'flint') {
      g.fillStyle = '#7a7f88';
      g.beginPath();
      g.moveTo(-18, -6); g.lineTo(6, -14); g.lineTo(18, 2); g.lineTo(-6, 12);
      g.closePath(); g.fill();
      g.fillStyle = '#9aa0a8';
      g.beginPath();
      g.moveTo(-18, -6); g.lineTo(6, -14); g.lineTo(2, -4); g.lineTo(-14, 2);
      g.closePath(); g.fill();
      g.strokeStyle = '#5a5f66';
      g.lineWidth = 2;
      g.beginPath(); g.moveTo(8, 10); g.lineTo(20, -2); g.stroke();
      // a spark flying off the striker
      g.fillStyle = '#ffd98a';
      g.beginPath();
      g.moveTo(22, -12); g.quadraticCurveTo(24, -6, 28, -4); g.quadraticCurveTo(24, -2, 22, 2);
      g.quadraticCurveTo(20, -2, 18, -4); g.quadraticCurveTo(20, -8, 22, -12);
      g.fill();
      g.fillStyle = 'rgba(255,217,138,0.4)';
      g.beginPath(); g.arc(23, -4, 7, 0, Math.PI * 2); g.fill();
    }
    g.restore();
  }

  /* ---------------- dialogue portraits ---------------- */

  function drawPortrait(g, who, x, y, r) {
    g.save();
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.clip();
    if (who === 'mai') {
      // yellow hood, warm face, dark hair fringe, red scarf at the throat
      g.fillStyle = '#e8a91c';
      g.fillRect(x - r, y - r, r * 2, r * 2);
      g.fillStyle = '#f2c9a0';
      g.beginPath(); g.arc(x, y + 2, r * 0.6, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#3a2415';
      g.beginPath(); g.arc(x, y - r * 0.28, r * 0.6, Math.PI, Math.PI * 2); g.fill();
      g.fillStyle = '#e8a91c';
      g.beginPath(); g.arc(x, y + 2, r * 0.66, Math.PI * 0.92, Math.PI * 2.08); g.fill();
      g.fillStyle = '#241a12';
      g.beginPath(); g.arc(x - r * 0.24, y + 2, 2.4, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(x + r * 0.24, y + 2, 2.4, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#a8542a';
      g.lineWidth = 1.6;
      g.beginPath(); g.arc(x, y + r * 0.22, 4, Math.PI * 0.15, Math.PI * 0.85); g.stroke();
      g.fillStyle = '#b3372e';
      g.beginPath();
      g.moveTo(x - r * 0.62, y + r * 0.72);
      g.quadraticCurveTo(x, y + r * 0.5, x + r * 0.62, y + r * 0.72);
      g.lineTo(x + r * 0.62, y + r);
      g.lineTo(x - r * 0.62, y + r);
      g.closePath();
      g.fill();
    } else {
      // orange tabby: big ears, pale muzzle, whiskers
      g.fillStyle = '#8a4a1a';
      g.fillRect(x - r, y - r, r * 2, r * 2);
      g.fillStyle = '#d97b2f';
      g.beginPath(); g.moveTo(x - r * 0.62, y - r * 0.3); g.lineTo(x - r * 0.5, y - r * 0.95); g.lineTo(x - r * 0.08, y - r * 0.45); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(x + r * 0.08, y - r * 0.45); g.lineTo(x + r * 0.5, y - r * 0.95); g.lineTo(x + r * 0.62, y - r * 0.3); g.closePath(); g.fill();
      g.fillStyle = '#f2b88a';
      g.beginPath(); g.moveTo(x - r * 0.5, y - r * 0.55); g.lineTo(x - r * 0.42, y - r * 0.8); g.lineTo(x - r * 0.18, y - r * 0.5); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(x + r * 0.18, y - r * 0.5); g.lineTo(x + r * 0.42, y - r * 0.8); g.lineTo(x + r * 0.5, y - r * 0.55); g.closePath(); g.fill();
      g.fillStyle = '#d97b2f';
      g.beginPath(); g.arc(x, y + 2, r * 0.66, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#f2d8b8';
      ellipse(g, x, y + r * 0.32, r * 0.34, r * 0.22);
      g.fill();
      g.fillStyle = '#2c1c0e';
      g.beginPath(); g.arc(x - r * 0.24, y, 2.6, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(x + r * 0.24, y, 2.6, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#c95f7a';
      g.beginPath(); g.moveTo(x - 3, y + r * 0.28); g.lineTo(x + 3, y + r * 0.28); g.lineTo(x, y + r * 0.42); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(240,220,200,0.85)';
      g.lineWidth = 1;
      [-1, 0, 1].forEach(function (k) {
        g.beginPath(); g.moveTo(x - r * 0.3, y + r * 0.3 + k * 2); g.lineTo(x - r * 0.85, y + r * 0.22 + k * 3); g.stroke();
        g.beginPath(); g.moveTo(x + r * 0.3, y + r * 0.3 + k * 2); g.lineTo(x + r * 0.85, y + r * 0.22 + k * 3); g.stroke();
      });
    }
    g.restore();
    g.strokeStyle = '#c9a227';
    g.lineWidth = 2.5;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
  }

  return {
    W: W,
    H: H,
    SCENE_TOP: SCENE_TOP,
    SCENE_BOTTOM: SCENE_BOTTOM,
    drawCottage: drawCottage,
    drawLanternRoom: drawLanternRoom,
    drawKeeper: drawKeeper,
    drawCat: drawCat,
    drawItemIcon: drawItemIcon,
    drawPortrait: drawPortrait,
    drawOilCan: drawOilCan,
    drawKeyIcon: drawKeyIcon,
    glint: glint,
    drawBoat: drawBoat,
  };
})();
