# plateau-1

墨田区緑一丁目から清澄白河まで、ユリカモメが清澄通りの上を飛ぶ72秒のアニメーション。
国土交通省の3D都市モデル PLATEAU を、シルクスクリーン風の画で描いている。

- 動画（720p）: [video/midori_kiyosumi_720p.mp4](video/midori_kiyosumi_720p.mp4)
- BGM: [video/bgm.m4a](video/bgm.m4a)（`bgm.py` で合成した自作曲、80BPM）

1080p版は約147MBでGitHubの上限を超えるため、入れていない。下の手順で書き出せる。

## 作り直す

必要なもの: Python 3、Node.js、Playwright（Chromium）、ffmpeg

```bash
pip install numpy pillow DracoPy
mkdir -p data out frames shots

# 1. データを取る
curl -o data/ds.json https://api.plateauview.mlit.go.jp/datacatalog/plateau-datasets
python3 dl.py data            # PLATEAU（建物・橋・水面）
python3 gsi.py data           # 航空写真・標高
python3 prep.py data out      # 描画用に変換
python3 ground.py data out .  # 地面と水面

# 2. 曲と画面を作る
python3 bgm.py
(cd app && npm ci && npm run build)
(cd app && node sheet.js 2.5,24,41,71)   # 試し描き → shots/

# 3. 書き出す（4コアのCPUで約45分。途中で止まっても続きから再開する）
./loop.sh 0 2 8200 & ./loop.sh 1 2 8201 & wait
./encode.sh
```

1プロセスで約5GBのメモリを使う。16GBのマシンで3並列にすると落ちた。

## 直す場所

| 変えたいもの | 場所 |
|---|---|
| カメラの動き | `app/main.js` の `K` |
| 配色と切り替わる時刻 | `app/main.js` の `PALS` |
| 地名の看板 | `app/main.js` の `Lb` |
| カモメ | `app/main.js` の `gull` |
| 曲 | `bgm.py` |

## 実際と違うところ

- 建物の色、壁の横縞、太陽、雲、電車は演出。
- 竪川の上の首都高7号線と樹木は、立体のデータを使っていないため平らに写る。

## 出典

- 3D都市モデル: 国土交通省 [PLATEAU](https://www.mlit.go.jp/plateau/)（2025年度）を加工
- 航空写真・標高: 国土地理院 [地理院タイル](https://maps.gsi.go.jp/development/ichiran.html) を加工

動画を使うときは、この出典表記を残すこと。
