#!/bin/bash
# Renders both films, then compresses them for the web. Output: ../public/videos/*.mp4 and posters in ../assets/img/.
set -e
cd "$(dirname "$0")/.."
mkdir -p out ../public/videos ../assets/img
film() { # composition, file name, quality (higher is smaller; keep each film under 10 MB)
  npx remotion render src/index.ts "$1" "out/$2.mp4" --codec=h264 --crf=10 --image-format=jpeg --jpeg-quality=95 --audio-codec=aac --concurrency=4 --log=error
  ffmpeg -v error -y -i "out/$2.mp4" -c:v libx264 -crf "$3" -preset slow -x264-params aq-mode=3 -pix_fmt yuv420p -r 30 -c:a aac -b:a 128k -movflags +faststart "../public/videos/$2.mp4"
  ls -l "../public/videos/$2.mp4"
}
npx remotion still src/index.ts Poster out/poster.png --log=error
ffmpeg -v error -y -i out/poster.png -vf scale=1280:-1 -q:v 3 ../assets/img/siliconproof-overview-poster.jpg
film Overview siliconproof-overview 29 & A=$!
film Walkthrough siliconproof-poc-walkthrough 27 & B=$!
wait $A; wait $B
ffmpeg -v error -y -ss 11.8 -i out/siliconproof-poc-walkthrough.mp4 -frames:v 1 -vf scale=1280:-1 -q:v 3 ../assets/img/siliconproof-poc-walkthrough-poster.jpg
