# 下町ぶらり

墨田区緑一丁目から清澄白河まで、ぶらりん鳥が清澄通りの上を飛ぶ72秒のアニメーション。
国土交通省の3D都市モデル PLATEAU を、版画風に描いている。

**見る: https://ararky.github.io/plateau-1/**

**自分で飛ぶ: https://ararky.github.io/plateau-1/fly/**

| 秒 | 場所 | 描き方 |
|---|---|---|
| 0〜27 | 緑一丁目〜竪川 | 線だけの紙に色が刷られていく |
| 27〜39 | 森下 | 2拍ごとにビルが伸びて色づく。途中で清澄通りの低空へ降りる |
| 39〜48 | 小名木川 | 屋根が江戸の柄、川が青海波になる |
| 48〜72 | 清澄白河 | 2本の川を境に、3つの描き方が並ぶ |

- 最初の版の動画（720p）: [video/midori_kiyosumi_720p.mp4](video/midori_kiyosumi_720p.mp4)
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

## 自分で飛べるページを作り直す

既定はPLATEAUの元の色（元データに壁の写真がない建物は、屋根を航空写真、壁をその場所の航空写真から取った薄い色にし、階の境目の線だけ足している。この壁の色と線は推定で、実物とは違う）。`?print` をつけると版画の色で始まる。

上の1の後に:

```sh
python3 -I photo_prep.py data out docs/fly/d # 写真の色のモード用（壁の写真726区画と航空写真、約100MB）
python3 -I web_prep.py data out docs/fly/d   # 約20万棟を約10MBに詰める
cd app && npm run fly                        # app/fly.js と app/chunk.js から docs/fly/ へ
```

行き先は `app/fly.js` の `SP`、配色は `PAL`。建物は箱型（LOD1）、橋とスカイツリーは詳しい形。東京タワーはPLATEAUの建物データに入っていないので、ない。

## 直す場所

| 変えたいもの | 場所 |
|---|---|
| カメラの動き | `app/main.js` の `K` |
| 配色と切り替わる時刻 | `app/main.js` の `PALS` |
| 地名の看板 | `app/main.js` の `Lb` |
| ぶらりん鳥 | `app/main.js` の `gull` |
| 曲 | `bgm.py` |

## 実際と違うところ

- 飛ぶページの夜の窓の明かり、雨、雪は演出
- 建物の色、柄、伸び縮み、太陽、電車は演出。
- 竪川の上の首都高7号線と樹木は、立体のデータを使っていないため平らに写る。

## 出典

- 3D都市モデル: 国土交通省 [PLATEAU](https://www.mlit.go.jp/plateau/)（2025年度）を加工
- 航空写真・標高: 国土地理院 [地理院タイル](https://maps.gsi.go.jp/development/ichiran.html) を加工

動画を使うときは、この出典表記を残すこと。

壁の写真は、遠くが `_s`（粗い）、近くが `_h`（長辺2048まで）。手を離している間は、まわり260mの中で通れる道筋を探して（`plan`）、地面から16mほどを進む。「ここを歩いて見る」は、その場所のGoogleストリートビューを開くだけで、画像は取り込まない。

## 駅、バス停、交差点、ランドマーク

`python3 -I places.py data docs/fly/d` で `places.json` を作る。街のデータがある6区（千代田、中央、港、台東、墨田、江東）のうち、範囲内のものだけ。

- 駅: 国土交通省 [国土数値情報（鉄道 2024年）](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2024.html)を加工（CC BY 4.0）
- バス停: 国土交通省 [国土数値情報（バス停留所 2022年度）](https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-P11-2022.html)を加工（CC BY 4.0）。上りと下りは1つにまとめた
- 交差点とランドマーク: 手元の表から

飛ぶページの「場所」→「自分の表」で、手元のCSV（`店名`か`名称`、`緯度`、`経度`。あれば `ジャンル`、`最寄駅`、`URL`）を読み込むと、その場所にも看板が出る。表は端末の中（localStorage）だけに置き、どこへも送らない。

看板は、遠いと丸い印だけ、近づくと名前が開く。寄った場所は紫に変わり、端末の中（localStorage）に残る（「設定」から消せる）。650mより近い場所へは、通りを飛んで向かう。

## 今日の一か所

開くと、まだ寄っていないランドマークが日替わりで1つ出る。「見に行く」で最寄り駅から飛んで向かう（`app/fly.js` の `dayPick`）。壁の写真がある街の28か所を先に出し、終わったら残りへ進む。行き先は駅から170〜650m。自分の表を読み込んであれば、その中から選ぶ。

空の色は、いまの太陽の高さ（計算）と、[Open-Meteo](https://open-meteo.com/) の雲と雨（永代橋あたりの1地点）で変わる。使う人の位置は送らない。天気が取れないときは時刻だけで決める。夜の窓の明かりは演出で、実際のものではない。設定の「昼の空」で元に戻る。

## 飛ぶページの音

iPhoneのWeb Audioは、そのままだと消音モードで鳴らない。`navigator.audioSession.type` を `playback` にして鳴らす。画面ミラーリングが切れるときは、設定の「テレビ用」で元の鳴らし方に戻せる（消音モードでは鳴らない）。

曲は設定で選べる。どれも自作曲。「いつもの」は `bgm.py`。「夜ふけ」は `bgm_piano.py` で作ったピアノ独奏で、音は [Salamander Grand Piano V3](https://archive.org/details/SalamanderGrandPianoV3)（Alexander Holm、[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/deed.ja)）を加工。「ぶらり」（「いつもの」の旋律をギターで弾く8ビート）「川風」（同じ旋律のラウンジ風）「夕暮れ」（電子音の粒とやまびこ）は `bgm_band.py` で、楽器の音は [MuseScore_General](https://musescore.org/en/handbook/3/soundfonts-and-sfz-files)（S. Christian Collins ほか、元は Frank Wen の FluidR3、MITライセンス）。

## 場所ごとの動画

`docs/tv` の動画は `film.js` で書き出し、`bgm.wav` をつけたもの。動画のページなら、iPhoneのAirPlayのアイコンでテレビに出せる。
