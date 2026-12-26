# Streaming Hub — desktop page

Brain loads one file, `plugin.js`, which may import only `@hermes/plugin-sdk` and `react`.
It is **built** from `src/` plus the vendored hls.js (`vendor/`, Apache-2.0, see its LICENSE):

    ./build.sh /path/to/esbuild      # the Brain repo's node_modules/.bin/esbuild works

Edit `src/`, rebuild, commit both. Do not edit `plugin.js` by hand.

- `src/plugin.js` — page shell, Home / Movies / Shows, detail, movie player, Platforms drawer
- `src/upscale.js` — the Enhance button: AMD FSR 1.0 (MIT) in WebGL 2 over the `<video>`
- `src/stream.js` — HLS for Jellyfin conversions, file subtitles drawn over the enhanced picture
- `src/tv.js` — TV Channels: countries, channel grid, HLS player
- Size budget: Brain's loader reads at most 524,288 bytes on older shells. The build is ~502 KB, so
  there is little headroom: do not add a second vendored library without checking.
