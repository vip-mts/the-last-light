/* The Last Light — inventory.js
   The strip along the bottom of the screen: what Mai carries, what is
   selected, and the verbs that come from using one thing on another.
   Items are drawn by art.js; this file owns the list, the selection
   and the strip's geometry. */

'use strict';

const Inventory = (function () {
  const ITEMS = {
    rag: { name: 'Clean rag', hint: 'For wiping salt off glass.' },
    key: { name: 'Brass key', hint: 'Opens the desk drawer.' },
    fish: { name: 'Dried fish', hint: 'Mướp’s favourite currency.' },
    oil: { name: 'Oil can', hint: 'Nearly full. Enough for one night of light.' },
    flint: { name: 'Flint striker', hint: 'One good spark is all it takes.' },
  };

  const STRIP = { x: 0, y: 648, w: 1280, h: 72 };
  const SLOT = 56;
  const GAP = 10;
  const FIRST_X = 24;

  function create() {
    return {
      items: [], // item ids, in pickup order
      selected: null, // selected item id, or null

      has: function (id) { return this.items.indexOf(id) >= 0; },

      add: function (id) {
        if (!this.has(id)) this.items.push(id);
      },

      remove: function (id) {
        const i = this.items.indexOf(id);
        if (i >= 0) this.items.splice(i, 1);
        if (this.selected === id) this.selected = null;
      },

      toggleSelect: function (id) {
        this.selected = this.selected === id ? null : id;
      },

      /** The slot rect for the n-th item (0-based). */
      slotRect: function (n) {
        return {
          x: FIRST_X + n * (SLOT + GAP),
          y: STRIP.y + 8,
          w: SLOT,
          h: SLOT,
        };
      },

      /** Which item slot, if any, holds this point. */
      slotAt: function (px, py) {
        for (let n = 0; n < this.items.length; n++) {
          const r = this.slotRect(n);
          if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) return this.items[n];
        }
        return null;
      },

      /** Where the strip's label sits (item name + hint when selected). */
      labelFor: function (id) {
        const item = ITEMS[id];
        return item ? item.name + ' — ' + item.hint : '';
      },
    };
  }

  function drawStrip(g, inv, hoverItem, t) {
    // strip background
    g.fillStyle = '#141a20';
    g.fillRect(STRIP.x, STRIP.y, STRIP.w, STRIP.h);
    g.fillStyle = '#c9a227';
    g.fillRect(STRIP.x, STRIP.y, STRIP.w, 2);
    // the slots (the strip needs no caption: the slots say it themselves)
    inv.items.forEach(function (id, n) {
      const r = inv.slotRect(n);
      const selected = inv.selected === id;
      const hovered = hoverItem === id;
      g.fillStyle = selected ? '#3a2f16' : '#1e262e';
      g.fillRect(r.x, r.y, r.w, r.h);
      g.strokeStyle = selected ? '#ffd98a' : hovered ? '#c9a227' : '#3a4652';
      g.lineWidth = selected ? 3 : 1.5;
      g.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
      Art.drawItemIcon(g, id, r.x + r.w / 2, r.y + r.h / 2, 44);
    });
    // label line: selected item, or the hovered one, or the hint
    const shown = inv.selected || hoverItem;
    g.font = '15px Georgia, serif';
    g.textAlign = 'left';
    if (shown) {
      g.fillStyle = '#e8dcc0';
      g.fillText(Inventory.labelFor(shown), FIRST_X + 320, STRIP.y + 42);
    } else if (inv.items.length === 0) {
      g.fillStyle = '#6a7682';
      g.fillText('Empty hands. Click something in the scene to pick it up.', FIRST_X + 320, STRIP.y + 42);
    } else {
      g.fillStyle = '#6a7682';
      g.fillText('Click an item to hold it, then click what to use it on.', FIRST_X + 320, STRIP.y + 42);
    }
    // item count
    g.fillStyle = '#8b98a5';
    g.font = '12px Georgia, serif';
    g.textAlign = 'right';
    g.fillText(inv.items.length + ' item' + (inv.items.length === 1 ? '' : 's'), STRIP.w - 24, STRIP.y + 42);
  }

  return {
    ITEMS: ITEMS,
    STRIP: STRIP,
    create: create,
    drawStrip: drawStrip,
    labelFor: function (id) {
      const item = ITEMS[id];
      return item ? item.name + ' — ' + item.hint : '';
    },
  };
})();
