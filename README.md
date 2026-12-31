# ឆ្លងឆ្នាំម្នាក់ឯង 2027

A small scroll film for New Year's Eve in Phnom Penh: wipe the foggy window, scroll through a lonely night, and see 2027 arrive. Nuxt 4 and Three.js.

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm generate   # static site in .output/public, for any static host
pnpm test       # builds the site and plays the whole film in Chrome
```

| Change this         | Here                                                  |
| ------------------- | ----------------------------------------------------- |
| Words on the screen | `app/pages/index.vue`, `app/components/ChatPhone.vue` |
| Chat messages       | `app/film/film.js` (`ASK` and `chat()`)               |
| Look of the page    | `app/assets/film.css`                                 |
| City and flags      | `app/film/skyline.js`                                 |
| Sound effects       | `app/film/fx.js`                                      |
| Song volume         | `VOL` in `app/film/film.js`                           |
| Song                | `python tools/song.py --help`                         |

A song you may not publish goes to `private/`. Git ignores it and only `pnpm dev` plays it.

## The happy page

`/happy` is a firecracker packet for one friend: write a name, light it, and send the link. The code is in `app/happy/`.

- Friends only see their own name. The name is hidden in the link (`app/happy/link.js`), and a changed link does not work.
- Only you can write names: on `localhost`, or on a phone after opening `/happy?me=<my-key.txt>` once.
- For a new key, change `my-key.txt` and put its SHA-256 in `happyKey` in `nuxt.config.ts`.

## Sharing

The preview picture is `public/og.jpg` and the words are in `app/pages/index.vue`. For `/happy` they are `public/og-happy.jpg` and `app/pages/happy.vue`.
If the address changes, set `NUXT_PUBLIC_SITE_URL`.

## Credits

- Music: "Reign" Kevin MacLeod (incompetech.com), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Volume changed, looped.
- Fonts: Koulen, Moul, Freehand, Kantumruy Pro, Noto Sans Khmer (SIL Open Font License).
