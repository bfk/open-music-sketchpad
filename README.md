# Video

Clips for pieces in [Open music sketchpad](https://github.com/bfk/open-music-sketchpad), one folder for each piece. The app plays them from here, above the score. You choose which clip starts where in the app: see [Video in the manual](https://github.com/bfk/open-music-sketchpad/blob/main/docs/manual.md#video).

To add clips, upload MP4 files to the piece's folder. GitHub's website takes files of up to 25 MB, and Git takes up to 100 MB. Aim for under 30 MB, because people download these as they watch.

This branch shares no history with `main`, and is never merged into it. Uploading on the website adds a commit each time, which is fine for new clips. Git keeps every old version, so after replacing a lot of clips, fold it all back into one commit:

```
git reset --soft $(git rev-list --max-parents=0 HEAD)
git commit --amend --no-edit
git push --force-with-lease origin video
```

## feel-my-goosebumps

Fourteen clips, 1280 by 720, 30 frames a second, no sound. First draft, December 2026. Each runs for about as long as its passage in the score, then loops. The loop times are in the piece, on its cues.

`source/field.c` draws every frame. It needs a C compiler and ffmpeg:

```
gcc -O3 -march=native -ffast-math -o field field.c -lm
./field night all | ffmpeg -f rawvideo -pix_fmt rgb24 -s 1920x1080 -r 30 -i - -vf scale=1280:720:flags=area,format=yuv420p -c:v libx264 -crf 23 -maxrate 2400k -bufsize 4800k -g 30 -movflags +faststart night.mp4
```

`./field night 12 40` draws only the frames at 12 and 40 seconds, for a quick look.
