# Ashen Banner

[![make.fun bounty](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/akuraposo/bot-tactics-v1a/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/akuraposo/bot-tactics-v1a/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

Four heroes. Three missions. One banner against the returning dead.

**Ashen Banner** is a complete turn-based tactics game built for the
[make.fun best turn-based tactics game bounty](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600).
Command Ser Brann the Knight, Wren the Archer, Mira the Pyromancer and
Odile the Cleric across a burning village, a black-river bridge held by
hex archers, and the Ashen Throne itself — where Malachar the Lich waits
with an Ash Nova that scorches everyone standing beside his target.

## How it plays

- **10×8 grid, real terrain** — Deadwood and Ruins give cover and DEF,
  Cinder Hills extend bow range, the Black River blocks movement except
  at the bridge, and the Throne empowers whoever holds it.
- **Blue move range, red attack range** — click a hero and both light up;
  hover a destination to preview the path, hover an enemy to read the
  **forecast**: damage, hit %, cover, kill check, and the counterattack
  you would eat. Click to commit.
- **Counterattacks & status** — surviving defenders strike back; Mira
  sets targets Burning, Ghouls Poison, Odile mends and cleanses allies.
- **Initiative turn-order bar**, HP numbers on every unit, battle log,
  and an undead AI that hunts wounded heroes, finishes kills, targets the
  healer, and ends its moves in cover.
- **Campaign** — heroes level up (+HP/+ATK/+DEF, fully healed) between
  missions; win all three, or fall and retry the mission.
- Everything is drawn and synthesized in code: canvas art, WebAudio
  steel/bow/fire/holy sounds, no images, no network, no libraries.

## Controls

Open `game/index.html` in a desktop browser — static files, no build step.

- **Mouse** — click hero → click blue tile to move → click red enemy to strike
- **Arrows / WASD + Enter** — move the cursor and confirm (full keyboard play)
- **Tab** — next ready hero · **Space** — wait · **E** — end turn
- **Esc** — cancel selection · **H** — help · **M** — mute

## Layout

```
game/index.html      canvas shell (1280×720)
game/src/data.js     heroes, undead bestiary, terrain, three mission maps
game/src/board.js    movement flood-fill, attack rings, combat forecast
game/src/units.js    spawning, status ticks, level-up growth
game/src/ai.js       undead activation planning (kills, wounded, cover)
game/src/render.js   all canvas art: terrain, figures, screens, effects
game/src/hud.js      turn-order bar, unit card, forecast, log, buttons
game/src/audio.js    WebAudio-synthesized sound effects
game/src/main.js     controller: input, combat, phases, campaign flow
main.ts              hand-in program (copies game/ + screenshots/, dossier)
vendor/              make.fun dossier library (kit copy, unchanged)
screenshots/         four real renders of the game (cover first)
```

Deterministic scenes for screenshots/testing: `?shot=cover|forecast|levelup|title&seed=7`.
