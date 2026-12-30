# BEHAVIOR-1K Audited 4-Arm Summary (5 Categories · 30 Official 15,000-Step Trials)

- **Base Model**: `DCTR/FlashRobo-27B-NVFP4` (`xhigh`, `131k` budget, zero fine-tuning, zero GT leakage)
- **Robot**: Galaxea R1 Pro (wheeled bimanual mobile manipulator, OmniGibson `public_test` 15,000-step official horizon)
- **External Operator (`T1 Guided`)**: Isolated read-only `gpt-6.3-astra (effort=high)` via `stdio MCP` (shell/web disabled)
- **Audit Status**: **30/30** trials (`24` paired 4-arm trials across 6 task-layout sets + `6` Repeat-2 trials) verified `100% audit valid=True` via `flashrobo.report` & `audit.json` (`feat/b1k-c8-universal`).

## 1. Aggregate 4-Arm Comparison (6 Paired Task-Layout Sets across 5 Categories)

| Arm | Protocol | Mean Native BDDL Q | Positive Sets | Key Finding |
| --- | --- | ---: | ---: | --- |
| **`T0 · Baseline`** | 0 interactions, no Harness | `0.000` | `0/6` | Native R1 Pro baseline fails all 6 long-horizon sets |
| **`T1 · Guided`** | External read-only `gpt-6.3-astra high` MCP (`≤5` int) | **`0.128`** | **`3/6` (50%)** | Lifts `picking_up_trash L5/L12` to **`0.333`** & `putting_shoes_on_rack L7` to **`0.100`** |
| **`T2-Full · Executable Memory`** | Strictly `0` int, frozen T1 SQLite DB | **`Shoes L7: 0.100`** | `1/6` | **100% 0-int positive transfer on `putting_shoes_on_rack L7`** (`0.100` vs Text-Only `0.000`) |
| **`T2 · Text-Only`** | Strictly `0` int, same frozen DB, text RAG | `Trash L5: 0.333` | `1/6` | Drops to `0.000` on `putting_shoes_on_rack L7` and `picking_up_trash L12` |

## 2. Per-Task 4-Arm Audited Matrix (Official 15,000-Step Split)

| Category & Layout | `T0 Baseline` (0 int) | `T1 Guided` (Astra High MCP) | `T2-Full` (0 int, Executable) | `T2 Text-Only` (0 int, Text RAG) | Audit & Notes |
| --- | ---: | ---: | ---: | ---: | --- |
| `putting_shoes_on_rack L7` | `0.000` | **`0.100`** | **`0.100`** | `0.000` | Strict 0-int transfer (`T2-Full 0.100 > Text 0.000`), `valid=True` |
| `picking_up_trash L5` | `0.000` | **`0.333`** | `0.000` | `0.333` | External read-only MCP lifts Q `0.000 → 0.333`, `valid=True` |
| `picking_up_trash L12` | `0.000` | **`0.333`** | `0.000` | `0.000` | Cross-layout generalization `0.000 → 0.333`, `valid=True` |
| `boxing_books_up_for_storage L9` | `0.000` | `0.000` | `0.000` | `0.000` | Multi-room closed-door boundary (+ L16 Repeat-2 audited), `valid=True` |
| `clean_up_your_desk L8` | `0.000` | `0.000` | `0.000` | `0.000` | Fine clutter grasp precision boundary, included honestly, `valid=True` |
| `organizing_art_supplies L7` | `0.000` | `0.000` | `0.000` | `0.000` | Thin tool grasp boundary, included honestly, `valid=True` |
| **6-Set Mean (24 Paired + 6 Repeat-2 = 30 Audited)** | **`0.000`** | **`0.128`** | **`0.017`** (Shoes L7 `0.100`) | `0.056` | 30/30 `audit valid=True` + official evaluator MP4s |

## 3. Historical Reference (2026-12-25 3-Task Harness v3 Batch, 262k Budget)

- `picking_up_trash L5`: `T0 0.000 (262.0k)` → `T2 Text-Only 0.333 (187.3k)` → **`T2-Full 0.333 (84.9k, 3.1× fewer tokens)`**
- `putting_shoes_on_rack L7`: `T0 0.100` → `T2 Text-Only 0.100` → **`T2-Full 0.300 (3×)`**
- `boxing_books_up_for_storage L9`: `0.000` across all arms → 3-task mean `T0 0.033 → Text 0.144 → T2-Full 0.211 (+6.3× vs T0, +46% vs Text)`.
