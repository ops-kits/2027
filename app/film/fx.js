// Every sound effect, made from nothing with Web Audio. Works on any audio context, also offline.
export function fx(c, out) {
  const S = {},
    sr = c.sampleRate,
    buf = (s, f) => {
      const b = c.createBuffer(1, (sr * s) | 0, sr),
        d = b.getChannelData(0)
      f(d)
      return b
    }
  const white = buf(3, (d) => {
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    }),
    brown = buf(4, (d) => {
      let l = 0
      for (let i = 0; i < d.length; i++) {
        l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02
        d[i] = l * 3.5
      }
    })
  // the city answers: a dark three second echo between the buildings
  const ir = c.createBuffer(2, (sr * 3.2) | 0, sr)
  for (let k = 0; k < 2; k++) {
    const d = ir.getChannelData(k)
    let l = 0
    for (let i = 0; i < d.length; i++) {
      const t = i / sr,
        a = 0.5 * Math.exp(-t * 4) + 0.04
      l += a * (Math.random() * 2 - 1 - l)
      d[i] = l * Math.exp(-t * 1.9) * (t < 0.012 ? 0 : 1)
    }
    for (const e of [0.19, 0.34, 0.55]) d[((e + k * 0.017) * sr) | 0] += 0.35
  }
  const verb = c.createConvolver(),
    vg = c.createGain()
  verb.buffer = ir
  vg.gain.value = 0.55
  verb.connect(vg).connect(out)
  const node = (t, v, pan, wet) => {
    const g = c.createGain(),
      p = c.createStereoPanner()
    g.gain.value = v
    p.pan.value = Math.max(-0.8, Math.min(0.8, pan || 0))
    g.connect(p).connect(out)
    if (wet) {
      const w = c.createGain()
      w.gain.value = wet
      p.connect(w).connect(verb)
    }
    return g
  }
  const noise = (b, t, len, to, type, f0, f1, v, q = 0.7, att = 0.002) => {
    const s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain()
    s.buffer = b
    f.type = type
    f.Q.value = q
    f.frequency.setValueAtTime(f0, t)
    f.frequency.exponentialRampToValueAtTime(f1, t + len)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(v, t + att)
    g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    s.connect(f).connect(g).connect(to)
    s.start(t, Math.random() * 1.5, len + 0.05)
  }
  const tone = (t, len, to, type, f0, f1, v, att = 0.004) => {
    const o = c.createOscillator(),
      g = c.createGain()
    o.type = type
    o.frequency.setValueAtTime(f0, t)
    o.frequency.exponentialRampToValueAtTime(f1, t + len)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(v, t + att)
    g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    o.connect(g).connect(to)
    o.start(t)
    o.stop(t + len + 0.02)
    return o
  }
  S.whistle = (t, len, pan, v = 1) => {
    const n = node(t, v * 1.5, pan, 0.5),
      o = tone(t, len, n, 'sine', 620, 2300, 0.09, len * 0.35),
      l = c.createOscillator(),
      g = c.createGain()
    l.frequency.value = 23
    g.gain.value = 38
    l.connect(g).connect(o.frequency)
    l.start(t)
    l.stop(t + len)
    noise(white, t, len, n, 'bandpass', 900, 3200, 0.12, 2.5, len * 0.5)
    noise(brown, t, 0.16, n, 'lowpass', 260, 70, 0.8)
  }
  S.burst = (t, pan, v = 1, crackle = 1) => {
    const n = node(t, v * 0.75, pan, 0.75)
    noise(white, t, 0.05, n, 'highpass', 1800, 900, 0.5)
    tone(t, 0.75, n, 'sine', 105, 34, 1.0)
    tone(t + 0.004, 0.24, n, 'triangle', 210, 48, 0.45)
    noise(brown, t, 1.25, n, 'lowpass', 1500, 90, 1.5)
    noise(white, t + 0.01, 0.5, n, 'lowpass', 3200, 260, 0.22)
    if (crackle) {
      const k = node(t, v * 0.8, pan, 0.35),
        N = 46
      for (let i = 0; i < N; i++) {
        const d = 0.32 + 1.5 * Math.pow(Math.random(), 0.8)
        noise(
          white,
          t + d,
          0.012 + Math.random() * 0.02,
          k,
          'bandpass',
          2600 + Math.random() * 4800,
          2200,
          0.22 * (1 - (d - 0.3) / 1.75) * (0.3 + Math.random()),
          3,
          0.0008,
        )
      }
      noise(white, t + 0.3, 1.5, k, 'highpass', 5200, 7000, 0.016, 0.7, 0.3)
    }
  }
  S.send = (t) => {
    const n = node(t, 1.3, 0.15, 0.05)
    tone(t, 0.07, n, 'sine', 420, 980, 0.35)
    tone(t + 0.055, 0.09, n, 'sine', 980, 1240, 0.18)
    noise(white, t, 0.06, n, 'bandpass', 2400, 5200, 0.06, 1)
  }
  S.receive = (t) => {
    const n = node(t, 1.2, -0.15, 0.12)
    tone(t, 0.3, n, 'sine', 1046, 1044, 0.32)
    tone(t, 0.18, n, 'sine', 2093, 2090, 0.08)
    tone(t + 0.1, 0.42, n, 'sine', 1568, 1565, 0.3)
    tone(t + 0.1, 0.2, n, 'sine', 3136, 3130, 0.06)
  }
  S.tick = (t) => {
    const n = node(t, 0.35, -0.1, 0)
    tone(t, 0.035, n, 'sine', 1500, 900, 0.12)
  }
  S.seen = (t) => {
    const n = node(t, 1.5, 0, 0.4)
    tone(t, 0.5, n, 'triangle', 392, 388, 0.2)
    tone(t + 0.19, 0.95, n, 'triangle', 311, 305, 0.22)
  }
  S.heart = (t, v = 1) => {
    const n = node(t, v, 0, 0.15)
    tone(t, 0.2, n, 'sine', 72, 38, 0.95)
    tone(t + 0.21, 0.26, n, 'sine', 62, 33, 0.7)
  }
  S.meow = (t) => {
    const n = node(t, 2.2, 0.35, 0.12),
      o = c.createOscillator(),
      f = c.createBiquadFilter(),
      g = c.createGain()
    o.type = 'sawtooth'
    o.frequency.setValueAtTime(420, t)
    o.frequency.linearRampToValueAtTime(690, t + 0.16)
    o.frequency.linearRampToValueAtTime(610, t + 0.38)
    o.frequency.exponentialRampToValueAtTime(360, t + 0.72)
    f.type = 'bandpass'
    f.Q.value = 3.2
    f.frequency.setValueAtTime(700, t)
    f.frequency.linearRampToValueAtTime(1900, t + 0.25)
    f.frequency.exponentialRampToValueAtTime(650, t + 0.72)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(0.55, t + 0.08)
    g.gain.setValueAtTime(0.5, t + 0.4)
    g.gain.linearRampToValueAtTime(0.0001, t + 0.75)
    o.connect(f).connect(g).connect(n)
    o.start(t)
    o.stop(t + 0.8)
  }
  S.squeak = (t, v) => {
    const n = node(t, Math.min(1, 0.35 + v * 6), 0, 0.06),
      f = 700 + Math.random() * 700
    tone(t, 0.12, n, 'triangle', f, f * (1.15 + Math.random() * 0.5), 0.06, 0.03)
    noise(white, t, 0.16, n, 'bandpass', 1500, 2600, 0.09, 1.2, 0.04)
  }
  S.rain = () => {
    const g = c.createGain()
    g.gain.value = 0
    for (const [b, ty, f, v] of [
      [white, 'bandpass', 2600, 0.05],
      [brown, 'lowpass', 700, 0.16],
    ]) {
      const s = c.createBufferSource(),
        q = c.createBiquadFilter(),
        k = c.createGain()
      s.buffer = b
      s.loop = true
      q.type = ty
      q.frequency.value = f
      q.Q.value = 0.4
      k.gain.value = v
      s.connect(q).connect(k).connect(g)
      s.start()
    }
    g.connect(out)
    return g
  }
  S.drop = (t) => {
    const n = node(t, 0.16, Math.random() * 1.4 - 0.7, 0.2)
    tone(t, 0.05, n, 'sine', 1500 + Math.random() * 1800, 900, 0.12)
  }
  return S
}
