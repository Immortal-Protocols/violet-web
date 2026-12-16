set -eo pipefail
clang -O3 -fwrapv -ffast-math film.c -o capture
./capture | ffmpeg -v error -y -f rawvideo -pixel_format bgra -video_size 960x540 -framerate 60 -i pipe:0 -an -c:v libx264 -pix_fmt yuv420p -preset veryfast -crf 16 -threads 4 draft.mp4
ffmpeg -v error -y -i draft.mp4 -f s16le -ar 48000 -ac 2 -i flight.pcm -c:v copy -c:a aac -b:a 160k -movflags +faststart Flight.mp4
ffmpeg -v error -y -i Flight.mp4 -vf "fps=1/4,scale=302:-2,tile=4x4" -frames:v 1 -q:v 2 board.jpg
