#!/bin/sh
set -eu
clang -O3 -ffast-math -fwrapv replay.c -o replay
./replay poster
ffmpeg -y -loglevel error -i ../pic9999.ppm -frames:v 1 ../cover.png
./replay film 1560 0 2>../first.log | ffmpeg -y -loglevel error -f rawvideo -pixel_format bgra -video_size 648x1376 -framerate 40 -i - -vf 'fade=t=out:st=29.95:d=0.55' -c:v libx264 -crf 16 -pix_fmt yuv420p -preset veryfast -threads 4 -an ../hunt1.mp4
grep Encoded ../first.log
./replay film 10253 1 2>../second.log | ffmpeg -y -loglevel error -f rawvideo -pixel_format bgra -video_size 648x1376 -framerate 40 -i - -vf 'fade=t=in:st=0:d=0.45' -c:v libx264 -crf 16 -pix_fmt yuv420p -preset veryfast -threads 4 -an ../hunt2.mp4
grep Encoded ../second.log
printf "file 'hunt1.mp4'\nfile 'hunt2.mp4'\n" >../clips.txt
duration=$(wc -c <../run.s16 | awk '{ print $1 / 96000 - 0.8 }')
ffmpeg -y -loglevel error -f concat -i ../clips.txt -f s16le -ar 48000 -ac 1 -i ../run.s16 -c:v copy -c:a aac -b:a 144k -af "afade=t=in:st=1.8:d=0.15,afade=t=out:st=$duration:d=0.8" -movflags +faststart ../Arrakis.mp4
