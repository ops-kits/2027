# ឆ្លងឆ្នាំម្នាក់ឯង 2027

A small scroll film for New Year's Eve in Phnom Penh: wipe the foggy window, scroll through a lonely night, and see 2027 arrive. Nuxt 4 and Three.js.

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm generate   # static site in .output/public, for any static host
pnpm test       # builds the site and plays the whole film in Chrome
```

| Change this         | Here                                          |
| ------------------- | --------------------------------------------- |
| Words on the screen | `app/app.vue`, `app/components/ChatPhone.vue` |
| Chat messages       | `app/film/film.js` (`ASK` and `chat()`)       |
| Look of the page    | `app/assets/film.css`                         |
| City and flags      | `app/film/skyline.js`                         |
| Sound effects       | `app/film/fx.js`                              |
| Song volume         | `VOL` in `app/film/film.js`                   |
| Song                | `python tools/song.py --help`                 |

A song you may not publish goes to `private/`. Git ignores it and only `pnpm dev` plays it.

## Sharing

The preview picture is `public/og.jpg` and the words are in `app/app.vue`.
If the address changes, set `NUXT_PUBLIC_SITE_URL`.

## Credits

- Song: "Countdownទឹកភ្នែក" The Weakend, played by YouTube from [the band's own video](https://youtu.be/dHznNd6FpM8). Set in `song.json`.
- When YouTube cannot play: "Reign" Kevin MacLeod (incompetech.com), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Volume changed, looped.
- Fonts: Moul, Freehand, Kantumruy Pro, Noto Sans Khmer (SIL Open Font License).
