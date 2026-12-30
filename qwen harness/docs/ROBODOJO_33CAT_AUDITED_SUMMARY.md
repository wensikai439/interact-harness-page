# RoboDojo PRO 6000 (2×96GB Blackwell) — T0 vs Cycle 9.4/9.5 (<=5 int, External `gpt-6.3-astra high`)

- **Totals**: Shared T0=1/33 | **C9.4/9.5 T1=5/33, T2(0-int)=5/5, TextOnly(0-int)=1/5**

| Task | Shared T0 | C9.4/9.5 T1 (<=5 int) | C9.4/9.5 T2 (0-int) | TextOnly T2 (0-int) |
|---|---|---|---|---|
| `stack_bowls` | 0 (budget, 171st, 127.6k) | 1 (success, 317st, 33.2k, m=33/p=15, i=5/1, sr=1, v=6/0) | 1 (success, 213st, 8.0k, m=30/p=4, i=0/0, sr=1, v=2/4) | 0 (budget, 418st, 126.7k) |
| `stack_blocks` | 0 (step_limit, 152st, 123.7k) | 1 (success, 366st, 71.9k, m=34/p=34, i=5/1, sr=1, v=7/0) | 1 (success, 125st, 9.4k, m=21/p=5, i=0/0, sr=0, v=2/4) | 0 (budget, 352st, 128.0k) |
| `classify_objects` | 0 (step_limit, 78st, 44.3k) | 0 (budget, 624st, 128.0k, m=29/p=62, i=5/1, sr=5, v=4/0) | - | - |
| `build_tower` | 0 (budget, 285st, 127.6k) | 0 (budget, 705st, 127.2k, m=50/p=62, i=5/1, sr=5, v=7/0) | - | - |
| `arrange_largest_number` | 0 (step_limit, 117st, 119.5k) | 0 (budget, 593st, 128.0k, m=50/p=62, i=5/1, sr=5, v=7/0) | - | - |
| `store_tools_in_toolbox` | 0 (budget, 224st, 127.6k) | 0 (budget, 754st, 128.0k, m=44/p=62, i=5/1, sr=5, v=5/0) | - | - |
| `put_bottles_into_dustbin` | 0 (step_limit, 186st, 127.8k) | 0 (budget, 624st, 126.9k, m=24/p=62, i=5/2, sr=5, v=0/0) | - | - |
| `organize_table` | 0 (step_limit, 167st, 123.2k) | 0 (budget, 612st, 127.6k, m=25/p=62, i=5/1, sr=5, v=4/0) | - | - |
| `press_by_number` | 0 (budget, 200st, 127.6k) | 0 (task_failure, 294st, 81.8k, m=32/p=36, i=5/2, sr=1, v=0/0) | - | - |
| `cover_blocks` | 0 (step_limit, 50st, 49.8k) | 0 (budget, 515st, 128.0k, m=29/p=62, i=5/0, sr=5, v=6/0) | - | - |
| `pack_objects_into_box` | 0 (step_limit, 217st, 126.2k) | 0 (budget, 708st, 127.6k, m=40/p=61, i=5/1, sr=5, v=4/0) | - | - |
| `hang_mugs` | 0 (step_limit, 182st, 125.9k) | 0 (budget, 653st, 126.8k, m=41/p=59, i=5/1, sr=5, v=3/0) | - | - |
| `general_pickup` | 1 (success, 83st, 47.0k) | 1 (success, 48st, 18.4k, m=0/p=6, i=0/0, sr=0, v=1/0) | 1 (success, 57st, 9.5k, m=2/p=4, i=0/0, sr=1, v=1/1) | 1 (success, 48st, 23.1k) |
| `fill_pen_holder` | 0 (step_limit, 193st, 127.1k) | 0 (budget, 565st, 127.5k, m=4/p=62, i=5/1, sr=5, v=0/0) | - | - |
| `pour_balls_into_vase` | 0 (budget, 177st, 127.6k) | 0 (budget, 591st, 127.6k, m=12/p=61, i=5/2, sr=5, v=2/0) | - | - |
| `pour_liquid_into_cup` | 0 (step_limit, 209st, 127.2k) | 0 (time_limit, 400st, 82.4k, m=8/p=40, i=5/1, sr=5, v=0/0) | - | - |
| `align_blocks` | 0 (budget, 156st, 127.3k) | 0 (time_limit, 200st, 52.8k, m=1/p=26, i=2/0, sr=0, v=0/0) | - | - |
| `push_T` | 0 (step_limit, 97st, 124.1k) | 0 (budget, 458st, 128.0k, m=0/p=61, i=5/0, sr=2, v=0/0) | - | - |
| `sweep_blocks` | 0 (budget, 234st, 127.6k) | 0 (budget, 498st, 127.4k, m=7/p=60, i=5/2, sr=5, v=2/0) | - | - |
| `sort_nesting_dolls_by_size` | 0 (step_limit, 144st, 123.5k) | 0 (budget, 516st, 127.4k, m=30/p=62, i=5/1, sr=5, v=3/0) | - | - |
| `play_stacking_toy` | 0 (budget, 228st, 127.6k) | 0 (budget, 793st, 127.6k, m=60/p=62, i=5/2, sr=5, v=10/0) | - | - |
| `pick_from_conveyor_by_image` | 0 (step_limit, 149st, 124.1k) | 0 (budget, 643st, 126.8k, m=13/p=64, i=5/1, sr=5, v=0/0) | - | - |
| `match_and_pick_from_conveyor` | 0 (step_limit, 130st, 120.0k) | 0 (budget, 471st, 128.0k, m=10/p=63, i=5/1, sr=5, v=1/0) | - | - |
| `plug_in_charger` | 0 (budget, 246st, 127.6k) | 0 (time_limit, 400st, 52.1k, m=45/p=25, i=5/1, sr=2, v=8/0) | - | - |
| `insert_key` | 0 (step_limit, 95st, 124.3k) | 0 (time_limit, 300st, 42.4k, m=12/p=19, i=4/2, sr=3, v=2/0) | - | - |
| `play_Xylophone` | 0 (budget, 278st, 127.6k) | 0 (time_limit, 500st, 121.6k, m=13/p=54, i=5/2, sr=5, v=1/0) | - | - |
| `fasten_screws` | 0 (step_limit, 110st, 122.5k) | 0 (budget, 572st, 127.6k, m=26/p=61, i=5/1, sr=5, v=3/0) | - | - |
| `classify_objects_by_language` | 0 (budget, 207st, 127.6k) | 0 (budget, 588st, 127.6k, m=17/p=62, i=5/1, sr=5, v=2/0) | - | - |
| `insert_tubes` | 0 (step_limit, 163st, 127.2k) | 0 (time_limit, 500st, 101.3k, m=19/p=47, i=5/2, sr=5, v=2/0) | - | - |
| `pour_by_language` | 0 (budget, 182st, 127.6k) | 0 (budget, 538st, 126.8k, m=9/p=63, i=5/2, sr=5, v=0/0) | - | - |
| `solve_equation` | 0 (step_limit, 117st, 121.5k) | 1 (success, 260st, 31.6k, m=27/p=14, i=4/2, sr=2, v=3/0) | 1 (success, 250st, 29.5k, m=24/p=15, i=0/0, sr=2, v=2/3) | 0 (time_limit, 300st, 82.1k) |
| `stack_blocks_by_language` | 0 (step_limit, 205st, 124.4k) | 1 (success, 287st, 27.5k, m=38/p=13, i=4/1, sr=1, v=5/0) | 1 (success, 254st, 7.7k, m=37/p=4, i=0/0, sr=0, v=3/4) | 0 (budget, 373st, 127.6k) |
| `swap_T` | 0 (budget, 185st, 127.6k) | 0 (time_limit, 400st, 80.0k, m=19/p=37, i=5/2, sr=3, v=2/0) | - | - |
