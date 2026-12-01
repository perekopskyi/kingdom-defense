# Balance

All numbers live in `apps/web/src/game/config`; this page summarises them. Ranges and speeds are in cells.

## Towers

| Tower  | Cost | Damage          | Range | Attacks/s | Special                                  |
| ------ | ---- | --------------- | ----- | --------- | ---------------------------------------- |
| Archer | 50   | 12 physical     | 3     | 1.6       | Hits flying                              |
| Cannon | 90   | 40 physical     | 2.75  | 0.5       | Splash radius 1, ground only, slow shell |
| Mage   | 110  | 18 magic        | 4     | 0.8       | 2 targets per attack, hits flying        |
| Poison | 70   | 4 + 10/s for 4s | 3     | 1         | Damage over time, ground only            |

Each tower has three levels; upgrades raise damage, range and rate, and Mage gains targets (up to 4). Selling refunds 70% of everything spent on the tower.

## Enemies

| Enemy   | Health | Speed | Armor | Reward | Base damage | Notes                        |
| ------- | ------ | ----- | ----- | ------ | ----------- | ---------------------------- |
| Footman | 60     | 1.5   | 0     | 5      | 1           | Basic                        |
| Runner  | 35     | 2.6   | 0     | 5      | 1           | Fast                         |
| Brute   | 260    | 0.8   | 40    | 14     | 2           | Tank                         |
| Wyvern  | 80     | 1.8   | 0     | 9      | 1           | Flying: only Archer and Mage |
| Warlord | 2200   | 0.55  | 50    | 150    | 10          | Boss, wave 10                |

## Waves

Ten waves; enemy health is multiplied by 1.0 in wave 1 up to 1.9 in waves 9–10. Flying enemies first appear in wave 5, the boss in wave 10. Clearing a wave pays a bonus of 25–70 gold. The player starts with 220 gold and 20 base health.

## Balance check

`fullGame.integration.test.ts` plays all ten waves with a scripted build order. With the current numbers, no defense falls in wave 2, 9 actions fall in wave 9, 13–22 actions win with about half the base left (mostly lost to the boss), and the full 27-action order wins without losses. Rerun it after changing any config.
