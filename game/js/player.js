/* The Last Light — player.js
   Mai, the keeper: where she stands, where she is walking to, and the
   little bob and swing that say she is walking. Walking answers at
   once — a click starts her moving immediately, and the thing clicked
   happens the moment she arrives. */

'use strict';

const Player = (function () {
  const WALK_SPEED = 260; // px per second

  function create(x, y) {
    return {
      x: x,
      y: y,
      targetX: null,
      facing: 1,
      walkPhase: 0,
      walking: false,
      onArrive: null, // called once, when she reaches targetX
      steps: 0, // total steps taken, for the ending screen

      walkTo: function (tx, scene, onArrive) {
        tx = Math.max(scene.walkMinX, Math.min(scene.walkMaxX, tx));
        if (Math.abs(tx - this.x) < 4) {
          if (onArrive) onArrive();
          return;
        }
        this.targetX = tx;
        this.facing = tx >= this.x ? 1 : -1;
        this.onArrive = onArrive || null;
        this.walking = true;
      },

      update: function (dt) {
        if (this.targetX === null) {
          this.walking = false;
          this.walkPhase += dt * 1.2; // gentle idle sway
          return;
        }
        const dx = this.targetX - this.x;
        const step = WALK_SPEED * dt;
        if (Math.abs(dx) <= step) {
          this.x = this.targetX;
          this.targetX = null;
          this.walking = false;
          const cb = this.onArrive;
          this.onArrive = null;
          if (cb) cb();
        } else {
          this.x += Math.sign(dx) * step;
          this.walkPhase += dt * 9;
          this.walking = true;
          this.steps++;
          if (this.steps % 24 === 0) AudioEngine.step();
        }
      },
    };
  }

  return { create: create };
})();
