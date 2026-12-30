# LIBERO-Pro Audited Results — Round 7 (96/96 Episodes Passed `flashrobo.report.inspect()`)

- **Base Model**: `DCTR/FlashRobo-27B-NVFP4` (BF16 KV Cache, 64k context, single-turn thinking cap 8192, `preserve_thinking=False` baseline batch)
- **External Guide (`T1`)**: Isolated read-only `gpt-6.3-astra (effort=high)` via `stdio MCP` (<=5 interactions)
- **Audit Status**: **96/96** episodes (`48 T0 + 16 T1 + 16 T2-Full + 16 T2-TextOnly`) verified zero-issue via `flashrobo.report.inspect()`
- **Machine-Readable Dataset**: [`libero_pro_r7_audited.json`](./libero_pro_r7_audited.json)

## 1. Aggregate Summary

- **Scale-48 `T0` Baseline (all 4 suites × 4 OOD perturbations)**: 9/48 (18.8%, 95%CI [10.2%, 31.9%], avg 95.0k tok, 2205s)
- **Pilot-16 `T0` Baseline (0 int)**: 3/16 (18.8%, 95%CI [6.6%, 43.0%], avg 100.1k tok, 2377s)
- **Pilot-16 `T1` Guided (<=5 int, external `gpt-6.3-astra high`)**: 3/16 (18.8%, 95%CI [6.6%, 43.0%], avg 60.8k tok, 1149s)
- **Pilot-16 `T2-Full` (strictly 0 int, frozen T1 executable memory)**: 4/16 (25.0%, 95%CI [10.2%, 49.5%], avg 71.4k tok, 1495s)
- **Pilot-16 `T2-TextOnly` (strictly 0 int, same frozen DB, text RAG ablation)**: 1/16 (6.2%, 95%CI [1.1%, 28.3%], avg 88.6k tok, 1947s)

## 2. Pilot-16 Per-Perturbation Breakdown

| Perturbation | T0 Baseline | T1 Guided (<=5 int) | T2-Full (0 int) | T2-TextOnly (0 int) |
|---|---|---|---|---|
| `object` | 1/4 (25.0%) | 1/4 (25.0%) | 0/4 (0.0%) | 0/4 (0.0%) |
| `swap` | 1/4 (25.0%) | 0/4 (0.0%) | 1/4 (25.0%) | 1/4 (25.0%) |
| `lan` | 0/4 (0.0%) | 1/4 (25.0%) | 2/4 (50.0%) | 0/4 (0.0%) |
| `task` | 1/4 (25.0%) | 1/4 (25.0%) | 1/4 (25.0%) | 0/4 (0.0%) |

## 3. Scale-48 `T0` Baseline Per-Suite & Per-Perturbation Breakdown

| Suite | `object` | `swap` | `lan` | `task` | Suite Total |
|---|---|---|---|---|---|
| `libero_spatial` | 2/3 | 1/3 | 1/3 | 1/3 | **5/12 (41.7%)** |
| `libero_object` | 0/3 | 0/3 | 1/3 | 2/3 | **3/12 (25.0%)** |
| `libero_goal` | 0/3 | 0/3 | 0/3 | 0/3 | **0/12 (0.0%)** |
| `libero_10` | 0/3 | 0/3 | 0/3 | 1/3 | **1/12 (8.3%)** |

## 4. Pilot-16 Paired Episode Matrix (64 Episodes)

| Episode | T0 | T1 | T2-Full | T2-TextOnly |
|---|---|---|---|---|
| `libero_10__lan__0-L0` | 0/1 (127k, 2892s, int=0) | 0/1 (109k, 2058s, int=5) | 0/1 (94k, 1968s, int=0) | 0/1 (128k, 2767s, int=0) |
| `libero_10__object__0-L0` | 0/1 (121k, 2847s, int=0) | 0/1 (74k, 1453s, int=3) | 0/1 (118k, 2416s, int=0) | 0/1 (127k, 2832s, int=0) |
| `libero_10__swap__0-L0` | 0/1 (122k, 2903s, int=0) | 0/1 (78k, 1486s, int=4) | 0/1 (85k, 1831s, int=0) | 0/1 (127k, 2832s, int=0) |
| `libero_10__task__0-L0` | 0/1 (127k, 3033s, int=0) | 0/1 (90k, 1586s, int=5) | 0/1 (127k, 2564s, int=0) | 0/1 (127k, 2642s, int=0) |
| `libero_goal__lan__0-L0` | 0/1 (126k, 3130s, int=0) | 0/1 (80k, 1459s, int=5) | 0/1 (118k, 2533s, int=0) | 0/1 (107k, 2445s, int=0) |
| `libero_goal__object__0-L0` | 0/1 (127k, 3143s, int=0) | 0/1 (63k, 1163s, int=5) | 0/1 (85k, 1835s, int=0) | 0/1 (114k, 2611s, int=0) |
| `libero_goal__swap__0-L0` | 0/1 (126k, 3133s, int=0) | 0/1 (73k, 1391s, int=3) | 0/1 (118k, 2555s, int=0) | 0/1 (125k, 2846s, int=0) |
| `libero_goal__task__0-L0` | 0/1 (126k, 3155s, int=0) | 0/1 (79k, 1499s, int=4) | 0/1 (116k, 2473s, int=0) | 0/1 (65k, 1541s, int=0) |
| `libero_object__lan__0-L0` | 0/1 (119k, 2840s, int=0) | 0/1 (43k, 752s, int=3) | 1/1 (28k, 494s, int=0) | 0/1 (56k, 1136s, int=0) |
| `libero_object__object__0-L0` | 0/1 (89k, 2148s, int=0) | 0/1 (34k, 582s, int=3) | 0/1 (62k, 1304s, int=0) | 0/1 (77k, 1718s, int=0) |
| `libero_object__swap__0-L0` | 0/1 (96k, 2288s, int=0) | 0/1 (45k, 886s, int=2) | 1/1 (7k, 124s, int=0) | 0/1 (62k, 1323s, int=0) |
| `libero_object__task__0-L0` | 1/1 (46k, 948s, int=0) | 1/1 (16k, 297s, int=0) | 1/1 (9k, 150s, int=0) | 0/1 (101k, 2195s, int=0) |
| `libero_spatial__lan__0-L0` | 0/1 (85k, 1947s, int=0) | 1/1 (35k, 684s, int=1) | 1/1 (12k, 247s, int=0) | 0/1 (73k, 1563s, int=0) |
| `libero_spatial__object__0-L0` | 1/1 (73k, 1648s, int=0) | 1/1 (46k, 950s, int=1) | 0/1 (51k, 1079s, int=0) | 0/1 (33k, 684s, int=0) |
| `libero_spatial__swap__1-L0` | 1/1 (33k, 630s, int=0) | 0/1 (55k, 1176s, int=2) | 0/1 (53k, 1131s, int=0) | 1/1 (29k, 613s, int=0) |
| `libero_spatial__task__0-L0` | 0/1 (51k, 1341s, int=0) | 0/1 (44k, 966s, int=2) | 0/1 (51k, 1208s, int=0) | 0/1 (60k, 1408s, int=0) |

## 5. Additional Scale-48 `T0` Episodes (32 Episodes)

| Episode | Suite | Perturbation | T0 Result | Tokens | Active Time | Steps |
|---|---|---|---|---|---|---|
| `libero_10__lan__1-L0` | `libero_10` | `lan` | 0/1 | 127k | 2987s | 450 |
| `libero_10__lan__2-L0` | `libero_10` | `lan` | 0/1 | 127k | 2909s | 322 |
| `libero_10__object__1-L0` | `libero_10` | `object` | 0/1 | 127k | 3077s | 295 |
| `libero_10__object__2-L0` | `libero_10` | `object` | 0/1 | 127k | 3017s | 396 |
| `libero_10__swap__1-L0` | `libero_10` | `swap` | 0/1 | 125k | 2974s | 302 |
| `libero_10__swap__2-L0` | `libero_10` | `swap` | 0/1 | 125k | 2869s | 291 |
| `libero_10__task__1-L0` | `libero_10` | `task` | 0/1 | 127k | 2888s | 369 |
| `libero_10__task__2-L0` | `libero_10` | `task` | 1/1 | 65k | 1408s | 245 |
| `libero_goal__lan__1-L0` | `libero_goal` | `lan` | 0/1 | 114k | 2610s | 300 |
| `libero_goal__lan__2-L0` | `libero_goal` | `lan` | 0/1 | 127k | 2849s | 295 |
| `libero_goal__object__1-L0` | `libero_goal` | `object` | 0/1 | 121k | 2867s | 184 |
| `libero_goal__object__2-L0` | `libero_goal` | `object` | 0/1 | 72k | 1583s | 300 |
| `libero_goal__swap__1-L0` | `libero_goal` | `swap` | 0/1 | 106k | 2546s | 300 |
| `libero_goal__swap__2-L0` | `libero_goal` | `swap` | 0/1 | 81k | 1855s | 300 |
| `libero_goal__task__1-L0` | `libero_goal` | `task` | 0/1 | 127k | 2969s | 291 |
| `libero_goal__task__3-L0` | `libero_goal` | `task` | 0/1 | 127k | 2986s | 279 |
| `libero_object__lan__1-L0` | `libero_object` | `lan` | 0/1 | 57k | 1259s | 280 |
| `libero_object__lan__2-L0` | `libero_object` | `lan` | 1/1 | 46k | 927s | 171 |
| `libero_object__object__1-L0` | `libero_object` | `object` | 0/1 | 68k | 1462s | 280 |
| `libero_object__object__2-L0` | `libero_object` | `object` | 0/1 | 83k | 1828s | 280 |
| `libero_object__swap__1-L0` | `libero_object` | `swap` | 0/1 | 120k | 2859s | 226 |
| `libero_object__swap__2-L0` | `libero_object` | `swap` | 0/1 | 123k | 2912s | 280 |
| `libero_object__task__1-L0` | `libero_object` | `task` | 1/1 | 44k | 936s | 177 |
| `libero_object__task__2-L0` | `libero_object` | `task` | 0/1 | 36k | 827s | 108 |
| `libero_spatial__lan__1-L0` | `libero_spatial` | `lan` | 0/1 | 106k | 2531s | 220 |
| `libero_spatial__lan__2-L0` | `libero_spatial` | `lan` | 1/1 | 42k | 814s | 143 |
| `libero_spatial__object__1-L0` | `libero_spatial` | `object` | 0/1 | 51k | 1108s | 220 |
| `libero_spatial__object__2-L0` | `libero_spatial` | `object` | 1/1 | 28k | 627s | 129 |
| `libero_spatial__swap__2-L0` | `libero_spatial` | `swap` | 0/1 | 60k | 1421s | 220 |
| `libero_spatial__swap__3-L0` | `libero_spatial` | `swap` | 0/1 | 127k | 3019s | 203 |
| `libero_spatial__task__1-L0` | `libero_spatial` | `task` | 0/1 | 54k | 1205s | 220 |
| `libero_spatial__task__2-L0` | `libero_spatial` | `task` | 1/1 | 72k | 1697s | 204 |
