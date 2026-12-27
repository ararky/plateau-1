#!/bin/bash
# frames/ と bgm.wav を1080pの動画にまとめる
cd "$(dirname "$0")" && mkdir -p video
ffmpeg -y -framerate 24 -i frames/f%05d.jpg -i bgm.wav -af loudnorm=I=-15:TP=-1.5:LRA=11 -ar 48000 -c:v libx264 -preset slow -crf 20 -maxrate 16M -bufsize 32M -pix_fmt yuv420p -vf "scale=out_color_matrix=bt709:out_range=tv" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -shortest -movflags +faststart video/midori_kiyosumi_1080p.mp4
