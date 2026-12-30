"""Puts a song into the film. You need the file already (bought, free, or given by the band).

  python tools/song.py "my song.mp3"                                       finds the big moment by itself
  python tools/song.py "my song.mp3" --chorus 1:12                         or you say where the chorus starts
  python tools/song.py "song.mp3" --public --credit "Song, Band" --link https://...   the song everybody gets

The part before the chorus plays (and repeats) until midnight. The chorus starts with the first big firework.
Without --public the song goes to private/, which git ignores and only `pnpm dev` plays.
Use --public only for music you are allowed to publish.
Needs ffmpeg:  pip install imageio-ffmpeg"""
import argparse, array, json, math, os, pathlib, shutil, subprocess, sys
root = pathlib.Path(__file__).parent.parent; a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
a.add_argument('file'); a.add_argument('--chorus'); a.add_argument('--credit', default=''); a.add_argument('--link', default=''); a.add_argument('--public', action='store_true'); a = a.parse_args()
if a.link and not a.link.startswith('https://'): sys.exit('--link must start with https://')
if a.public and not (a.credit and a.link): sys.exit('--public needs --credit and --link')
if not pathlib.Path(a.file).is_file(): sys.exit(f'File not found: {a.file}')
ff = os.environ.get('FFMPEG') or shutil.which('ffmpeg')
if not ff:
    try: import imageio_ffmpeg; ff = imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError: sys.exit('ffmpeg is missing. Run:  pip install imageio-ffmpeg')
mp3 = root / ('public' if a.public else 'private') / 'song.mp3'; info = root / ('song.json' if a.public else 'private/song.json'); mp3.parent.mkdir(exist_ok=True)
SR = 8000; raw = subprocess.run([ff, '-v', 'error', '-i', a.file, '-vn', '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], stdout=subprocess.PIPE, check=True).stdout
d = array.array('h', raw); F = SR // 20; E = [sum(x * x for x in d[i:i + F]) / F / 32768 ** 2 for i in range(0, len(d) - F, F)]; n = len(E); long = n / 20  # 50 ms steps
if long < 20: sys.exit('The song is too short: it needs 20 seconds or more')
db = lambda p: 10 * math.log10(max(p, 1e-9)); pre = [0]
for e in E: pre.append(pre[-1] + e)
mean = lambda i, j: (pre[j] - pre[i]) / (j - i)
if a.chorus:
    at = sum(float(q) * 60 ** i for i, q in enumerate(reversed(a.chorus.split(':'))))
    if not 5 <= at <= long - 5: sys.exit('--chorus must be at least 5 seconds away from both ends of the song')
else:  # the place where 8 seconds after are loudest against 8 seconds before
    k = max(range(200, n - 200), key=lambda i: db(mean(i, min(n, i + 160))) - db(mean(i - 160, i))); lo, hi = db(mean(k - 160, k)), db(mean(k, min(n, k + 160)))
    at = next((i for i in range(max(0, k - 40), min(n, k + 40)) if db(E[i]) > (lo + hi) / 2), k) / 20 - .03
start = max(0, next(i for i in range(n) if db(E[i]) > -45) / 20 - .05); c = int(at * 20); g1, g2 = -21 - db(mean(int(start * 20), c)), -17 - db(mean(c, n)); g1, g2 = min(g1, 26), min(g2, 26)
vol = f"volume='if(lt(t,{at:.3f}),{10 ** (g1 / 20):.4f},{10 ** (g2 / 20):.4f})':eval=frame,alimiter=limit=0.89:level=false"
subprocess.run([ff, '-v', 'error', '-y', '-i', a.file, '-vn', '-map_metadata', '-1', '-af', vol, '-ar', '44100', '-ac', '2', '-b:a', '128k', str(mp3)], check=True)
info.write_text(json.dumps(dict(src='/song.mp3' if a.public else '/private/song.mp3', start=round(start, 3), chorus=round(at, 3), youtube=''), ensure_ascii=False, indent=2) + '\n', 'utf-8', newline='\n')
if a.public: (root / 'public/credits.txt').write_text(f'Music: {a.credit}\n{a.link}\n', 'utf-8', newline='\n')
print(f'Song {int(long // 60)}:{int(long % 60):02d}, chorus at {int(at // 60)}:{at % 60:05.2f}. Volume: quiet part {g1:+.0f} dB, chorus {g2:+.0f} dB')
