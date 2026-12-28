#!/bin/bash
# Renders both films, then compresses them for the web. Output: ../public/videos/*.mp4 and posters in ../assets/img/.
set -e
cd "$(dirname "$0")/.."
mkdir -p out ../public/videos ../assets/img
film() { # composition, file name, poster time in seconds
  npx remotion render src/index.ts "$1" "out/$2.mp4" --codec=h264 --crf=10 --image-format=jpeg --jpeg-quality=95 --audio-codec=aac --concurrency=3 --log=error
  ffmpeg -v error -y -i "out/$2.mp4" -c:v libx264 -crf 26 -preset slow -x264-params aq-mode=3 -pix_fmt yuv420p -r 30 -c:a aac -b:a 128k -movflags +faststart "../public/videos/$2.mp4"
  ffmpeg -v error -y -ss "$3" -i "out/$2.mp4" -frames:v 1 -vf scale=1280:-1 -q:v 3 "../assets/img/$2-poster.jpg"
  ls -l "../public/videos/$2.mp4"
}
film Overview siliconproof-overview 11.5 & A=$!
film Walkthrough siliconproof-poc-walkthrough 11.8 & B=$!
wait $A; wait $B
