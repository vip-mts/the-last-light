/* The Last Light — main.js
   The spine of the game: state, the render loop, input, scene changes,
   and the little hooks that let the maker photograph it (?shot=1..4)
   and prove the whole story plays (?selftest=1). Everything the
   player sees is drawn here or in art.js, on one canvas. */

'use strict';

const Game = (function () {
  const canvas = document.getElementById('game');
  const g = canvas.getContext('2d');
  const W = 1280;
  const H = 720;

  const state = {
    scene: 'cottage',
    time: 0, // seconds since load
    startedAt: performance.now(),
    clicks: 0,
    flags: Story.createFlags(),
    lightning: 0, // 0..1 flash strength, decays
    nextBolt: 5 + Math.random() * 6,
    noLightning: false,
    helpOpen: false,
    endingPanel: false,
    shotMode: 0,
    selftest: false,
  };

  const dialogue = Dialogue.createManager();
  const inventory = Inventory.create();
  const player = Player.create(640, 545);
  let hover = null; // { kind: 'hotspot'|'item'|'button', id, label }
  let mouse = { x: -1, y: -1 };
  let pendingAction = null;

  const G = {
    state: state,
    dialogue: dialogue,
    inventory: inventory,
    player: player,
    changeScene: changeScene,
  };

  dialogue.onLineStart = function () { AudioEngine.click(); };

  /* ---------------- scene changes ---------------- */

  function changeScene(id) {
    state.scene = id;
    const scene = World.sceneById(id);
    player.targetX = null;
    player.onArrive = null;
    player.walking = false;
    if (id === 'lantern') {
      player.x = 170;
      player.y = scene.floorY;
      player.facing = 1;
    } else {
      player.x = 1180;
      player.y = scene.floorY;
      player.facing = -1;
    }
    AudioEngine.step();
  }

  /* ---------------- input ---------------- */

  function toGameCoords(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (W / r.width),
      y: (e.clientY - r.top) * (H / r.height),
    };
  }

  function buttonAt(px, py) {
    if (py >= 6 && py <= 34) {
      if (px >= 1050 && px <= 1150) return 'sound';
      if (px >= 1160 && px <= 1260) return 'help';
    }
    return null;
  }

  function updateHover(p) {
    mouse = p;
    const btn = buttonAt(p.x, p.y);
    if (btn) {
      hover = { kind: 'button', id: btn, label: btn === 'sound' ? (AudioEngine.isMuted() ? 'Unmute (M)' : 'Mute (M)') : 'How to play (H)' };
      canvas.style.cursor = 'pointer';
      return;
    }
    if (p.y >= 648) {
      const item = inventory.slotAt(p.x, p.y);
      if (item) {
        hover = { kind: 'item', id: item, label: Inventory.labelFor(item) };
        canvas.style.cursor = 'pointer';
        return;
      }
      hover = null;
      canvas.style.cursor = 'default';
      return;
    }
    if (p.y >= 40 && p.y < 580) {
      const hs = World.hotspotAt(state.scene, p.x, p.y, state);
      if (hs) {
        const label = World.labelOf(hs, state);
        hover = { kind: 'hotspot', id: hs.id, label: inventory.selected ? 'Use ' + Inventory.ITEMS[inventory.selected].name + ' on: ' + label : label };
        canvas.style.cursor = 'pointer';
        return;
      }
    }
    hover = null;
    canvas.style.cursor = 'default';
  }

  function floorClick(p) {
    const scene = World.sceneById(state.scene);
    const tx = Math.max(scene.walkMinX, Math.min(scene.walkMaxX, p.x));
    pendingAction = null;
    player.walkTo(tx, scene, null);
  }

  function hotspotClick(hs) {
    const scene = World.sceneById(state.scene);
    const stand = World.standOf(hs, state);
    const item = inventory.selected;
    pendingAction = { hotspotId: hs.id, item: item };
    player.walkTo(stand.x, scene, function () {
      const action = pendingAction;
      pendingAction = null;
      Story.interact(G, action.hotspotId, action.item);
      if (action.item && !inventory.has(action.item)) inventory.selected = null;
    });
  }

  function onClick(e) {
    AudioEngine.unlock();
    state.clicks++;
    const p = toGameCoords(e);
    if (state.helpOpen) { state.helpOpen = false; return; }
    if (state.endingPanel) {
      if (p.x >= 540 && p.x <= 740 && p.y >= 470 && p.y <= 516) {
        window.location.href = window.location.pathname;
      }
      return;
    }
    const btn = buttonAt(p.x, p.y);
    if (btn === 'sound') { AudioEngine.setMuted(!AudioEngine.isMuted()); return; }
    if (btn === 'help') { state.helpOpen = true; dialogue.say('help'); return; }
    if (p.y >= 648) {
      const item = inventory.slotAt(p.x, p.y);
      if (item) {
        inventory.toggleSelect(item);
        AudioEngine.click();
      }
      return;
    }
    // dialogue is modal: a click finishes or advances the line
    if (dialogue.current) {
      dialogue.next();
      return;
    }
    if (p.y >= 40 && p.y < 580) {
      const hs = World.hotspotAt(state.scene, p.x, p.y, state);
      if (hs) { hotspotClick(hs); return; }
      floorClick(p);
    }
  }

  function onRightClick(e) {
    e.preventDefault();
    AudioEngine.unlock();
    const p = toGameCoords(e);
    if (dialogue.current || state.helpOpen || state.endingPanel) return;
    if (p.y >= 40 && p.y < 580) {
      const hs = World.hotspotAt(state.scene, p.x, p.y, state);
      if (hs) {
        const stand = World.standOf(hs, state);
        const scene = World.sceneById(state.scene);
        player.walkTo(stand.x, scene, function () { Story.look(G, hs.id); });
      }
    }
  }

  function onKey(e) {
    if (e.key === 'Escape') {
      if (state.helpOpen) state.helpOpen = false;
      else if (inventory.selected) inventory.selected = null;
    } else if (e.key === 'm' || e.key === 'M') {
      AudioEngine.setMuted(!AudioEngine.isMuted());
    } else if (e.key === 'h' || e.key === 'H') {
      state.helpOpen = !state.helpOpen;
    } else if (/^[1-9]$/.test(e.key)) {
      const n = parseInt(e.key, 10) - 1;
      if (n < inventory.items.length) inventory.toggleSelect(inventory.items[n]);
    }
  }

  /* ---------------- rendering ---------------- */

  function wrapText(text, maxWidth) {
    const words = text.split(' ');
    const lines = [];
    let line = '';
    g.font = '17px Georgia, serif';
    words.forEach(function (word) {
      const test = line ? line + ' ' + word : word;
      if (g.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else {
        line = test;
      }
    });
    if (line) lines.push(line);
    return lines;
  }

  function drawTopBar() {
    g.fillStyle = '#10151b';
    g.fillRect(0, 0, W, 40);
    g.fillStyle = '#c9a227';
    g.fillRect(0, 40, W, 2);
    g.fillStyle = '#e8dcc0';
    g.font = 'bold 17px Georgia, serif';
    g.textAlign = 'left';
    g.fillText('THE LAST LIGHT', 24, 26);
    g.fillStyle = '#8b98a5';
    g.font = '14px Georgia, serif';
    g.fillText('— a lighthouse keeper’s tale · Đá Vàng', 168, 26);
    const done = Story.objectives(state).filter(function (o) { return o.done; }).length;
    const total = Story.objectives(state).length;
    g.fillStyle = done === total ? '#ffd98a' : '#8b98a5';
    g.font = '14px Georgia, serif';
    g.textAlign = 'right';
    g.fillText(done + ' / ' + total + ' tasks done', 1030, 26);
    // buttons
    [['sound', 1050, AudioEngine.isMuted() ? 'SOUND OFF' : 'SOUND ON'], ['help', 1160, '?  HELP']].forEach(function (b) {
      const isHover = hover && hover.kind === 'button' && hover.id === b[0];
      g.fillStyle = isHover ? '#2a3440' : '#1a2129';
      g.fillRect(b[1], 6, 100, 28);
      g.strokeStyle = '#3a4652';
      g.lineWidth = 1;
      g.strokeRect(b[1] + 0.5, 6.5, 99, 27);
      g.fillStyle = '#cfd6dd';
      g.font = 'bold 12px Georgia, serif';
      g.textAlign = 'center';
      g.fillText(b[2], b[1] + 50, 25);
    });
  }

  function drawDialogueBar() {
    g.fillStyle = '#141a20';
    g.fillRect(0, 580, W, 68);
    g.fillStyle = '#c9a227';
    g.fillRect(0, 580, W, 2);
    if (dialogue.current) {
      const line = dialogue.current;
      Art.drawPortrait(g, line.who, 44, 614, 24);
      g.fillStyle = line.who === 'muop' ? '#e8a56a' : '#ffd98a';
      g.font = 'bold 13px Georgia, serif';
      g.textAlign = 'left';
      g.fillText(line.who === 'muop' ? 'MƯỚP — the lighthouse cat' : 'MAI — the keeper', 80, 602);
      g.fillStyle = '#e8dcc0';
      const shownText = line.text.slice(0, line.shown);
      const lines = wrapText(shownText, 1120);
      lines.slice(0, 2).forEach(function (ln, i) {
        g.fillText(ln, 80, 624 + i * 20);
      });
      if (!dialogue.typing) {
        g.fillStyle = '#8b98a5';
        g.font = '12px Georgia, serif';
        g.textAlign = 'right';
        g.fillText('click to continue ▸', 1256, 640);
      }
    } else {
      // no dialogue: show the next task, and the hovered hotspot's label
      const next = Story.objectives(state).find(function (o) { return !o.done; });
      g.fillStyle = '#8b98a5';
      g.font = 'italic 16px Georgia, serif';
      g.textAlign = 'left';
      if (state.flags.lampLit) {
        g.fillText('The light is back. The Sao Mai is coming home.', 24, 622);
      } else if (next) {
        g.fillText('Next: ' + next.text + '  ·  ' + Story.remainingCount(state) + ' task' + (Story.remainingCount(state) === 1 ? '' : 's') + ' left', 24, 622);
      } else {
        g.fillText('Click the floor to walk. Click something to use it. Right-click to look closer.', 24, 622);
      }
      if (hover && hover.kind === 'hotspot') {
        g.fillStyle = '#ffd98a';
        g.font = '15px Georgia, serif';
        g.fillText(hover.label, 24, 644);
      }
    }
  }

  function drawTooltip() {
    if (!hover || hover.kind !== 'hotspot' || mouse.x < 0) return;
    if (mouse.y < 40 || mouse.y >= 580) return;
    g.font = '14px Georgia, serif';
    const w = g.measureText(hover.label).width + 20;
    let x = mouse.x + 16;
    let y = mouse.y - 34;
    if (x + w > W - 8) x = mouse.x - w - 12;
    if (y < 44) y = mouse.y + 18;
    g.fillStyle = 'rgba(16,21,27,0.92)';
    g.beginPath();
    g.moveTo(x + 6, y);
    g.lineTo(x + w - 6, y);
    g.quadraticCurveTo(x + w, y, x + w, y + 6);
    g.lineTo(x + w, y + 22);
    g.quadraticCurveTo(x + w, y + 28, x + w - 6, y + 28);
    g.lineTo(x + 6, y + 28);
    g.quadraticCurveTo(x, y + 28, x, y + 22);
    g.lineTo(x, y + 6);
    g.quadraticCurveTo(x, y, x + 6, y);
    g.fill();
    g.strokeStyle = '#c9a227';
    g.lineWidth = 1;
    g.stroke();
    g.fillStyle = '#e8dcc0';
    g.textAlign = 'left';
    g.fillText(hover.label, x + 10, y + 19);
  }

  function drawHelp() {
    g.fillStyle = 'rgba(8,10,14,0.82)';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#1a2129';
    g.fillRect(340, 130, 600, 420);
    g.strokeStyle = '#c9a227';
    g.lineWidth = 2;
    g.strokeRect(340, 130, 600, 420);
    g.fillStyle = '#ffd98a';
    g.font = 'bold 24px Georgia, serif';
    g.textAlign = 'center';
    g.fillText('HOW TO PLAY', 640, 180);
    g.fillStyle = '#e8dcc0';
    g.font = '17px Georgia, serif';
    const lines = [
      'You are Mai, keeper of the Đá Vàng lighthouse.',
      'A storm is coming, and your brother’s boat is still out.',
      '',
      'Click the floor to walk. Click a thing to use it.',
      'Right-click a thing to look at it closely.',
      'Click an item below to hold it, then click what to',
      'use it on. The cat remembers everything you do.',
      '',
      'Light the lamp before the storm takes the bay.',
      '',
      'Keys: Esc deselect · M mute · H help · 1–5 hold an item',
    ];
    lines.forEach(function (ln, i) {
      g.fillText(ln, 640, 220 + i * 26);
    });
    g.fillStyle = '#8b98a5';
    g.font = '14px Georgia, serif';
    g.fillText('Click anywhere to close', 640, 524);
  }

  function formatTime() {
    const s = Math.floor((performance.now() - state.startedAt) / 1000);
    const m = Math.floor(s / 60);
    return m + ':' + String(s % 60).padStart(2, '0');
  }

  function drawEnding() {
    g.fillStyle = 'rgba(8,10,14,0.55)';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#1a2129';
    g.fillRect(340, 150, 600, 380);
    g.strokeStyle = '#ffd98a';
    g.lineWidth = 2;
    g.strokeRect(340, 150, 600, 380);
    g.fillStyle = '#ffd98a';
    g.font = 'bold 28px Georgia, serif';
    g.textAlign = 'center';
    g.fillText('THE LIGHT IS BACK', 640, 210);
    g.fillStyle = '#e8dcc0';
    g.font = '17px Georgia, serif';
    g.fillText('The beam sweeps the bay, and the Sao Mai turns for home.', 640, 250);
    g.fillText('Mướp takes full credit. Mai lets her.', 640, 280);
    g.fillStyle = '#8b98a5';
    g.font = '15px Georgia, serif';
    g.fillText('Time  ' + formatTime() + '    ·    Steps  ' + player.steps + '    ·    Clicks  ' + state.clicks, 640, 330);
    g.fillText('The last light of Đá Vàng burns again tonight.', 640, 360);
    g.fillStyle = '#3a2f16';
    g.fillRect(540, 470, 200, 46);
    g.strokeStyle = '#ffd98a';
    g.lineWidth = 2;
    g.strokeRect(540, 470, 200, 46);
    g.fillStyle = '#ffd98a';
    g.font = 'bold 17px Georgia, serif';
    g.fillText('PLAY AGAIN', 640, 499);
    g.fillStyle = '#8b98a5';
    g.font = '14px Georgia, serif';
    g.fillText('Thank you for playing — The Last Light', 640, 552);
  }

  function render() {
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#0b0e14';
    g.fillRect(0, 0, W, H);
    if (state.scene === 'cottage') Art.drawCottage(g, state, state.time);
    else Art.drawLanternRoom(g, state, state.time);
    // twinkling glints on the hotspots that matter right now
    World.glintAnchors(state.scene, state).forEach(function (a, i) {
      Art.glint(g, a[0], a[1], state.time, i * 1.7);
    });
    Art.drawKeeper(g, player.x, player.y, player.facing, player.walkPhase, player.walking);
    drawTopBar();
    drawDialogueBar();
    Inventory.drawStrip(g, inventory, hover && hover.kind === 'item' ? hover.id : null, state.time);
    drawTooltip();
    if (state.helpOpen) drawHelp();
    if (state.endingPanel) drawEnding();
  }

  /* ---------------- loop ---------------- */

  let lastT = performance.now();

  function frame(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    state.time += dt;
    // lightning: a strike every few seconds, then a fast decay
    if (!state.noLightning) {
      state.nextBolt -= dt;
      if (state.nextBolt <= 0) {
        state.lightning = 1;
        state.nextBolt = 6 + Math.random() * 9;
        AudioEngine.thunder();
      }
    }
    if (state.lightning > 0) state.lightning = Math.max(0, state.lightning - dt * 2.2);
    player.update(dt);
    dialogue.tick();
    if (state.flags.lampLit && !dialogue.busy() && !state.endingPanel && state.time - (state.flags.endingAt || 0) > 2) {
      state.endingPanel = true;
      state.flags.endingShown = true;
    }
    render();
    window.requestAnimationFrame(frame);
  }

  /* ---------------- screenshot presets & self-test ---------------- */

  function applyShot(n) {
    state.shotMode = n;
    state.noLightning = true;
    state.flags.readLogbook = true;
    state.flags.talkedCat = true;
    if (n === 1) {
      // the cottage: cat on the shelf, rag and key in hand, cat talking
      state.scene = 'cottage';
      inventory.add('rag');
      inventory.add('key');
      player.x = 620; player.y = 545; player.facing = -1;
      dialogue.sayLines(Dialogue.LINES.catFirst);
    } else if (n === 2) {
      // the lamp room: dusty lens, oil and flint in hand
      state.scene = 'lantern';
      state.flags.tookFish = true; state.flags.catFed = true;
      state.flags.tookOil = true; state.flags.tookKey = true;
      state.flags.tookRag = true; state.flags.drawerOpen = true;
      state.flags.tookFlint = true;
      state.flags.visitedLantern = true;
      inventory.add('oil');
      inventory.add('flint');
      player.x = 520; player.y = 560; player.facing = 1;
      dialogue.say('lensDusty');
    } else if (n === 3) {
      // the ending: lamp lit, beam sweeping, boat turning home
      state.scene = 'lantern';
      state.flags.tookFish = true; state.flags.catFed = true;
      state.flags.tookOil = true; state.flags.tookKey = true;
      state.flags.tookRag = true; state.flags.drawerOpen = true;
      state.flags.tookFlint = true; state.flags.visitedLantern = true;
      state.flags.lensPolished = true; state.flags.lampFilled = true;
      state.flags.lampLit = true;
      state.flags.endingAt = 0;
      inventory.add('rag');
      inventory.add('key');
      player.x = 500; player.y = 560; player.facing = 1;
      dialogue.sayLines([Dialogue.LINES.lampLit[0], Dialogue.LINES.lampLit[1]]);
    } else if (n === 4) {
      // the cat, fed, and the oil can revealed on the shelf
      state.scene = 'cottage';
      state.flags.tookFish = true; state.flags.catFed = true;
      inventory.add('rag');
      inventory.add('key');
      player.x = 700; player.y = 545; player.facing = 1;
      dialogue.sayLines([Dialogue.LINES.catFed[0], Dialogue.LINES.catFed[1]]);
    }
  }

  function selfTest() {
    const out = document.getElementById('test-results');
    const results = [];
    const check = function (name, ok) { results.push((ok ? 'PASS' : 'FAIL') + ' ' + name); };
    try {
      // a full playthrough, using the same functions a click would call
      check('starts in cottage', state.scene === 'cottage');
      Story.interact(G, 'logbook', null);
      check('logbook read', state.flags.readLogbook);
      Story.interact(G, 'cat', null);
      check('cat talked', state.flags.talkedCat);
      Story.interact(G, 'bucket', null);
      check('fish taken', inventory.has('fish'));
      Story.interact(G, 'cat', 'fish');
      check('cat fed', state.flags.catFed);
      check('fish spent', !inventory.has('fish'));
      Story.interact(G, 'shelf', null);
      check('oil taken', inventory.has('oil'));
      Story.interact(G, 'keyhook', null);
      check('key taken', inventory.has('key'));
      Story.interact(G, 'table', null);
      check('rag taken', inventory.has('rag'));
      Story.interact(G, 'drawer', null);
      check('drawer stays locked without key use', !state.flags.drawerOpen);
      Story.interact(G, 'drawer', 'key');
      check('drawer opened with key', state.flags.drawerOpen);
      Story.interact(G, 'drawer', null);
      check('flint taken', inventory.has('flint'));
      Story.interact(G, 'door', null);
      check('moved to lantern room', state.scene === 'lantern');
      Story.interact(G, 'lamp', 'flint');
      check('lamp refuses flint before oil and polish', !state.flags.lampLit);
      Story.interact(G, 'lens', 'rag');
      check('lens polished', state.flags.lensPolished);
      Story.interact(G, 'lamp', 'oil');
      check('lamp filled', state.flags.lampFilled);
      check('oil spent', !inventory.has('oil'));
      Story.interact(G, 'lamp', 'flint');
      check('lamp lit', state.flags.lampLit);
      check('flint spent', !inventory.has('flint'));
      check('all objectives done', Story.remainingCount(state) === 0);
      check('dialogue queued', dialogue.busy());
      // walk the dialogue out (the whole playthrough queues ~30 lines)
      let guard = 0;
      while (dialogue.busy() && guard++ < 150) { dialogue.next(); dialogue.tick(); }
      check('dialogue drains', !dialogue.busy());
      // wrong combinations do not break anything
      const before = JSON.stringify(state.flags);
      Story.interact(G, 'lens', 'key');
      check('wrong combo harmless', JSON.stringify(state.flags) === before);
    } catch (err) {
      results.push('FAIL exception: ' + err.message);
    }
    const passed = results.filter(function (r) { return r.indexOf('PASS') === 0; }).length;
    const text = 'SELFTEST ' + passed + '/' + results.length + '\n' + results.join('\n');
    if (out) { out.hidden = false; out.textContent = text; }
    document.title = 'SELFTEST ' + passed + '/' + results.length;
    window.__selftest = text;
  }

  /* ---------------- boot ---------------- */

  function boot() {
    const params = new URLSearchParams(window.location.search);
    const shot = parseInt(params.get('shot') || '0', 10);
    state.selftest = params.get('selftest') === '1';
    canvas.addEventListener('mousemove', function (e) { updateHover(toGameCoords(e)); });
    canvas.addEventListener('click', onClick);
    canvas.addEventListener('contextmenu', onRightClick);
    window.addEventListener('keydown', onKey);
    window.addEventListener('error', function (e) {
      const out = document.getElementById('test-results');
      if (out) { out.hidden = false; out.textContent += '\nJSERROR ' + e.message; }
    });
    if (shot >= 1 && shot <= 4) {
      applyShot(shot);
    } else {
      dialogue.say('intro');
    }
    if (state.selftest) window.setTimeout(selfTest, 300);
    window.requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  return G;
})();
