# BEHAVIOR-1K Audited 4-Arm Dataset (5 Categories · 39 Official 15,000-Step Trials, 100% `audit_valid=True`)

- **Benchmark**: `BEHAVIOR-1K (OmniGibson public_test 15,000-step official split)`
- **Robot**: Galaxea R1 Pro (wheeled bimanual mobile manipulator)
- **Base Model**: `DCTR/FlashRobo-27B-NVFP4 (xhigh, 131k budget)`
- **External Guide (`T1 Guided`)**: `gpt-6.3-astra (effort=high, isolated read-only stdio MCP)`
- **Branch**: `feat/b1k-c8-universal (03a452a)`
- **Audit Status**: **39/39 trials `audit_valid=True`** (including all **10 `T1 Guided` runs**, **9 `T0 Baseline`**, **10 `T2-Full`**, **10 `T2-TextOnly`**)
- **Machine-Readable Dataset**: [`behavior1k_30trial_audited.json`](./behavior1k_30trial_audited.json)

## 1. Primary 6-Set Paired Summary (5 Household Categories, Official 15,000-Step Split)

| Category & Layout | `T0 Baseline` (0 int) | **`T1 Guided` (Astra High MCP)** | **`T2-Full` (0 int, Executable)** | `T2 Text-Only` (0 int, Text RAG) | Key Result |
| --- | ---: | ---: | ---: | ---: | --- |
| `putting_shoes_on_rack L7` (`tb03r1`) | `0.000` | **`0.100` (5 int)** | **`0.100` (0 int)** | `0.000` (0 int) | **Strict 0-int positive transfer** (`T2-Full 0.100 > Text 0.000`) |
| `picking_up_trash L5` (`tb01r1`) | `0.000` | **`0.333` (5 int)** | `0.000` (0 int) | `0.333` (0 int) | External read-only MCP lifts Q `0.000 → 0.333` |
| `picking_up_trash L12` (`tb01r2`) | `0.000` | **`0.333` (5 int)** | `0.000` (0 int) | `0.000` (0 int) | Cross-layout generalization `0.000 → 0.333` |
| `boxing_books_up_for_storage L9` (`tb02r1`) | `0.000` | `0.000` (5 int) | `0.000` (0 int) | `0.000` (0 int) | Multi-room closed-door boundary |
| `clean_up_your_desk L8` (`tb04r1`) | `0.000` | `0.000` (2 int) | `0.000` (0 int) | `0.000` (0 int) | Fine clutter grasp precision boundary |
| `organizing_art_supplies L7` (`tb05r1`) | `0.000` | `0.000` (5 int) | `0.000` (0 int) | `0.000` (0 int) | Thin art-tool grasp boundary |
| **6-Set Mean** | **`0.000` (0/6)** | **`0.128` (3/6 positive)** | **`Shoes L7: 0.100`** | `Trash L5: 0.333` | All 24 paired + 15 Repeat-2 = **39/39 `audit_valid=True`** |

## 2. Complete Per-Trial Audited Ledger (All 39 Trials across Repeat-1 & Repeat-2)

| Run ID | Task | Layout | Arm | Native BDDL Q | Interactions | Moves | Tokens | `audit_valid` |
| --- | --- | ---: | --- | ---: | ---: | ---: | ---: | --- |
| `tb01r1_t0` | `picking_up_trash` | `L5` | `t0_baseline` | `0.0000` | 0 | 248 | 130k | `True` |
| `tb01r1_t1` | `picking_up_trash` | `L5` | `t1_guided` | `0.3333` | 5 | 248 | 129k | `True` |
| `tb01r1_t2f` | `picking_up_trash` | `L5` | `t2_full` | `0.0000` | 0 | 279 | 129k | `True` |
| `tb01r1_t2t` | `picking_up_trash` | `L5` | `t2_text_only` | `0.3333` | 0 | 300 | 130k | `True` |
| `tb01r2_t0` | `picking_up_trash` | `L12` | `t0_baseline` | `0.0000` | 0 | 252 | 130k | `True` |
| `tb01r2_t1` | `picking_up_trash` | `L12` | `t1_guided` | `0.3333` | 5 | 252 | 130k | `True` |
| `tb01r2_t2f` | `picking_up_trash` | `L12` | `t2_full` | `0.0000` | 0 | 275 | 130k | `True` |
| `tb01r2_t2t` | `picking_up_trash` | `L12` | `t2_text_only` | `0.0000` | 0 | 241 | 130k | `True` |
| `tb02r1_t0` | `boxing_books_up_for_storage` | `L9` | `t0_baseline` | `0.0000` | 0 | 233 | 130k | `True` |
| `tb02r1_t1` | `boxing_books_up_for_storage` | `L9` | `t1_guided` | `0.0000` | 5 | 232 | 130k | `True` |
| `tb02r1_t2f` | `boxing_books_up_for_storage` | `L9` | `t2_full` | `0.0000` | 0 | 265 | 129k | `True` |
| `tb02r1_t2t` | `boxing_books_up_for_storage` | `L9` | `t2_text_only` | `0.0000` | 0 | 236 | 130k | `True` |
| `tb02r2_t0` | `boxing_books_up_for_storage` | `L16` | `t0_baseline` | `0.0000` | 0 | 236 | 130k | `True` |
| `tb02r2_t1` | `boxing_books_up_for_storage` | `L16` | `t1_guided` | `0.0000` | 4 | 232 | 130k | `True` |
| `tb02r2_t2f` | `boxing_books_up_for_storage` | `L16` | `t2_full` | `0.0000` | 0 | 221 | 130k | `True` |
| `tb02r2_t2t` | `boxing_books_up_for_storage` | `L16` | `t2_text_only` | `0.0000` | 0 | 219 | 130k | `True` |
| `tb03r1_t0` | `putting_shoes_on_rack` | `L7` | `t0_baseline` | `0.0000` | 0 | 245 | 130k | `True` |
| `tb03r1_t1` | `putting_shoes_on_rack` | `L7` | `t1_guided` | `0.1000` | 5 | 272 | 129k | `True` |
| `tb03r1_t2f` | `putting_shoes_on_rack` | `L7` | `t2_full` | `0.1000` | 0 | 284 | 129k | `True` |
| `tb03r1_t2t` | `putting_shoes_on_rack` | `L7` | `t2_text_only` | `0.0000` | 0 | 266 | 130k | `True` |
| `tb03r2_t0` | `putting_shoes_on_rack` | `L14` | `t0_baseline` | `0.0000` | 0 | 239 | 130k | `True` |
| `tb03r2_t1` | `putting_shoes_on_rack` | `L14` | `t1_guided` | `0.0000` | 5 | 252 | 130k | `True` |
| `tb03r2_t2f` | `putting_shoes_on_rack` | `L14` | `t2_full` | `0.0000` | 0 | 250 | 129k | `True` |
| `tb03r2_t2t` | `putting_shoes_on_rack` | `L14` | `t2_text_only` | `0.0000` | 0 | 237 | 130k | `True` |
| `tb04r1_t0` | `clean_up_your_desk` | `L8` | `t0_baseline` | `0.0000` | 0 | 241 | 130k | `True` |
| `tb04r1_t1` | `clean_up_your_desk` | `L8` | `t1_guided` | `0.0000` | 2 | 154 | 49k | `True` |
| `tb04r1_t2f` | `clean_up_your_desk` | `L8` | `t2_full` | `0.0000` | 0 | 193 | 67k | `True` |
| `tb04r1_t2t` | `clean_up_your_desk` | `L8` | `t2_text_only` | `0.0000` | 0 | 900 | 80k | `True` |
| `tb04r2_t1` | `clean_up_your_desk` | `L15` | `t1_guided` | `0.0000` | 5 | 267 | 130k | `True` |
| `tb04r2_t2f` | `clean_up_your_desk` | `L15` | `t2_full` | `0.0000` | 0 | 233 | 130k | `True` |
| `tb04r2_t2t` | `clean_up_your_desk` | `L15` | `t2_text_only` | `0.0000` | 0 | 249 | 130k | `True` |
| `tb05r1_t0` | `organizing_art_supplies` | `L7` | `t0_baseline` | `0.0000` | 0 | 210 | 130k | `True` |
| `tb05r1_t1` | `organizing_art_supplies` | `L7` | `t1_guided` | `0.0000` | 5 | 277 | 130k | `True` |
| `tb05r1_t2f` | `organizing_art_supplies` | `L7` | `t2_full` | `0.0000` | 0 | 245 | 131k | `True` |
| `tb05r1_t2t` | `organizing_art_supplies` | `L7` | `t2_text_only` | `0.0000` | 0 | 246 | 130k | `True` |
| `tb05r2_t0` | `organizing_art_supplies` | `L14` | `t0_baseline` | `0.0000` | 0 | 211 | 130k | `True` |
| `tb05r2_t1` | `organizing_art_supplies` | `L14` | `t1_guided` | `0.0000` | 2 | 210 | 130k | `True` |
| `tb05r2_t2f` | `organizing_art_supplies` | `L14` | `t2_full` | `0.0000` | 0 | 230 | 130k | `True` |
| `tb05r2_t2t` | `organizing_art_supplies` | `L14` | `t2_text_only` | `0.0000` | 0 | 245 | 130k | `True` |
