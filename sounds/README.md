# 効果音

すべて CC0 1.0(著作権表示なしで自由に使える)の素材から作っている。鳴らし方は `src/game/samples.js`。

| ファイル | 元の素材 |
|---|---|
| `g_*`(射撃)、`r_*`(装填) | [Free Firearm Sound Library](https://www.kickstarter.com/projects/bjjaszcz/the-firearm-sound-library/description)(実銃の録音。CC0。GitHub の `buddingmonkey/FreeFirearmsSFXLibrary`) |
| `s_*`(近接)、`h_*`(被弾)の金属音 | Still North Media の Medieval Weapons Sound Effects Library(本物の武器どうしの打ち合い。CC0。GitHub の `PanderMusubi/sound-effects-library-weapons`) |
| `b_*`(爆発)、`m_*`(足音・着地)、`w_*`(水)、ビーム系 | [150 Combat Sound Effects](https://opengameart.org/content/150-combat-sound-effects)(CC0。CoMiGo、lentikula、Kenney ほか) |
| それ以外(大文字まじりの名前) | [Kenney](https://kenney.nl) の Sci-fi Sounds、Impact Sounds、RPG Audio(CC0) |

録音を低くして重ね、腹に響く低音・遊底の音・反響を足して、大きなロボットの音にしている。作り直す時は、素材集を置いた場所を `SFX_SRC` に入れて `python3 tools/sfx/make.py`。
