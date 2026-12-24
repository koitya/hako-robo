# 箱ロボ市街戦

友達と1対1で戦う、ブラウザのロボットTPS。PCのキーボードとマウス専用。

- 遊ぶ: https://koitya.github.io/hako-robo/
- 部屋を作った人の合言葉(4文字)を友達が入れるとつながる
- 更新した後は、2人とも Ctrl+F5

## 一緒に作る

自分のAI(Claude Code、Codex など)でこのフォルダを開いて、「AGENTS.md を読んで、○○を直して」と頼めば続きから作れます。

### 最初の1回だけ

1. GitHub のアカウントを作って、このリポジトリに招待してもらう
2. [Git](https://git-scm.com/) と [Node.js](https://nodejs.org/) を入れる
3. `git clone https://github.com/koitya/hako-robo.git`
4. フォルダの中で `npm install`
5. `npx playwright install chromium`(動作確認用のブラウザ)

### 毎回の流れ

1. `git switch main` → `git pull`(相手の変更をもらう)
2. `git switch -c 名前/やること`(自分用の枝を作る。例: `taro/new-gun`)
3. 直す
4. `npm start` で http://localhost:8080 を開いて遊ぶ
5. `npm test`(全部OKになるまで直す)
6. コミットして push、GitHub で Pull Request を作る
7. 問題なければ Merge。1〜2分で公開版に反映される

**`main` に入った物がそのまま公開されます。** 直接 `main` に push せず、枝から入れてください。

### ぶつからないコツ

- 始める前に「今日は武器をさわる」「マップをさわる」と一言伝える。別々のファイルならまずぶつからない
- 1回の変更は小さく。こまめに Merge する
- 予定と担当は [TODO.md](TODO.md) に書く

使用ライブラリ: three.js、PeerJS(どちらもMITライセンス)
