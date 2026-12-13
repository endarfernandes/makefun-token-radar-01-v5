# NEST v5 — Token Launch Radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/endarfernandes/makefun-token-radar-01-v5/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/endarfernandes/makefun-token-radar-01-v5/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

A token launch radar for make.fun's [Build the best token launch radar](https://make.fun/bounty/token-radar-01)
bounty ($1,325). It reads a sealed DefiLlama snapshot of 758 protocols, finds the ones that still record
no token, and ranks them by **expected value: launch odds × value if it launches**. The cover leads with
the evidence: a KPI integrity strip, the best-farm lane by net per hour, an odds-vs-value scatter, and
the category breakdown — then the board.

## The model

- **Value if it launches** — a Huber fit of ln(market cap) on the snapshot's own 92 traded comps.
  Kept terms: size curve (ln TVL) + shrunk category effect + size×age interaction. Held-out miss
  **×3.16 leave-one-out / ×2.05 walk-forward** (flat median multiple: ×4.65 / ×4.46); nested 10-fold
  re-selection, which re-runs the term choice inside every fold, misses by **×3.31**. Every candidate
  term — chain count, growth, age, size squared, growth split by sign, a coin-flip control — joins
  only when it lowers **both** held-out misses. Ranges come from the held-out misses: P25–P75 covers
  49% of real caps leave-one-out and 54% walk-forward (honest is about one half).
- **Launch odds** — a logistic fit over the 442 peers the house rule keeps (outcome: records a token,
  base rate 0.552), turned into the chance of a token within 2 years given none so far. Kept terms:
  years listed, category token share (shrunk, prior 20), size, 7-day growth, chain count, age squared,
  negative growth, whether a listing date is recorded, stake/restaking and lending category dummies,
  age with undated = 0, size×growth, and an age hinge past two years — each kept only where both
  held-out Briers fell. Brier **0.180 (10-fold) / 0.194 (walk-forward)**, AUC **0.801 / 0.726**,
  against a base-rate Brier of 0.313. Candidate terms were selected on these same folds, so the
  printed scores carry a mild selection optimism.
- **Calibration, decomposed** — the methodology prints a Murphy decomposition of the final odds
  model from its out-of-fold predictions: reliability 0.0016, resolution 0.0666, uncertainty 0.2473,
  Brier skill score 0.272, with stated-vs-observed calibration bins. Reliability near zero says the
  remaining miss is discrimination, not calibration. It also reports the odds on two openly labelled
  peer bases: the headline 442-peer basis above, and a comp-only comparator (n=290, base rate 0.317,
  Brier 0.160 / AUC 0.820) that drops the not-priced token lane. Brier scores on different bases are
  not comparable — the denominator and outcome both change — so the headline stays the peer basis.
- **The board** — 198 rows: the 40-protocol watchlist, 138 early protocols below the $50M floor, and
  20 off-list protocols (a parent protocol is recorded for them) at a stated ×0.5 haircut. Total
  implied value $1.02B. Top of the board: Steakhouse Financial ($30.4M), Gauntlet ($25.6M),
  Veda ($19.1M).
- **Farm plans** — every row carries a costed, timed plan under a stated scenario: 10% of the implied
  value goes to users, an active farmer's qualifying actions earn 10× a passive deposit's share, the
  ticket scales with size ($500–$5,000) held for 26 weeks (a points season), capital charged 2% a
  year, and FARM needs $20 of net per hour of work. Verdicts: **85 FARM, 90 MARGINAL, 23 SKIP**.
  The top of the board is not the best farm — the cover's best-farm lane (BounceBit Prime, +$66/h)
  is where a farmer acts.
- **Proof, not promises** — the dashboard re-runs the same model file in the browser and checks every
  row against board.json; the parity badge says whether it matches. The methodology section prints
  the term-evidence tables, the Murphy decomposition, the two peer bases, the nested picks, the range
  honesty, and the full 758-protocol ledger.

A protocol is described as recording no token, never as having none: the snapshot is DefiLlama's
record, not proof. USDD and Bittensor dTAO record no token in this snapshot although tokens under
those names trade; the board follows the snapshot's record.

## Run it

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json>
```

Node 22+, standard library only. Deterministic: the same input gives the same bytes out.
Screenshots are taken with headless Chromium over the DevTools protocol (see the run notes).
