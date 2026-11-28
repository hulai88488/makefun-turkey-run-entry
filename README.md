# Turkey Run — escape Thanksgiving dinner

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/hulai88488/makefun-turkey-run-entry/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/hulai88488/makefun-turkey-run-entry/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Thanksgiving is coming, and the farmer is coming for you. **Turkey Run** is an original side-scrolling escape game: a turkey runs 600 metres to the forest while the farmer chases it from behind.

## How to play

- **Space / Up / W or click** — jump. **Down / S or a low click** — duck.
- **Jump** the fences, pumpkins and hay bales. **Duck** under the swinging carving knives. **Clear** the oven — it is tall, only a full jump makes it.
- **Collect corn** (+10), **golden corn** (+25). A rare **feather** buys a life back.
- Every stumble lets the farmer gain on you. **Three stumbles and he catches you.** Run clean and he falls behind.
- Reach the forest at **600 m** and you escape Thanksgiving dinner.

The HUD shows your score, distance, corn, lives and how far the forest is. The run gets faster as you go. Your best score is kept in this browser.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

Or open `game/index.html` directly in a desktop browser. No build step, no network, no images: everything is drawn from code, and it plays offline with keyboard and mouse.

`?seed=N` fixes the obstacle and corn pattern; `?shot=start|play|end&seed=N` stages one scene for a screenshot.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.

## License

MIT. See [LICENSE](LICENSE).
