// The toy: a bored vinyl cat with a rocket, on its firecracker box.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
export const C = { y: '#ffc60b', r: '#d9261c', b: '#16257a', w: '#fffdf5' }
const V = (...a) => new T.Vector3(...a),
  P = Math.PI
const gloss = (color, o = {}) =>
  new T.MeshPhysicalMaterial({ color, roughness: 0.34, clearcoat: 0.9, clearcoatRoughness: 0.12, ...o })
const M = {
  b: gloss('#1d2f96'),
  y: gloss(C.y),
  r: gloss(C.r),
  w: gloss(C.w),
  k: gloss('#0a0f33', { roughness: 0.1 }),
  paw: gloss('#2438a8'),
}
const add = (to, geo, mat, x = 0, y = 0, z = 0) => {
  const m = new T.Mesh(geo, mat)
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = true
  to.add(m)
  return m
}
// a soft box-like ball: |x/a|^e + |y/b|^e + |z/c|^e = 1
const blob = (a, b, c, e = 2.6) => {
  const g = new T.SphereGeometry(1, 72, 48),
    p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      n = (Math.abs(x) ** e + Math.abs(y) ** e + Math.abs(z) ** e) ** (-1 / e)
    p.setXYZ(i, x * n * a, y * n * b, z * n * c)
  }
  g.computeVertexNormals()
  return g
}
const line = (pts, r, seg = 28, closed = false) =>
  new T.TubeGeometry(
    new T.CatmullRomCurve3(
      pts.map((p) => (p.isVector3 ? p : V(...p))),
      closed,
    ),
    seg,
    r,
    12,
    closed,
  )
const rope = (to, pts, r, mat) => {
  const m = add(to, line(pts, r), mat)
  for (const p of [pts[0], pts.at(-1)])
    add(to, new T.SphereGeometry(r, 16, 12), mat, ...(p.isVector3 ? p.toArray() : p))
  return m
}
export function canvas(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 8
  t.redraw = (...a) => {
    draw(c.getContext('2d'), ...a)
    t.needsUpdate = true
  }
  t.redraw()
  return t
}
const krama = (u, v) => {
  const t = canvas(64, 64, (x) => {
    x.fillStyle = C.w
    x.fillRect(0, 0, 64, 64)
    x.fillStyle = C.r
    x.fillRect(0, 0, 32, 32)
    x.fillRect(32, 32, 32, 32)
  })
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.repeat.set(u, v)
  return new T.MeshStandardMaterial({ map: t, roughness: 0.85, side: T.DoubleSide })
}
const fit = (x, text, size, max) => {
  x.font = `400 ${size}px Koulen`
  const w = x.measureText(text).width
  if (w > max) x.font = `400 ${(size * max) / w}px Koulen`
}

export function makeToy() {
  const all = new T.Group(),
    toy = new T.Group()
  all.add(toy)
  /* box */
  const W = 3.7,
    H = 2,
    D = 2.5,
    box = new T.Group()
  all.add(box)
  box.position.y = -H / 2
  add(box, new RoundedBoxGeometry(W, H, D, 6, 0.09), M.r)
  const label = canvas(1480, 800, (x, name = '') => {
    x.fillStyle = C.y
    x.fillRect(0, 0, 1480, 800)
    x.fillStyle = C.r
    for (let j = 0; j < 40; j++)
      for (let i = 0; i < 74; i++) {
        const r = Math.max(0, 9.5 - j * 0.42)
        if (r) {
          x.beginPath()
          x.arc(i * 20 + (j % 2) * 10, 800 - j * 17, r, 0, 7)
          x.fill()
        }
      }
    x.textAlign = 'center'
    x.fillStyle = C.b
    x.fillRect(0, 0, 1480, 330)
    x.font = '400 232px Koulen'
    x.fillStyle = C.r
    x.fillText('ផាវត្រាឆ្មា', 750, 247)
    x.fillStyle = C.y
    x.fillText('ផាវត្រាឆ្មា', 740, 237)
    x.fillStyle = C.w
    x.fillRect(70, 410, 1340, 310)
    x.fillStyle = C.b
    x.fillRect(70, 410, 250, 310)
    x.fillStyle = C.w
    x.font = '700 96px "Kantumruy Pro"'
    x.fillText('ជូន', 195, 596)
    x.fillStyle = C.r
    if (name) {
      fit(x, name, 236, 1000)
      x.fillText(name, 865, 640)
    } else {
      x.globalAlpha = 0.25
      for (let i = 0; i < 12; i++) x.fillRect(390 + i * 80, 625, 50, 10)
      x.globalAlpha = 1
    }
  })
  add(
    box,
    new T.PlaneGeometry(W - 0.2, H - 0.2),
    new T.MeshPhysicalMaterial({ map: label, roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
    0,
    0,
    D / 2 + 0.002,
  )
  const side = canvas(800, 640, (x) => {
    x.fillStyle = C.b
    x.fillRect(0, 0, 800, 640)
    x.textAlign = 'center'
    x.fillStyle = C.y
    x.font = '400 330px Koulen'
    x.fillText('2027', 400, 440)
  })
  for (const s of [-1, 1])
    add(
      box,
      new T.PlaneGeometry(D - 0.2, H - 0.2),
      new T.MeshPhysicalMaterial({ map: side, roughness: 0.45, clearcoat: 0.6 }),
      s * (W / 2 + 0.002),
    ).rotation.y = (s * P) / 2
  /* body */
  add(toy, blob(1.02, 0.98, 0.82, 2.4), M.b, 0, 0.92, 0)
  for (const s of [-1, 1]) {
    add(toy, blob(0.36, 0.26, 0.5, 2.3), M.b, s * 0.66, 0.25, 0.62)
    for (const k of [-1, 0, 1]) add(toy, blob(0.035, 0.1, 0.04, 2), M.y, s * 0.66 + k * 0.13, 0.27, 1.11)
  }
  rope(
    toy,
    [
      [-0.7, 0.35, -0.5],
      [-1.35, 0.25, -0.35],
      [-1.75, 0.65, -0.2],
      [-1.62, 1.2, -0.15],
      [-1.25, 1.18, -0.1],
    ],
    0.2,
    M.b,
  )
  const neck = add(toy, new T.TorusGeometry(0.72, 0.21, 20, 64), krama(26, 6), 0, 1.7, 0)
  neck.rotation.x = P / 2
  neck.scale.y = 0.86
  const tail = add(toy, new RoundedBoxGeometry(0.44, 0.86, 0.1, 4, 0.04), krama(2.6, 5), -0.42, 1.2, 0.83)
  tail.rotation.set(0.12, -0.2, -0.12)
  /* head */
  const head = new T.Group()
  head.position.y = 1.78
  toy.add(head)
  const [a, b, c, e] = [1.16, 0.86, 0.9, 2.7],
    hy = 0.72,
    on = (x, y, out = 0) =>
      V(x, y + hy, c * Math.max(0, 1 - Math.abs(x / a) ** e - Math.abs(y / b) ** e) ** (1 / e) + out)
  add(head, blob(a, b, c, e), M.b, 0, hy, 0)
  for (const s of [-1, 1]) {
    const ear = add(head, new T.ConeGeometry(0.42, 0.78, 40), M.b, s * 0.72, hy + 0.86, -0.02)
    ear.scale.z = 0.55
    ear.rotation.z = -s * 0.24
    const inn = add(head, new T.ConeGeometry(0.24, 0.48, 32), M.r, s * 0.725, hy + 0.83, 0.14)
    inn.scale.z = 0.4
    inn.rotation.z = -s * 0.24
    for (const [y, dy] of [
      [-0.2, 0.05],
      [-0.36, -0.06],
    ])
      rope(
        head,
        [on(s * 0.78, y, 0.02), on(s * 1.0, y + dy * 0.6, 0.06), V(s * 1.42, y + hy + dy * 1.8, 0.42)],
        0.022,
        M.y,
      )
  }
  for (const s of [-1, 0, 1])
    rope(
      head,
      [on(s * 0.17, 0.46 + (s ? 0.03 : 0), 0.005), on(s * 0.2, 0.62, 0.005), on(s * 0.23, s ? 0.72 : 0.77, 0.005)],
      0.04,
      M.y,
    )
  const eyes = [-1, 1].map((s) => {
    const g = new T.Group()
    g.position.copy(on(s * 0.45, 0.04, -0.07))
    g.rotation.y = s * 0.14
    g.scale.z = 0.5
    head.add(g)
    add(g, new T.SphereGeometry(0.33, 40, 28), M.y)
    const pupil = new T.Group()
    g.add(pupil)
    const k = add(pupil, blob(0.12, 0.17, 0.09, 2), M.k, 0, 0, 0.3)
    add(pupil, new T.SphereGeometry(0.035, 12, 10), M.w, 0.05, 0.07, 0.38)
    const lid = add(
      g,
      new T.SphereGeometry(0.352, 40, 20, 0, 2 * P, 0, P / 2),
      new T.MeshPhysicalMaterial({ color: '#1d2f96', roughness: 0.34, clearcoat: 0.9, side: T.DoubleSide }),
    )
    return { pupil, lid, k, s }
  })
  add(head, blob(0.1, 0.07, 0.07, 2.2), M.r, 0, on(0, -0.27).y, on(0, -0.27).z)
  const frown = add(head, line([on(-0.25, -0.52, 0.01), on(0, -0.42, 0.01), on(0.25, -0.52, 0.01)], 0.03), M.y),
    oh = add(head, blob(0.13, 0.17, 0.06, 2), M.k, 0, on(0, -0.5).y, on(0, -0.5).z)
  /* rocket, held tight */
  const rocket = new T.Group()
  rocket.position.set(0.52, 0.98, 1.12)
  rocket.rotation.z = -0.2
  toy.add(rocket)
  const wrap = canvas(512, 256, (x) => {
    x.fillStyle = C.r
    x.fillRect(0, 0, 512, 256)
    x.fillStyle = C.y
    x.fillRect(0, 26, 512, 26)
    x.fillRect(0, 204, 512, 26)
    for (let i = 0; i < 16; i++) {
      x.fillStyle = C.w
      x.fillRect(i * 32 + (i % 2) * 0, i % 2 ? 128 : 112, 32, 16)
    }
  })
  add(
    rocket,
    new T.CylinderGeometry(0.36, 0.36, 1.3, 48),
    new T.MeshPhysicalMaterial({ map: wrap, roughness: 0.4, clearcoat: 0.8 }),
  ).rotation.y = -P / 2
  add(rocket, new T.ConeGeometry(0.47, 0.72, 48), M.w, 0, 1, 0)
  add(rocket, new T.CylinderGeometry(0.2, 0.28, 0.14, 32), M.y, 0, -0.71, 0)
  add(
    rocket,
    new T.CylinderGeometry(0.045, 0.045, 1.9, 10),
    new T.MeshStandardMaterial({ color: '#c98a4b' }),
    -0.28,
    -0.55,
    -0.22,
  )
  const hold = new T.Group(),
    up = new T.Group()
  toy.add(hold, up)
  rope(
    hold,
    [
      [0.82, 1.35, 0.2],
      [1.24, 1.05, 0.75],
      [1.1, 0.86, 1.35],
      [0.72, 0.86, 1.56],
    ],
    0.2,
    M.paw,
  )
  rope(
    hold,
    [
      [-0.82, 1.35, 0.25],
      [-0.75, 1.0, 0.95],
      [-0.2, 0.9, 1.4],
      [0.22, 0.98, 1.56],
    ],
    0.2,
    M.paw,
  )
  for (const s of [-1, 1])
    rope(
      up,
      [
        [s * 0.8, 1.35, 0.1],
        [s * 1.4, 1.75, 0.25],
        [s * 1.42, 2.7, 0.2],
      ],
      0.19,
      M.paw,
    )
  /* the krama parachute */
  const chute = new T.Group()
  up.add(chute)
  const top = add(chute, new T.SphereGeometry(2.5, 48, 20, 0, 2 * P, 0, P * 0.42), krama(16, 5), 0, 4.1, 0)
  top.scale.y = 0.8
  for (let i = 0; i < 8; i++) {
    const t = (i / 8) * 2 * P,
      s = Math.cos(t) < 0 ? -1 : 1
    add(
      chute,
      line(
        [
          [s * 1.42, 2.7, 0.2],
          [Math.cos(t) * 2.4, 4.6, Math.sin(t) * 2.4],
        ],
        0.018,
        2,
      ),
      M.w,
    )
  }
  /* fuse: from the rocket, over the box, down its front corner */
  const path = [
      V(0.36, 0.2, 1.05),
      V(0.75, 0.07, 1.2),
      V(1.25, 0.08, 1.12),
      V(1.72, 0.02, 1.3),
      V(1.98, -0.5, 1.42),
      V(1.92, -1.1, 1.62),
      V(2.2, -1.75, 1.75),
      V(2.75, -1.93, 1.55),
    ],
    curve = new T.CatmullRomCurve3(path),
    SEG = 160
  const tex = canvas(32, 32, (x) => {
    x.fillStyle = C.w
    x.fillRect(0, 0, 32, 32)
    x.fillStyle = C.b
    x.fillRect(0, 0, 13, 32)
  })
  tex.wrapS = T.RepeatWrapping
  tex.repeat.x = 26
  const fuse = add(
    all,
    new T.TubeGeometry(curve, SEG, 0.055, 10),
    new T.MeshStandardMaterial({ map: tex, roughness: 0.7 }),
  )
  return {
    all,
    toy,
    head,
    rocket,
    fuse,
    curve,
    write: (n) => label.redraw(n),
    burn(k) {
      fuse.geometry.setDrawRange(0, Math.floor(SEG * (1 - k)) * 60)
    },
    face(look, wide) {
      for (const { pupil, lid, k } of eyes) {
        pupil.position.set(look.x * 0.13, look.y * 0.09 - 0.07 * (1 - wide), 0)
        lid.rotation.x = -0.1 - wide * 1.25
        k.scale.setScalar(1 - wide * 0.35)
      }
      frown.visible = wide < 0.5
      oh.visible = !frown.visible
    },
    mode(fly) {
      rocket.visible = hold.visible = !fly
      up.visible = fly
    },
  }
}
