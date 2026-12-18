# SOLSTICE DUEL 日月对决 — 60 Two-Faced Cards × 25 Foes, Flip-the-Eclipse Card Roguelike

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/zzz134679/solstice-duel-card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/zzz134679/solstice-duel-card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

An original card game for the make.fun bounty
[Make the best card game](https://make.fun/bounty/best-card-game-20261218-0000).

## The idea: every card has two faces

Each of the **60 cards** carries a **☀️ Sun face** (attack) and a **🌙 Moon
face** (block, heal, draw) — 120 faces in all, previewed on the strip at the
bottom of every card. The **eclipse phase** decides which face your whole hand
shows. **Flip the eclipse** (first flip each turn free) to swap every card at
once, and **alternate Sun → Moon → Sun plays** to charge the Harmony meter
into an **Eclipse Burst**. Playing the same face twice breaks the chain, so
every turn is a small rhythm puzzle: strike, guard, strike.

- **60 two-faced cards** in 6 families (Ember, Tide, Thorn, Storm, Star,
  Void), commons to rares, with burn / weak / vulnerable / strength /
  lifesteal / stun / block-bash effects and card upgrades
- **25 foes across 5 realms** (Dawnwood, Tideglass Coast, Ember Wastes,
  Stormspire Peaks, Eclipse Throne), each with a hand of cards on the table,
  a readable intent (attack / guard / charge / hex), and 5 bosses
- **3 modes**: Campaign (15-floor map with duels, elites, shops, campfires,
  strange encounters, bosses), Endless (scaling waves, score chase),
  Draft (pick 12 from the pool, win 8 duels)
- **24 relics** that stack for the run, **18 achievements**, a 60-card
  collection screen with Sun/Moon face toggle, gold economy, card removal
- Animated card play, floating damage, particles, screen shake, foe lunges,
  synthesized WebAudio sound (no audio files), keyboard + mouse
  (1–7 play, F flip, Space end turn, P pause, M mute), first-duel tutorial,
  progress and trophies saved locally
- Procedural SVG art throughout — **zero network requests**, plays offline
  from static files

## Play

Serve `game/` with any static server and open it in a desktop browser:

```sh
python3 -m http.server -d game 8127
# open http://localhost:8127/
```

## Layout

- `game/` — the playable game (`index.html` + `src/style.css` + ES modules:
  `game.js` flow, battle engine, Harmony/flip rules, map/shop/draft/end
  screens; `data.js` the 60 cards, 25 foes, 24 relics, 18 achievements,
  events; `art.js` procedural SVG card art, foe portraits, realm backdrops;
  `audio.js` synthesized sound)
- `screenshots/` — 4 real browser renders: title, battle table, victory,
  defeat (cover first)
- `main.ts` — Node 22 entry program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `LICENSE` — MIT
