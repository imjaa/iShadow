# who-wants-to-be-king

Ragnar returns to Kattegat (*Vikings*). Put the scene files here:

- `video.mp4`: H.264/AAC MP4 (git-ignored). It must be the same clip the transcript was made from,
  starting at its 00:00, because `subtitles.vtt` uses that timeline. Your source: https://youtu.be/pGm72WAsFfE
- `subtitles.vtt`: built from your transcript. Lines with estimated timings are listed at the top of the file.
- `poster.svg`: placeholder thumbnail. Swap it for a frame grab if you like, and update `data/scenes.json`.

Right now `data/scenes.json` points `video` at the YouTube URL, so the scene streams from YouTube. To record full duets (scene picture + sound in the export), add `video.mp4` here and set `"video": "video.mp4"`.
