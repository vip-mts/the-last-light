/* The Last Light — story.js
   The puzzle chain, as a small state machine. Every flag is one fact
   about the night: what Mai has read, taken, fed, polished, filled and
   lit. Interactions go through here: a hotspot click with an item in
   hand, a plain click, or a right-click look. The story is solved from
   the fiction — feed the cat to move her, oil the lamp, polish the
   lens — never by combining everything with everything. */

'use strict';

const Story = (function () {
  function createFlags() {
    return {
      readLogbook: false,
      talkedCat: false,
      tookFish: false,
      catFed: false,
      tookOil: false,
      tookKey: false,
      tookRag: false,
      drawerOpen: false,
      tookFlint: false,
      lensPolished: false,
      lampFilled: false,
      lampLit: false,
      visitedLantern: false,
      endingShown: false,
    };
  }

  function objectives(S) {
    const done = function (flag) { return S.flags[flag]; };
    const list = [];
    list.push({ text: 'Read the logbook', done: done('readLogbook') });
    list.push({ text: 'Find lamp oil', done: done('tookOil') });
    list.push({ text: 'Find the flint striker', done: done('tookFlint') });
    list.push({ text: 'Polish the great lens', done: done('lensPolished') });
    list.push({ text: 'Fill the lamp, then light it', done: done('lampLit') });
    return list;
  }

  function remainingCount(S) {
    return objectives(S).filter(function (o) { return !o.done; }).length;
  }

  /** The main interaction: Mai has arrived at a hotspot. `item` is the
      inventory id in hand, or null. Returns nothing; it queues dialogue
      and changes flags through the game object G. */
  function interact(G, hotspotId, item) {
    const S = G.state;
    const F = S.flags;
    const say = function (key) { G.dialogue.say(key); };
    const sayLines = function (lines) { G.dialogue.sayLines(lines); };

    // --- using an item on a hotspot ---
    if (item) {
      if (hotspotId === 'cat' && item === 'fish') {
        if (F.catFed) { say('catAfterFed'); }
        else {
          F.catFed = true;
          G.inventory.remove('fish');
          AudioEngine.meow();
          AudioEngine.success();
          say('fishOnCat');
          G.dialogue.queue.push(Dialogue.LINES.catFed[0]);
          G.dialogue.queue.push(Dialogue.LINES.catFed[1]);
        }
        return;
      }
      if (hotspotId === 'drawer' && item === 'key') {
        if (F.drawerOpen) { say('drawerOpened'); }
        else {
          F.drawerOpen = true;
          AudioEngine.success();
          say('keyOnDrawer');
          G.dialogue.queue.push(Dialogue.LINES.drawerOpened[0]);
        }
        return;
      }
      if (hotspotId === 'lens' && item === 'rag') {
        if (F.lensPolished) { say('lensPolished'); }
        else {
          F.lensPolished = true;
          AudioEngine.success();
          say('ragOnLens');
          G.dialogue.queue.push(Dialogue.LINES.lensPolished[0]);
        }
        return;
      }
      if (hotspotId === 'lamp' && item === 'oil') {
        if (F.lampFilled) { say('lampFilled'); }
        else {
          F.lampFilled = true;
          G.inventory.remove('oil');
          AudioEngine.success();
          say('oilOnLamp');
          G.dialogue.queue.push(Dialogue.LINES.lampFilled[0]);
        }
        return;
      }
      if (hotspotId === 'lamp' && item === 'flint') {
        lightLamp(G);
        return;
      }
      // every other combination is a gentle no, with a sound
      AudioEngine.fail();
      say('wrongCombo');
      return;
    }

    // --- plain clicks ---
    switch (hotspotId) {
      case 'logbook':
        if (!F.readLogbook) {
          F.readLogbook = true;
          AudioEngine.pageTurn();
          say('logbook');
        } else {
          sayLines([{ who: 'mai', text: '“Lamp dark. Oil low. Flint in the drawer.” Short, to the point. Father would approve.' }]);
        }
        return;
      case 'cat':
        if (!F.talkedCat) F.talkedCat = true;
        if (F.catFed && !F.lampLit) { say('catAfterFed'); return; }
        if (F.lampLit) { say('catLampLit'); return; }
        sayLines(Dialogue.catLines(S));
        if (!F.catFed) AudioEngine.meow();
        return;
      case 'bucket':
        if (!F.tookFish) {
          F.tookFish = true;
          G.inventory.add('fish');
          AudioEngine.pickup();
          say('takeFish');
        } else {
          sayLines([{ who: 'mai', text: 'Empty now, but for the smell of fish. Mướp will be sniffing it for days.' }]);
        }
        return;
      case 'keyhook':
        if (!F.tookKey) {
          F.tookKey = true;
          G.inventory.add('key');
          AudioEngine.pickup();
          say('takeKey');
        } else {
          sayLines([{ who: 'mai', text: 'An empty hook, and a drawer that is finally open. Progress.' }]);
        }
        return;
      case 'table':
        if (!F.tookRag) {
          F.tookRag = true;
          G.inventory.add('rag');
          AudioEngine.pickup();
          say('takeRag');
        } else {
          sayLines([{ who: 'mai', text: 'The table is bare now. The rag is in my pocket, and the lens is waiting.' }]);
        }
        return;
      case 'shelf':
        if (!F.catFed) {
          sayLines([{ who: 'mai', text: 'Mướp is curled on the shelf, asleep — or pretending to be. Something brass glints behind her.' }]);
        } else if (!F.tookOil) {
          F.tookOil = true;
          G.inventory.add('oil');
          AudioEngine.pickup();
          say('takeOil');
        } else {
          sayLines([{ who: 'mai', text: 'Jars of nails and twine. The oil can is gone — it is in my hand, where it belongs.' }]);
        }
        return;
      case 'drawer':
        if (F.drawerOpen) {
          if (!F.tookFlint) {
            F.tookFlint = true;
            G.inventory.add('flint');
            AudioEngine.pickup();
            say('takeFlint');
          } else {
            sayLines([{ who: 'mai', text: 'The drawer is empty now, except for a pencil stub and a button. The flint is in my pocket.' }]);
          }
        } else {
          AudioEngine.fail();
          say('drawerLocked');
        }
        return;
      case 'lens':
        if (F.lensPolished) {
          sayLines([{ who: 'mai', text: 'Clear as seawater. When the lamp burns, this lens will throw its beam clean across the bay.' }]);
        } else {
          say('lensDusty');
        }
        return;
      case 'lamp':
        if (F.lampLit) {
          sayLines([{ who: 'mai', text: 'Burning bright and steady. The beam is out there, sweeping the water, calling the Sao Mai home.' }]);
        } else if (!F.lampFilled) {
          say('lampNoOil');
        } else if (!F.lensPolished) {
          say('lampNeedsPolish');
        } else {
          sayLines([{ who: 'mai', text: 'Oil in, lens clean. It only wants a spark — the flint striker, on the lamp.' }]);
        }
        return;
      case 'door':
        G.changeScene('lantern');
        if (!F.visitedLantern) {
          F.visitedLantern = true;
          sayLines([
            { who: 'mai', text: 'The lamp room. Rain on the glass, the lens grey with salt — and the lamp, dark, at its heart.' },
            { who: 'mai', text: 'Polish the lens, fill the lamp, strike the flint. Then the light goes home.' },
          ]);
        }
        return;
      case 'stairs':
        G.changeScene('cottage');
        return;
      case 'crank':
        if (F.lampLit) {
          sayLines([{ who: 'mai', text: 'The crank turns on its own now, slow as a heartbeat, sweeping the beam across the bay.' }]);
        } else {
          sayLines([{ who: 'mai', text: 'The crank turns the lens — but there is no light to turn yet. Lamp first.' }]);
        }
        return;
      case 'fireplace':
        sayLines([{ who: 'mai', text: 'Warmth, for a moment. Then back to it — the lamp will not light itself.' }]);
        return;
      default:
        return;
    }
  }

  /** Lighting the lamp: the story's climax. Requires oil in the lamp
      and a polished lens; the flint is spent on the spark. */
  function lightLamp(G) {
    const F = G.state.flags;
    if (F.lampLit) {
      G.dialogue.say('lampLit');
      return;
    }
    if (!F.lampFilled) {
      AudioEngine.fail();
      G.dialogue.say('lampNoOil');
      return;
    }
    if (!F.lensPolished) {
      AudioEngine.fail();
      G.dialogue.say('lampNeedsPolish');
      return;
    }
    F.lampLit = true;
    G.inventory.remove('flint');
    AudioEngine.lampLit();
    G.dialogue.say('flintOnLamp');
    G.dialogue.queue.push(Dialogue.LINES.lampLit[0]);
    G.dialogue.queue.push(Dialogue.LINES.lampLit[1]);
    G.dialogue.queue.push(Dialogue.LINES.ending[0]);
    G.dialogue.queue.push(Dialogue.LINES.ending[1]);
    G.state.endingAt = G.state.time;
  }

  /** Examine (right-click): a look line, no state change. */
  function look(G, hotspotId) {
    const scene = World.sceneById(G.state.scene);
    let found = null;
    scene.hotspots.forEach(function (h) { if (h.id === hotspotId) found = h; });
    if (found && found.look) {
      G.dialogue.sayLines([{ who: 'mai', text: found.look }]);
    }
  }

  return {
    createFlags: createFlags,
    objectives: objectives,
    remainingCount: remainingCount,
    interact: interact,
    look: look,
    lightLamp: lightLamp,
  };
})();
