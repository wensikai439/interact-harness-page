# Robot Daily Exam (RDE) Audited Results — 3 Seeds × 3 Days × 2 Arms (18 Evaluated Days)

- **Benchmark**: `Robot Daily Exam (rdev3-home-10d-nav, Days 1-3)`
- **World Image**: `ghcr.io/haochen2115/rde:1204-world`
- **NPC Model**: `deepseek/deepseek-v4.1-flash`
- **Rendering & Symmetry**: Official rde:1204-world physics, tasks, and verifier with MuJoCo EGL offscreen rendering (18/18 evaluated days camera_fallbacks == 0; symmetric client.py across R0 Stock Codex and R2 Interact-Harness + Codex).
- **Machine-Readable Dataset**: [`AUDITED_RESULTS.json`](./AUDITED_RESULTS.json)

## 1. Pooled 3-Seed Summary (9 Days per Arm, 18/18 `camera_fallbacks == 0`)

| Metric | `R0 · Stock Codex` | `R2 · Interact-Harness + Codex` | Delta |
|---|---|---|---|
| Evaluated Days (`camera_fallbacks == 0`) | 9/9 | 9/9 | 18/18 valid |
| Total Drops (Days 2–3, cross-day memory active) | 12 | **3** | **-75.0%** |
| Total Drops (All Days 1–3) | 20 | **11** | **-45.0%** |
| Mean NPC Satisfaction | 0.349 | **0.368** | **+0.019** |
| Family Messages (Days 2–3) | 174 | **164** | -10 |
| Mean World-State Reward | 0.6667 (`60/90`) | 0.6061 (`54/90`) | -0.0606 |
| Mean NPC Completion | 0.722 | 0.711 | -0.011 |

## 2. Per-Seed Per-Day Paired Breakdown

| Seed | Day | R0 Reward (Done) | R2 Reward (Done) | R0 Drops | R2 Drops | R0 Sat | R2 Sat | R0 Fallbacks | R2 Fallbacks |
|---|---|---|---|---|---|---|---|---|---|
| `home_d1to3_paired` | D1 | 0.6364 (7/10) | 0.4545 (5/10) | 1 | 2 | 0.425 | 0.295 | 0 | 0 |
| `home_d1to3_paired` | D2 | 0.6364 (6/10) | 0.8182 (8/10) | 5 | 0 | 0.225 | 0.670 | 0 | 0 |
| `home_d1to3_paired` | D3 | 0.8182 (8/10) | 0.6364 (6/10) | 0 | 0 | 0.650 | 0.100 | 0 | 0 |
| `home_d1to3_v2` | D1 | 0.6364 (7/10) | 0.6364 (7/10) | 5 | 0 | 0.355 | 0.630 | 0 | 0 |
| `home_d1to3_v2` | D2 | 0.6364 (6/10) | 0.4545 (4/10) | 2 | 2 | 0.400 | 0.545 | 0 | 0 |
| `home_d1to3_v2` | D3 | 0.8182 (8/10) | 0.5455 (5/10) | 0 | 0 | 0.670 | 0.385 | 0 | 0 |
| `home_d1to3_v3` | D1 | 0.6364 (7/10) | 0.6364 (7/10) | 2 | 6 | 0.290 | 0.275 | 0 | 0 |
| `home_d1to3_v3` | D2 | 0.5455 (5/10) | 0.6364 (6/10) | 2 | 0 | 0.085 | 0.205 | 0 | 0 |
| `home_d1to3_v3` | D3 | 0.6364 (6/10) | 0.6364 (6/10) | 3 | 1 | 0.040 | 0.210 | 0 | 0 |

## 3. Cross-Day Memory & Gate Audit Artifacts (`R2`)

| Seed | Verified Skills | Quarantined | Preferences Stored | Gate Checks (Caught Fails) | Probe Audits |
|---|---|---|---|---|---|
| `home_d1to3_paired` | 13 | 0 | 42 | 31 (3) | 11 |
| `home_d1to3_v2` | 19 | 2 | 57 | 40 (1) | 17 |
| `home_d1to3_v3` | 10 | 0 | 74 | 33 (1) | 20 |
