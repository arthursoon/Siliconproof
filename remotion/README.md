# SiliconProof films

Two 1080p films made with Remotion, edge-tts and ffmpeg. The website never loads this folder; it only uses the finished files in `public/videos/`.

```sh
cd remotion
npm install
npm run voice    # narration.json -> voice, music bed, captions and scene timing (needs edge-tts, numpy, ffmpeg)
npm run chip     # records the site's 3D wafer as frames, and the hero still assets/img/wafer.webp
npm run render   # writes ../public/videos/*.mp4 and the posters in ../assets/img/
```

- Edit the script in `src/narration.json`. Each `cues` phrase must be spoken in its scene; animations start on those words.
- `Walkthrough.tsx` reads hashes, blocks and addresses from `../src/data/poc-results.json`, so they always match the site.
- Text is never smaller than 28 px (`MIN` in `src/kit.tsx`), and each scene overlaps the last by `OVERLAP` frames so the picture never empties.
- The music bed is synthesized in `scripts/voiceover.py`. No third-party music or stock art is used.
