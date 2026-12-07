/* The Last Light — dialogue.js
   Everything anyone says. Mai narrates; Mướp the cat answers — and she
   remembers: what she says depends on what you have already done, on
   whether she has been fed, and on whether the lamp is burning. The
   dialogue bar types each line out, one at a time. */

'use strict';

const Dialogue = (function () {
  const LINES = {
    intro: [
      { who: 'mai', text: 'Storm night. The lamp is dark, the Sao Mai is still out there, and my brother is aboard her.' },
      { who: 'mai', text: 'Light the lamp before the storm takes the bay. First — what does the logbook say?' },
    ],

    logbook: [
      { who: 'mai', text: '“Lamp dark. Oil low. Flint in the drawer. Boat due before the storm.” My own handwriting, from this morning.' },
      { who: 'mai', text: 'So: oil for the lamp, flint to strike it, and a clean lens — or the light will scatter. One thing at a time.' },
    ],

    catFirst: [
      { who: 'muop', text: 'Mrrp. You are home late, Mai. The lamp is dark and the mice are laughing at me.' },
      { who: 'mai', text: 'I know, Mướp. The oil can is on the high shelf — behind you, I think. You are sitting on it. Again.' },
      { who: 'muop', text: 'Am I? How terrible. I am sure a fish would help me remember where it is.' },
    ],

    catHungry: [
      { who: 'muop', text: 'Mrrp. No fish, no information. Those are the rules. I did not make them. The mice did.' },
    ],

    catFed: [
      { who: 'muop', text: 'Mrrrrow! ...Fine. The oil can is yours. It was under me all along. You are welcome.' },
      { who: 'mai', text: 'Thank you, Your Majesty. Now — the drawer, the flint, and upstairs to the lamp.' },
    ],

    catAfterFed: [
      { who: 'muop', text: 'Mrrp. The oil can is on the shelf now. Go on. The boat is not going to light itself.' },
    ],

    catLampLit: [
      { who: 'muop', text: 'Mrrp! The light is back! I knew it was me. It was definitely me. ...Bring fish, to celebrate.' },
    ],

    takeFish: [
      { who: 'mai', text: 'One dried fish, stiff as a ruler. Mướp has been circling this bucket all afternoon.' },
    ],

    takeKey: [
      { who: 'mai', text: 'The brass key. Drawer, at last — you have been stuck since spring.' },
    ],

    takeRag: [
      { who: 'mai', text: 'A clean rag, folded twice. The lens upstairs is filmed with salt. This will fix that.' },
    ],

    drawerLocked: [
      { who: 'mai', text: 'Stuck fast. Damp wood, swollen shut. It needs the brass key from the hook by the door.' },
    ],

    drawerOpened: [
      { who: 'mai', text: 'There. The flint striker, right where father left it. One spark is all the lamp needs.' },
    ],

    takeFlint: [
      { who: 'mai', text: 'Flint striker, cold and grey. Strike it right and it throws a spark hot enough to wake a lamp.' },
    ],

    takeOil: [
      { who: 'mai', text: 'The oil can — heavy, and nearly full. Enough for one good night of light. It will have to be.' },
    ],

    lensDusty: [
      { who: 'mai', text: 'Salt has filmed the lens grey. Light through this would scatter like spilled milk. It needs the rag.' },
    ],

    lensPolished: [
      { who: 'mai', text: 'There — the glass is clear as seawater now. Every prism catches the candlelight. This lens is ready to throw a beam.' },
    ],

    lampNoOil: [
      { who: 'mai', text: 'The lamp is dry as bone. No oil, no flame. The can is downstairs — if Mướp has finished sitting on it.' },
    ],

    lampFilled: [
      { who: 'mai', text: 'Oil in, wick trimmed. The lamp is ready — it only wants a spark.' },
    ],

    lampNeedsPolish: [
      { who: 'mai', text: 'Not yet. The lens is still filmed with salt — strike now and the light would scatter. Polish it first.' },
    ],

    lampLit: [
      { who: 'mai', text: 'Yes — YES! The lamp catches! The beam is sweeping the bay!' },
      { who: 'mai', text: 'There she is — the Sao Mai, turning for home. Come home, brother. Come home.' },
    ],

    ending: [
      { who: 'muop', text: 'Mrrp. The light is back, the boat is coming home, and I am — mostly — the reason why.' },
      { who: 'mai', text: 'The last light of Đá Vàng burns again tonight. And tomorrow, we do it all over.' },
    ],

    wrongCombo: [
      { who: 'mai', text: 'That does nothing here. Think, Mai — what does this actually need?' },
    ],

    fishOnCat: [
      { who: 'muop', text: 'Mrrrrow! A fish! For me? You remembered! I am moving. I am moving right now.' },
    ],

    keyOnDrawer: [
      { who: 'mai', text: 'The brass key turns — stiff, then smooth. The drawer sighs open.' },
    ],

    ragOnLens: [
      { who: 'mai', text: 'Slow circles, like father taught me. The salt comes away, and the prisms wake up one by one.' },
    ],

    oilOnLamp: [
      { who: 'mai', text: 'Careful, careful — not a drop spilled. The lamp drinks it down.' },
    ],

    flintOnLamp: [
      { who: 'mai', text: 'Strike — spark — hold it to the wick...' },
    ],

    useNothing: [
      { who: 'mai', text: 'I need something in my hands first. Click an item in the strip below, then click what to use it on.' },
    ],

    help: [
      { who: 'mai', text: 'Click the floor to walk. Click something to use it — right-click to look closer. Pick up an item, then click it, then click what to use it on.' },
    ],
  };

  // The dialogue bar: a queue of lines, typed out one at a time.
  function createManager() {
    return {
      queue: [],
      current: null, // { who, text, shown }
      typing: false,
      onLineStart: null,

      say: function (key) {
        const lines = LINES[key];
        if (!lines) return;
        const self = this;
        lines.forEach(function (line) { self.queue.push(line); });
        if (!this.current) this.next();
      },

      sayLines: function (lines) {
        const self = this;
        lines.forEach(function (line) { self.queue.push(line); });
        if (!this.current) this.next();
      },

      next: function () {
        if (this.typing) {
          // finish the line at once instead of advancing
          if (this.current) this.current.shown = this.current.text.length;
          this.typing = false;
          return false;
        }
        if (this.queue.length === 0) {
          this.current = null;
          return false;
        }
        this.current = { who: this.queue[0].who, text: this.queue[0].text, shown: 0, startedAt: performance.now() };
        this.queue.shift();
        this.typing = true;
        if (this.onLineStart) this.onLineStart(this.current);
        return true;
      },

      // Time-based typing (45 chars a second), so a line finishes on a
      // wall clock, not on how many frames the browser happened to draw.
      tick: function () {
        if (this.current && this.typing) {
          const elapsed = (performance.now() - this.current.startedAt) / 1000;
          this.current.shown = Math.min(this.current.text.length, Math.floor(elapsed * 45));
          if (this.current.shown >= this.current.text.length) this.typing = false;
        }
      },

      busy: function () {
        return !!this.current || this.queue.length > 0;
      },

      clear: function () {
        this.queue = [];
        this.current = null;
        this.typing = false;
      },
    };
  }

  /** What Mướp says when you talk to her, from what she remembers. */
  function catLines(S) {
    if (S.flags.lampLit) return LINES.catLampLit;
    if (S.flags.catFed) return LINES.catAfterFed;
    if (S.flags.talkedCat) return LINES.catHungry;
    return LINES.catFirst;
  }

  return {
    LINES: LINES,
    createManager: createManager,
    catLines: catLines,
  };
})();
