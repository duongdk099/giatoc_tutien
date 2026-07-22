# Phạm Gia Ký

Prototype simulation core for a generational cultivation-family management game.

## Current milestone

The first playable simulation is complete: it creates a 12-person Phạm family and simulates monthly aging, births, deaths, succession, history, deterministic seeded RNG, and JSON save/load.

## Run

```bash
pnpm install
pnpm test
pnpm simulation:run --seed normal-001 --years 200
```

The simulation core is framework-free and can later be used by web, desktop, or CLI applications.
