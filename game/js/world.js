/* The Last Light — world.js
   The two rooms and everything clickable in them. A hotspot is a piece
   of the painted scene the player can walk to, look at, talk to, take
   from or use an inventory item on. Coordinates match art.js exactly,
   so what you see is what you can click. */

'use strict';

const World = (function () {
  function rect(x, y, w, h) { return { kind: 'rect', x: x, y: y, w: w, h: h }; }
  function circle(x, y, r) { return { kind: 'circle', x: x, y: y, r: r }; }

  function inShape(shape, px, py) {
    if (shape.kind === 'rect') {
      return px >= shape.x && px <= shape.x + shape.w && py >= shape.y && py <= shape.y + shape.h;
    }
    const dx = px - shape.x;
    const dy = py - shape.y;
    return dx * dx + dy * dy <= shape.r * shape.r;
  }

  const COTTAGE = {
    id: 'cottage',
    name: "The Keeper's Cottage",
    floorY: 545,
    walkMinX: 90,
    walkMaxX: 1210,
    hotspots: [
      {
        id: 'fireplace',
        shapes: [rect(70, 250, 220, 270)],
        stand: { x: 300, y: 545 },
        label: function () { return 'Warm your hands'; },
        look: 'The fire is burning low. Mai banked it this morning, before the lamp went out and the day went sideways.',
        glint: false,
      },
      {
        id: 'clock',
        shapes: [rect(100, 195, 70, 55)],
        stand: { x: 200, y: 545 },
        label: function () { return 'Look at the clock'; },
        look: 'Half past six. The Sao Mai should have been home an hour ago. The storm is not waiting for anyone.',
        glint: false,
      },
      {
        id: 'window',
        shapes: [rect(880, 100, 200, 210)],
        stand: { x: 980, y: 545 },
        label: function () { return 'Look out at the storm'; },
        look: 'Rain hammers the glass. Out past the breakwater, a single small lamp bobs on the black water. The Sao Mai, still out there.',
        glint: false,
      },
      {
        id: 'logbook',
        shapes: [rect(400, 380, 240, 140)],
        stand: { x: 520, y: 545 },
        label: function (S) { return S.flags.readLogbook ? 'Read the logbook' : 'Read the logbook'; },
        look: 'The logbook, open at today. Mai’s own handwriting: “Lamp dark. Oil low. Flint in the drawer. Boat due before the storm. — Light it, Mai.”',
        glint: function (S) { return !S.flags.readLogbook; },
      },
      {
        id: 'drawer',
        shapes: [rect(460, 420, 120, 55)],
        stand: { x: 520, y: 545 },
        label: function (S) {
          if (S.flags.drawerOpen) return S.flags.tookFlint ? 'Look in the drawer' : 'Take the flint striker';
          return 'Open the desk drawer';
        },
        look: 'The desk drawer. It sticks in the damp — it has needed the brass key since spring, and Mai keeps forgetting.',
        glint: function (S) { return !S.flags.drawerOpen && S.flags.tookKey; },
      },
      {
        id: 'shelf',
        shapes: [rect(660, 120, 180, 80)],
        stand: { x: 750, y: 545 },
        label: function (S) {
          if (S.flags.catFed) return S.flags.tookOil ? 'Look at the shelf' : 'Take the oil can';
          return 'Look at the shelf';
        },
        look: 'The high shelf. Jars of nails and twine — and behind the cat, something brass glints. Mướp is sitting on it. Of course she is.',
        glint: function (S) { return S.flags.catFed && !S.flags.tookOil; },
      },
      {
        id: 'cat',
        shapes: function (S) {
          return S.flags.catFed ? [circle(350, 510, 60)] : [circle(778, 160, 55)];
        },
        stand: function (S) { return S.flags.catFed ? { x: 430, y: 545 } : { x: 750, y: 545 }; },
        label: function (S) { return S.flags.catFed ? 'Talk to Mướp' : 'Talk to Mướp'; },
        look: 'Mướp, the lighthouse cat. Orange, round, and entirely convinced the lighthouse belongs to her.',
        glint: function (S) { return !S.flags.talkedCat; },
      },
      {
        id: 'bucket',
        shapes: [rect(1050, 470, 60, 90)],
        stand: { x: 1080, y: 545 },
        label: function (S) { return S.flags.tookFish ? 'Look in the bucket' : 'Take the dried fish'; },
        look: 'The bait bucket. One dried fish left, stiff as a ruler. Mướp has been circling it all afternoon.',
        glint: function (S) { return !S.flags.tookFish; },
      },
      {
        id: 'table',
        shapes: [rect(700, 420, 150, 140)],
        stand: { x: 775, y: 545 },
        label: function (S) { return S.flags.tookRag ? 'Look at the table' : 'Take the rag'; },
        look: 'The side table. A clean rag, folded twice — Mai folds it twice every morning, out of habit, out of hope.',
        glint: function (S) { return !S.flags.tookRag; },
      },
      {
        id: 'keyhook',
        shapes: [rect(1110, 280, 46, 60)],
        stand: { x: 1130, y: 545 },
        label: function (S) { return S.flags.tookKey ? 'Look at the hook' : 'Take the brass key'; },
        look: 'A brass key on a hook by the door. It opens the desk drawer — and nothing else in this house, no matter how often Mai tries it on the lamp room.',
        glint: function (S) { return !S.flags.tookKey; },
      },
      {
        id: 'door',
        shapes: [rect(1150, 190, 116, 330)],
        stand: { x: 1200, y: 545 },
        label: function () { return 'Climb to the lamp room'; },
        look: 'The door to the lamp room, up the iron stair. Behind it: the great lens, the dark lamp, and the whole of tonight.',
        glint: function (S) { return S.flags.tookOil && S.flags.tookFlint; },
      },
    ],
  };

  const LANTERN = {
    id: 'lantern',
    name: 'The Lamp Room',
    floorY: 560,
    walkMinX: 110,
    walkMaxX: 1180,
    hotspots: [
      {
        id: 'lamp',
        shapes: [circle(640, 300, 46)],
        stand: { x: 640, y: 560 },
        label: function (S) {
          if (S.flags.lampLit) return 'Look at the burning lamp';
          if (!S.flags.lampFilled) return 'Fill the lamp';
          return 'Strike the flint';
        },
        look: 'The lamp at the heart of the lens. Brass, patient, dark. It has lit this coast for forty years, and it is waiting on Mai.',
        glint: function (S) { return !S.flags.lampLit && S.flags.lampFilled && S.flags.tookFlint; },
      },
      {
        id: 'lens',
        shapes: [circle(640, 300, 150)],
        stand: { x: 640, y: 560 },
        label: function (S) { return S.flags.lensPolished ? 'Look at the lens' : 'Polish the lens'; },
        look: 'The great Fresnel lens. Salt has filmed it grey — light through this would scatter like spilled milk. It needs the rag.',
        glint: function (S) { return !S.flags.lensPolished && S.flags.tookRag; },
      },
      {
        id: 'sea',
        shapes: [rect(90, 90, 210, 290), rect(520, 80, 240, 300), rect(980, 90, 210, 290)],
        stand: { x: 640, y: 560 },
        label: function () { return 'Look out to sea'; },
        look: 'The bay in a storm: black water, white caps, and one small lamp still bobbing out there. The Sao Mai. Her brother’s boat. Still out there.',
        glint: false,
      },
      {
        id: 'chart',
        shapes: [rect(330, 120, 120, 150)],
        stand: { x: 390, y: 560 },
        label: function () { return 'Look at the chart'; },
        look: 'The chart of the bay, marked in her father’s hand. A red cross where the rocks are, and a circle, in pencil, around home.',
        glint: false,
      },
      {
        id: 'crank',
        shapes: [rect(1180, 365, 70, 70)],
        stand: { x: 1150, y: 560 },
        label: function () { return 'Turn the crank'; },
        look: 'The crank that turns the lens. Once the lamp burns, this is what sweeps its beam across the water, slow as a heartbeat.',
        glint: false,
      },
      {
        id: 'drum',
        shapes: [rect(1120, 460, 90, 96)],
        stand: { x: 1120, y: 560 },
        label: function () { return 'Look at the oil drum'; },
        look: 'The reserve oil drum. Empty — Mai used the last of it on Tuesday, and the supply boat never came. The can in her hand is all there is.',
        glint: false,
      },
      {
        id: 'stairs',
        shapes: [rect(60, 480, 200, 100)],
        stand: { x: 160, y: 560 },
        label: function () { return 'Go down to the cottage'; },
        look: 'The iron stair, spiralling down to the cottage. Warmth and the cat are down there. The storm is up here.',
        glint: false,
      },
    ],
  };

  function sceneById(id) {
    return id === 'lantern' ? LANTERN : COTTAGE;
  }

  function shapesOf(hotspot, S) {
    return typeof hotspot.shapes === 'function' ? hotspot.shapes(S) : hotspot.shapes;
  }

  function standOf(hotspot, S) {
    return typeof hotspot.stand === 'function' ? hotspot.stand(S) : hotspot.stand;
  }

  function labelOf(hotspot, S) {
    return typeof hotspot.label === 'function' ? hotspot.label(S) : hotspot.label;
  }

  function glintOf(hotspot, S) {
    if (typeof hotspot.glint === 'function') return hotspot.glint(S);
    return !!hotspot.glint;
  }

  /** The topmost hotspot under a point, or null. Smaller shapes win over
      bigger ones (the lamp inside the lens). */
  function hotspotAt(sceneId, px, py, S) {
    const scene = sceneById(sceneId);
    const hits = [];
    scene.hotspots.forEach(function (h) {
      shapesOf(h, S).forEach(function (shape) {
        if (inShape(shape, px, py)) hits.push({ hotspot: h, shape: shape });
      });
    });
    if (hits.length === 0) return null;
    hits.sort(function (a, b) {
      const areaA = a.shape.kind === 'circle' ? a.shape.r * a.shape.r : a.shape.w * a.shape.h;
      const areaB = b.shape.kind === 'circle' ? b.shape.r * b.shape.r : b.shape.w * b.shape.h;
      return areaA - areaB;
    });
    return hits[0].hotspot;
  }

  /** Anchor points where the game draws twinkling glints. */
  function glintAnchors(sceneId, S) {
    const scene = sceneById(sceneId);
    const out = [];
    const anchors = {
      logbook: [520, 392],
      drawer: [520, 448],
      shelf: [788, 144],
      cat: S.flags.catFed ? [350, 500] : [778, 150],
      bucket: [1082, 468],
      table: [776, 422],
      keyhook: [1132, 312],
      lamp: [640, 300],
      lens: [550, 210],
    };
    scene.hotspots.forEach(function (h) {
      if (glintOf(h, S) && anchors[h.id]) out.push(anchors[h.id]);
    });
    return out;
  }

  return {
    sceneById: sceneById,
    hotspotAt: hotspotAt,
    shapesOf: shapesOf,
    standOf: standOf,
    labelOf: labelOf,
    glintAnchors: glintAnchors,
    COTTAGE: COTTAGE,
    LANTERN: LANTERN,
  };
})();
