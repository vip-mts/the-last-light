# The Last Light — A Lighthouse Keeper's Tale

[![make.fun](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/vip-mts/the-last-light/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/vip-mts/the-last-light/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)

An original point-and-click adventure, built for the
[make.fun "Make the best point and click game" bounty](https://make.fun/bounty/best-point-and-click-game-20261206-2000).

Storm night at the Đá Vàng lighthouse. The great lamp is dark, and your
brother's fishing boat, the *Sao Mai*, is still out on the bay. You are
Mai, the keeper. Light the lamp before the storm takes the bay.

## How to play

Serve `game/` with any static file server and open `index.html` in desktop
Chrome. No network requests: every pixel, sound and word is made by the
page itself.

```sh
cd game && python3 -m http.server 8080
# open http://localhost:8080
```

- **Click the floor** to walk. **Click a thing** to use it.
  **Right-click** a thing to look at it closely.
- **Click an item** in the inventory strip to hold it, then **click what
  to use it on**.
- **Esc** deselect · **M** mute · **H** help · **1–5** hold an item.

## The night's work

1. Read the logbook — the night has a list.
2. Find lamp oil (Mướp the cat is sitting on it; she takes payment in fish).
3. Find the flint striker (the desk drawer has been stuck since spring).
4. Polish the great lens with the rag, or the light will scatter.
5. Fill the lamp, strike the flint, and bring the *Sao Mai* home.

Mướp remembers everything you do: what she says depends on whether she
has been fed, and on whether the lamp is burning.

## What is in here

- `game/index.html` — the page; `game/css/style.css` — page chrome.
- `game/js/main.js` — state, render loop, input, screenshots, self-test.
- `game/js/art.js` — every picture, painted in code (no image files).
- `game/js/world.js` — the two rooms and their hotspots.
- `game/js/dialogue.js` — everything Mai and Mướp say.
- `game/js/story.js` — the puzzle chain, as a small state machine.
- `game/js/inventory.js` — the strip along the bottom.
- `game/js/player.js` — Mai's walk.
- `game/js/audio.js` — all sounds and the music-box melody, synthesised
  with the Web Audio API.
- `screenshots/` — four real renders of the game's own code.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json` with the vendored make.fun
  library (`vendor/makefun-game.ts`, the kit's copy, unchanged).
- `.makefun/owner.json` — the claim file for the entry wallet.

Everything here is original: the story, the characters, the art, the
sounds and the music were made for this game. The game was play-tested
end to end in desktop Chrome; `?selftest=1` runs the whole story through
the same functions a click would call and reports 23/23 checks.

## License

MIT — see [LICENSE](LICENSE).
