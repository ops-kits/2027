// Phnom Penh from the river. Palace, Independence Monument, Wat Phnom, Central Market, Vattanac, the bridge.
export const paintSkyline =
  ({ W, H, R, rnd }) =>
  (x) => {
    const lit = (x0, y0, w, h, p, al = 1, dx = 11, dy = 15) => {
      for (let i = 7; i < w - 7; i += dx)
        for (let j = 12; j < h - 6; j += dy)
          if (rnd() < p) {
            x.fillStyle = ['#ffcf87', '#ffe5b8', '#ffb65c', '#bfe0ff'][(rnd() * 4) | 0]
            x.globalAlpha = R(0.25, 1) * al
            x.fillRect(x0 + i, y0 + j, 5, 7)
          }
      x.globalAlpha = 1
    }
    const row = (col, lo, hi, wl, wh, p, al) => {
      let q = -10
      while (q < W) {
        const w = R(wl, wh),
          h = R(lo, hi)
        x.fillStyle = col
        x.fillRect(q, H - h, w + 2, h)
        if (rnd() < 0.3) x.fillRect(q + w * 0.45, H - h - R(15, 45), 3, 50)
        if (rnd() < 0.3) {
          x.fillStyle = '#ff4a3d'
          x.fillRect(q + w * 0.45 - 1, H - h - 5, 5, 5)
        }
        lit(q, H - h, w, h, p, al)
        q += w + R(-4, 16)
      }
    }
    const line = (pts, c, w) => {
      x.strokeStyle = c
      x.lineWidth = w
      x.beginPath()
      pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)))
      x.stroke()
    }
    row('#17254f', 110, 300, 46, 110, 0.12, 0.45)
    let g = x.createLinearGradient(0, H - 320, 0, H)
    g.addColorStop(0, '#1d3a6a00')
    g.addColorStop(1, '#8a5a5a66')
    x.globalCompositeOperation = 'source-atop'
    x.fillStyle = g
    x.fillRect(0, 0, W, H)
    x.globalCompositeOperation = 'source-over'
    // cable bridge to Chroy Changvar
    for (const bx of [2140, 2400]) {
      x.fillStyle = '#0d1836'
      x.beginPath()
      x.moveTo(bx - 16, H)
      x.lineTo(bx - 4, H - 250)
      x.lineTo(bx + 4, H - 250)
      x.lineTo(bx + 16, H)
      x.fill()
      for (let i = 1; i < 9; i++)
        for (const s of [-1, 1])
          line(
            [
              [bx, H - 244 + i * 7],
              [bx + s * i * 17, H - 62],
            ],
            '#ffd59a99',
            1.6,
          )
    }
    x.fillStyle = '#0d1836'
    x.fillRect(1960, H - 64, 640, 11)
    for (let i = 1960; i < W; i += 26) {
      x.fillStyle = '#ffe0a0'
      x.fillRect(i, H - 69, 4, 4)
    }
    // Vattanac Capital: the dragon back, with the box that hangs out of it
    {
      const c = 930
      x.fillStyle = '#0f1b41'
      x.beginPath()
      x.moveTo(c - 46, H)
      x.lineTo(c - 46, H - 430)
      x.bezierCurveTo(c - 40, H - 540, c - 6, H - 590, c + 30, H - 600)
      x.bezierCurveTo(c + 66, H - 520, c + 60, H - 240, c + 50, H)
      x.fill()
      x.save()
      x.clip()
      lit(c - 46, H - 600, 112, 600, 0.5, 0.95, 9, 12)
      x.restore()
      x.fillStyle = '#1a2b5c'
      x.fillRect(c + 34, H - 452, 52, 66)
      lit(c + 34, H - 452, 52, 66, 0.85, 1, 8, 11)
      line(
        [
          [c - 46, H - 430],
          [c - 38, H - 500],
          [c - 12, H - 566],
          [c + 30, H - 600],
        ],
        '#9fd6ff',
        4,
      )
      line(
        [
          [c + 30, H - 600],
          [c + 57, H - 470],
          [c + 58, H - 250],
        ],
        '#9fd6ff',
        2.5,
      )
    }
    // a second bank tower with a golden cap
    {
      const c = 1700
      x.fillStyle = '#101c42'
      x.fillRect(c - 40, H - 420, 80, 420)
      lit(c - 40, H - 420, 80, 420, 0.4, 0.9)
      x.fillStyle = '#e0a03a'
      x.beginPath()
      x.moveTo(c - 46, H - 420)
      x.lineTo(c, H - 500)
      x.lineTo(c + 46, H - 420)
      x.fill()
    }
    row('#0a1230', 50, 150, 40, 90, 0.2, 0.85)
    const gold = (y0, y1) => {
      const q = x.createLinearGradient(0, y0, 0, y1)
      q.addColorStop(0, '#c9791f')
      q.addColorStop(0.6, '#f3b44a')
      q.addColorStop(1, '#ffe3a4')
      return q
    }
    // Wat Phnom: hill, trees, white stupa
    {
      const c = 560
      x.fillStyle = '#0b2a26'
      x.beginPath()
      x.moveTo(c - 190, H)
      x.quadraticCurveTo(c, H - 190, c + 190, H)
      x.fill()
      for (let i = 0; i < 26; i++) {
        x.fillStyle = i % 3 ? '#0e362e' : '#164a3b'
        const a = R(-1, 1)
        x.beginPath()
        x.arc(c + a * 165, H - (1 - a * a) * 88 - 6, R(13, 24), 0, 7)
        x.fill()
      }
      {
        const q = x.createLinearGradient(0, H - 330, 0, H - 80)
        q.addColorStop(0, '#8f8f9c')
        q.addColorStop(0.6, '#b9b3ac')
        q.addColorStop(1, '#d8cdb8')
        x.fillStyle = q
      }
      x.beginPath()
      x.moveTo(c - 52, H - 88)
      x.lineTo(c - 44, H - 116)
      x.bezierCurveTo(c - 46, H - 176, c - 20, H - 180, c - 13, H - 206)
      x.lineTo(c - 3, H - 318)
      x.lineTo(c + 3, H - 318)
      x.lineTo(c + 13, H - 206)
      x.bezierCurveTo(c + 20, H - 180, c + 46, H - 176, c + 44, H - 116)
      x.lineTo(c + 52, H - 88)
      x.fill()
      for (let i = 0; i < 5; i++) {
        x.fillStyle = '#8d8a90'
        x.fillRect(c - 12 + i * 1.8, H - 214 - i * 17, 24 - i * 3.6, 4)
      }
    }
    // Central Market: the stepped Art Deco dome
    {
      const c = 1905
      x.fillStyle = gold(H - 190, H)
      for (let i = 0; i < 6; i++) {
        const w = 92 - i * 13,
          y = H - 52 - i * 20
        x.beginPath()
        x.moveTo(c - w, y)
        x.lineTo(c - w + 7, y - 20)
        x.lineTo(c + w - 7, y - 20)
        x.lineTo(c + w, y)
        x.fill()
        x.fillStyle = '#8a4d18'
        for (let k = -w + 13; k < w - 10; k += 13) x.fillRect(c + k, y - 14, 6, 9)
        x.fillStyle = gold(H - 190, H)
      }
      x.fillRect(c - 150, H - 52, 300, 52)
      x.fillRect(c - 3, H - 204, 6, 36)
      x.fillStyle = '#8a4d18'
      for (let k = -140; k < 140; k += 18) x.fillRect(c + k, H - 38, 9, 26)
    }
    // Independence Monument: lotus tiers with naga tips, red stone lit from below
    {
      const c = 1540
      const q = x.createLinearGradient(0, H - 340, 0, H)
      q.addColorStop(0, '#a63a22')
      q.addColorStop(0.6, '#e0663a')
      q.addColorStop(1, '#ffc27a')
      x.fillStyle = q
      x.fillRect(c - 62, H - 34, 124, 34)
      x.fillRect(c - 50, H - 128, 26, 96)
      x.fillRect(c + 24, H - 128, 26, 96)
      x.fillRect(c - 50, H - 140, 100, 24)
      x.beginPath()
      x.arc(c, H - 92, 25, Math.PI, 0)
      x.lineTo(c + 25, H - 118)
      x.lineTo(c - 25, H - 118)
      x.fill()
      for (let i = 0; i < 5; i++) {
        const w = 58 - i * 9.5,
          y = H - 138 - i * 31
        x.beginPath()
        x.moveTo(c - w * 0.8, y)
        x.lineTo(c - w, y - 13)
        x.lineTo(c - w * 0.8, y - 15)
        x.lineTo(c - w * 0.68, y - 33)
        x.lineTo(c + w * 0.68, y - 33)
        x.lineTo(c + w * 0.8, y - 15)
        x.lineTo(c + w, y - 13)
        x.lineTo(c + w * 0.8, y)
        x.fill()
        for (let k = -2; k <= 2; k++) {
          const kx = c + k * w * 0.42
          x.beginPath()
          x.moveTo(kx - 4, y - 12)
          x.quadraticCurveTo(kx - 2, y - 24, kx + (k < 0 ? -5 : 5), y - 30)
          x.quadraticCurveTo(kx + 3, y - 20, kx + 4, y - 12)
          x.fill()
        }
      }
      x.beginPath()
      x.moveTo(c - 14, H - 292)
      x.bezierCurveTo(c - 20, H - 322, c - 5, H - 332, c, H - 366)
      x.bezierCurveTo(c + 5, H - 332, c + 20, H - 322, c + 14, H - 292)
      x.fill()
    }
    // the Royal Palace
    const roof = (c, y, w, h, tile) => {
      x.fillStyle = '#1f7a55'
      const p = (k, o) => {
        x.beginPath()
        x.moveTo(c - w * k, y + o)
        x.quadraticCurveTo(c - w * 0.62 * k, y - h * 0.22, c - w * 0.44 * k, y - h + o)
        x.lineTo(c + w * 0.44 * k, y - h + o)
        x.quadraticCurveTo(c + w * 0.62 * k, y - h * 0.22, c + w * k, y + o)
        x.closePath()
        x.fill()
      }
      p(1, 0)
      x.fillStyle = tile
      p(0.93, -3)
      x.fillStyle = '#ffd873'
      x.fillRect(c - w * 0.46, y - h - 3, w * 0.92, 5)
      for (const s of [-1, 1]) {
        x.beginPath()
        x.moveTo(c + s * w * 0.95, y)
        x.quadraticCurveTo(c + s * w * 1.1, y - 4, c + s * w * 1.13, y - 22)
        x.quadraticCurveTo(c + s * w * 1.03, y - 12, c + s * w * 0.9, y - 9)
        x.fill()
        x.beginPath()
        x.moveTo(c + s * w * 0.42, y - h)
        x.quadraticCurveTo(c + s * w * 0.53, y - h - 7, c + s * w * 0.52, y - h - 25)
        x.quadraticCurveTo(c + s * w * 0.44, y - h - 14, c + s * w * 0.38, y - h)
        x.fill()
      }
    }
    const gable = (c, y, w, h) => {
      x.fillStyle = '#ffd873'
      x.beginPath()
      x.moveTo(c - w, y)
      x.quadraticCurveTo(c - w * 0.4, y - h * 0.4, c, y - h)
      x.quadraticCurveTo(c + w * 0.4, y - h * 0.4, c + w, y)
      x.fill()
      x.fillStyle = '#b8471f'
      x.beginPath()
      x.moveTo(c - w * 0.74, y - 4)
      x.quadraticCurveTo(c - w * 0.3, y - h * 0.38, c, y - h * 0.76)
      x.quadraticCurveTo(c + w * 0.3, y - h * 0.38, c + w * 0.74, y - 4)
      x.fill()
      x.fillStyle = '#ffe9ad'
      x.beginPath()
      x.arc(c, y - h * 0.26, h * 0.12, 0, 7)
      x.fill()
    }
    const spire = (c, y, s) => {
      x.fillStyle = gold(y - s * 2.6, y)
      for (let i = 0; i < 5; i++) {
        const w = s * (0.5 - i * 0.085),
          yy = y - i * s * 0.17
        x.beginPath()
        x.moveTo(c - w, yy)
        x.lineTo(c - w * 1.12, yy - s * 0.08)
        x.lineTo(c - w * 0.8, yy - s * 0.17)
        x.lineTo(c + w * 0.8, yy - s * 0.17)
        x.lineTo(c + w * 1.12, yy - s * 0.08)
        x.lineTo(c + w, yy)
        x.fill()
      }
      x.beginPath()
      x.moveTo(c - s * 0.12, y - s * 0.84)
      x.quadraticCurveTo(c - s * 0.03, y - s * 1.3, c, y - s * 2.5)
      x.quadraticCurveTo(c + s * 0.03, y - s * 1.3, c + s * 0.12, y - s * 0.84)
      x.fill()
    }
    const hall = (c, w, s, tile) => {
      const b = H - 14
      x.fillStyle = '#fff0c8'
      x.fillRect(c - w, b - s * 0.42, w * 2, s * 0.42)
      x.fillStyle = '#7a3a16'
      for (let k = -w + 10; k < w - 8; k += 17) {
        x.beginPath()
        x.moveTo(c + k, b)
        x.lineTo(c + k, b - s * 0.24)
        x.arc(c + k + 5, b - s * 0.24, 5, Math.PI, 0)
        x.lineTo(c + k + 10, b)
        x.fill()
      }
      x.fillStyle = '#ffd873'
      x.fillRect(c - w - 6, b - s * 0.44, w * 2 + 12, 5)
      roof(c, b - s * 0.42, w * 1.08, s * 0.3, tile)
      roof(c, b - s * 0.68, w * 0.8, s * 0.26, tile)
      roof(c, b - s * 0.9, w * 0.52, s * 0.24, tile)
      gable(c, b - s * 0.42, w * 0.36, s * 0.42)
      spire(c, b - s * 1.1, s * 0.62)
    }
    hall(1088, 58, 96, '#e6a52c')
    hall(1405, 50, 90, '#e6a52c')
    hall(1250, 112, 150, '#f2b636')
    // promenade: palms, lamps, and the row of flags
    x.fillStyle = '#050a1a'
    x.fillRect(0, H - 15, W, 15)
    for (let i = 20; i < W; i += R(60, 120)) {
      if (Math.abs(i - 1250) < 200) continue
      const h = R(46, 74)
      line(
        [
          [i, H - 10],
          [i + R(-5, 5), H - h],
        ],
        '#0a1d1c',
        4,
      )
      x.fillStyle = '#0f3029'
      for (let k = 0; k < 7; k++) {
        const a = k * 0.9
        x.beginPath()
        x.ellipse(i + Math.cos(a) * 13, H - h + Math.sin(a) * 6 + 3, 15, 3.6, a * 0.6, 0, 7)
        x.fill()
      }
    }
    // every flag is Cambodia's: blue, a red band twice as tall, blue, and a white Angkor Wat
    const flag = (X, Y, w) => {
      const h = w * 0.66,
        u = w / 30,
        m = X + w / 2,
        b = Y + h * 0.7
      x.fillStyle = '#1f4fc4'
      x.fillRect(X, Y, w, h)
      x.fillStyle = '#e0202e'
      x.fillRect(X, Y + h * 0.25, w, h * 0.5)
      x.fillStyle = '#fff'
      x.fillRect(m - 7.5 * u, b - 1.6 * u, 15 * u, 1.6 * u)
      x.fillRect(m - 6 * u, b - 3 * u, 12 * u, 1.6 * u)
      for (const [d, t] of [
        [0, 8],
        [-4.6, 5.8],
        [4.6, 5.8],
      ]) {
        x.beginPath()
        x.moveTo(m + (d - 1.7) * u, b - 2.6 * u)
        x.quadraticCurveTo(m + (d - 1.5) * u, b - (t - 1.6) * u, m + d * u, b - t * u)
        x.quadraticCurveTo(m + (d + 1.5) * u, b - (t - 1.6) * u, m + (d + 1.7) * u, b - 2.6 * u)
        x.fill()
      }
    }
    for (let i = 8; i < W; i += 104) {
      line(
        [
          [i, H - 12],
          [i, H - 94],
        ],
        '#aab4cc',
        1.6,
      )
      flag(i + 1, H - 93, 56)
    }
    for (let i = 0; i < W; i += 52) {
      x.fillStyle = '#fff0c4'
      x.beginPath()
      x.arc(i, H - 22, 3.6, 0, 7)
      x.fill()
    }
  }
