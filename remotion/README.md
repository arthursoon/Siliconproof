# SiliconProof films

Two 1080p films made with Remotion, edge-tts and ffmpeg. The website never loads this folder; it only uses the finished files in `public/videos/`.

```sh
cd remotion
npm install
npm run voice    # narration.json -> voice, music bed, captions and scene timing (needs edge-tts, numpy, ffmpeg)
npm run chip     # records the site's 3D wafer as frames
npm run render   # writes ../public/videos/*.mp4 and the posters in ../assets/img/
```

- Edit the script in `src/narration.json`. Each `cues` phrase must be spoken in its scene; animations start on those words.
- `Walkthrough.tsx` reads hashes, blocks and addresses from `../src/data/poc-results.json`, so they always match the site.
- The music bed is synthesized in `scripts/voiceover.py`. No third-party music or stock art is used.
