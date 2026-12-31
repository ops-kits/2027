// Everything made of points of light: sparks, fireworks, the city and the name.
import * as T from 'three'
const HEAD = `uniform float uK; varying vec3 vC; varying float vA; const float WATER = 0.0;
vec4 put(vec3 p, float s){ vec4 w = modelMatrix*vec4(p,1.); if(w.y<WATER){ w.x += sin(w.y*9.+uT*2.2)*.16*min(1.,-w.y); vA*=.34; } vec4 v = viewMatrix*w; gl_PointSize = s*uK/-v.z; return projectionMatrix*v; }`
const DOT = `varying vec3 vC; varying float vA; void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.36,d)*vA; if(a<.01) discard; gl_FragColor=vec4(vC,a); }`
const GLOW = `varying vec3 vC; varying float vA; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=max(0.,1.-d); a=a*a*a*1.1+smoothstep(.3,.1,d); gl_FragColor=vec4(vC*a*vA,1.); }`
export const K = { value: 1000 }
const mat = (vertex, uniforms, glow) =>
  new T.ShaderMaterial({
    vertexShader: `uniform float uT;${HEAD}${vertex}`,
    fragmentShader: glow ? GLOW : DOT,
    uniforms: { uK: K, uT: { value: 0 }, ...uniforms },
    transparent: true,
    depthWrite: false,
    blending: glow ? T.AdditiveBlending : T.NormalBlending,
  })
const points = (n, attrs, m) => {
  const g = new T.BufferGeometry()
  for (const [k, [a, s]] of Object.entries(attrs)) g.setAttribute(k, new T.BufferAttribute(a, s))
  if (!attrs.position) g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3))
  const p = new T.Points(g, m)
  p.frustumCulled = false
  return p
}
const F = (n) => new Float32Array(n),
  rnd = Math.random,
  rgb = (c) => {
    const k = new T.Color()
    k.setStyle(c, T.LinearSRGBColorSpace)
    return k
  }
/* sparks: a small pool moved by the processor */
export function makeSparks(N = 900) {
  const pos = F(N * 3),
    col = F(N * 3),
    size = F(N),
    vel = F(N * 3),
    life = F(N),
    full = F(N),
    S0 = F(N)
  let i = 0
  const m = mat(
      'attribute float size; attribute vec3 col; void main(){ vC=col; vA=1.; vec4 v=viewMatrix*modelMatrix*vec4(position,1.); gl_PointSize=size*uK/-v.z; gl_Position=projectionMatrix*v; }',
      {},
    ),
    p = points(N, { position: [pos, 3], col: [col, 3], size: [size, 1] }, m)
  return {
    p,
    emit(o, v, spread, s, colour, t) {
      const c = rgb(colour),
        k = i * 3
      for (let j = 0; j < 3; j++) {
        pos[k + j] = o.getComponent(j)
        vel[k + j] = v.getComponent(j) + (rnd() - 0.5) * spread * 2
      }
      col.set([c.r, c.g, c.b], k)
      S0[i] = s
      full[i] = life[i] = t * (0.6 + rnd() * 0.8)
      i = (i + 1) % N
    },
    step(dt) {
      for (let n = 0; n < N; n++)
        if (life[n] > 0) {
          life[n] -= dt
          const q = n * 3
          vel[q + 1] -= 7 * dt
          for (let j = 0; j < 3; j++) pos[q + j] += vel[q + j] * dt
          size[n] = life[n] > 0 ? S0[n] * (life[n] / full[n]) : 0
        }
      for (const a of ['position', 'size', 'col']) p.geometry.attributes[a].needsUpdate = true
    },
  }
}
/* one firework: every spark leaves a trail, worked out by the graphics card */
export function makeShell(kind) {
  const n = 420,
    lag = 11,
    N = n * lag,
    dir = F(N * 3),
    l = F(N),
    v = new T.Vector3()
  for (let i = 0; i < n; i++) {
    if (kind === 1) {
      const t = (i / n) * 6.283
      v.set(Math.cos(t), Math.sin(t) * 0.45, Math.sin(t) * 0.9).multiplyScalar(i % 3 ? 1 : 0.55)
    } else v.randomDirection().multiplyScalar(kind === 2 ? 0.55 + rnd() * 0.5 : 0.93 + rnd() * 0.1)
    for (let j = 0; j < lag; j++) {
      const k = i * lag + j
      dir.set([v.x, v.y, v.z], k * 3)
      l[k] = j / lag
    }
  }
  const u = {
    o: { value: new T.Vector3() },
    R: { value: 1 },
    c1: { value: rgb('#fff') },
    c2: { value: rgb('#fff') },
    g: { value: kind === 2 ? 1.7 : 0.8 },
    uS: { value: 0.2 },
  }
  const m = mat(
    'attribute vec3 dir; attribute float lag; uniform vec3 o,c1,c2; uniform float R,g,uS; void main(){ float t=uT-lag*.42*min(1.,uT); float L=2.6; vA=(1.-lag)*smoothstep(L,L*.45,uT)*step(0.,t); vC=mix(vec3(1.,.97,.85),mix(c1,c2,smoothstep(.5,1.7,uT)),smoothstep(0.,.45,uT)); vC*=.75+.5*sin(dir.x*90.+uT*26.)*smoothstep(1.2,2.,uT); float e=1.-exp(-2.7*t); vec3 p=o+dir*R*e; p.y-=g*R*.13*t*t; gl_Position=put(p,uS*(1.-lag*.75)); }',
    u,
    true,
  )
  const p = points(N, { dir: [dir, 3], lag: [l, 1] }, m)
  m.uniforms.uT.value = 9
  return {
    p,
    u: m.uniforms,
    fire(o, R, c1, c2, S) {
      m.uniforms.uT.value = 0
      u.o.value.copy(o)
      u.R.value = R
      u.uS.value = S
      u.c1.value = rgb(c1)
      u.c2.value = rgb(c2)
    },
  }
}
/* Phnom Penh, every window and roof as a dot */
export function makeCity(art, unit) {
  const step = 5,
    w = art.width / step,
    h = art.height / step,
    s = document.createElement('canvas')
  s.width = w
  s.height = h
  const x = s.getContext('2d')
  x.imageSmoothingQuality = 'high'
  x.drawImage(art, 0, 0, w, h)
  const d = x.getImageData(0, 0, w, h).data,
    P = [],
    Q = [],
    Z = [],
    O = []
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const k = (j * w + i) * 4
      if (d[k + 3] < 120) continue
      let [r, g, b] = [d[k] / 255, d[k + 1] / 255, d[k + 2] / 255]
      const l = r * 0.4 + g * 0.5 + b * 0.1,
        gold = r > 0.5 && r > b * 1.25
      const dim = l < 0.17
      if (dim) {
        r = 0.1 + r * 0.7
        g = 0.17 + g * 0.7
        b = 0.52 + b * 0.5
      } else {
        const m = 1.35
        r = Math.min(1, r * m)
        g = Math.min(1, g * m)
        b = Math.min(1, b * m)
      }
      const block = Math.sin(Math.floor(i / 17) * 12.9) * 0.5
      P.push((i + (j % 2) / 2 - w / 2) * step, (h - j) * step, (gold ? 60 : block * 150 - 70) + rnd() * 12)
      Q.push(r, g, b)
      Z.push(dim ? 0.9 : 1.35)
      O.push(rnd())
    }
  const n = Z.length,
    p = points(
      n,
      {
        position: [new Float32Array(P), 3],
        col: [new Float32Array(Q), 3],
        size: [new Float32Array(Z), 1],
        ph: [new Float32Array(O), 1],
      },
      mat(
        'attribute vec3 col; attribute float size,ph; uniform float uIn,uS; void main(){ float k=smoothstep(ph*.6,ph*.6+.4,uIn); vC=col*(1.+.22*sin(uT*2.+ph*40.)); vA=k; vec3 p=position; p.y=p.y*k+(1.-k)*(-60.); p.x+=(1.-k)*(ph-.5)*500.; p.z+=(1.-k)*300.*ph; gl_Position=put(p,size*uS*' +
          (step * 1.02).toFixed(2) +
          '); }',
        { uIn: { value: 0 }, uS: { value: unit } },
      ),
    )
  p.n = n
  return p
}
/* the name: it bursts, then every spark finds its place. The red ones stand behind, like a second ink */
export function makeName(N = 17000) {
  const aim = F(N * 3),
    dir = F(N * 3),
    ph = F(N),
    red = F(N),
    v = new T.Vector3()
  for (let i = 0; i < N; i++) {
    v.randomDirection().multiplyScalar(0.4 + rnd() * 0.7)
    dir.set([v.x, v.y, v.z], i * 3)
    ph[i] = rnd()
    red[i] = i < N * 0.36 ? 1 : 0
  }
  const u = {
    o: { value: new T.Vector3() },
    uM: { value: new T.Vector3(99, 99, 0) },
    R: { value: 1 },
    uS: { value: 0.1 },
  }
  const m = mat(
    'attribute vec3 aim,dir; attribute float ph,red; uniform vec3 o,uM; uniform float R,uS; void main(){ float k=smoothstep(.55+ph*.5,1.5+ph*.9,uT); vec3 a=o+dir*R*(1.-exp(-3.2*uT)); a.y-=.12*R*uT*uT*(1.-k); vec3 p=mix(a,aim,k*k*(3.-2.*k)); vec2 q=p.xy-uM.xy; float f=exp(-dot(q,q)/(R*R*.008)); p.xy+=normalize(q+.0001)*f*R*.09; p.z+=f*R*.4*(ph-.3); p+=.004*R*vec3(sin(uT*3.+ph*60.),cos(uT*2.6+ph*80.),0.); vC=mix(vec3(1.,.78,.05),vec3(.93,.13,.1),red); vC=mix(vec3(1.,.96,.8),vC,smoothstep(.1,1.1,uT)); float s=.75+.5*ph; if(ph>.93&&red<.5){ vC=vec3(1.,.98,.9); s+=.5*sin(uT*7.+ph*900.); } vA=1.; gl_Position=put(p,uS*s); }',
    u,
  )
  const p = points(N, { aim: [aim, 3], dir: [dir, 3], ph: [ph, 1], red: [red, 1] }, m)
  return {
    p,
    u: m.uniforms,
    spell(name, width, height, at) {
      const W = 1100,
        H = 420,
        c = document.createElement('canvas')
      c.width = W
      c.height = H
      const x = c.getContext('2d', { willReadFrequently: true })
      x.textAlign = 'center'
      x.font = '400 200px Koulen'
      const f = Math.min(200, (200 * (W - 30)) / x.measureText(name).width)
      x.font = `400 ${f}px Koulen`
      x.fillText(name, W / 2, 250)
      const d = x.getImageData(0, 0, W, H).data,
        L = []
      let x0 = W,
        x1 = 0,
        y0 = H,
        y1 = 0
      for (let j = 0; j < H; j += 2)
        for (let i = 0; i < W; i += 2)
          if (d[(j * W + i) * 4 + 3] > 128) {
            L.push([i, j])
            x0 = Math.min(x0, i)
            x1 = Math.max(x1, i)
            y0 = Math.min(y0, j)
            y1 = Math.max(y1, j)
          }
      const s = Math.min(width / (x1 - x0), height / (y1 - y0))
      for (let i = 0; i < N; i++) {
        const [a, b] = L[(rnd() * L.length) | 0],
          r = red[i]
        aim.set(
          [
            at.x + (a + rnd() * 2 - (x0 + x1) / 2) * s + r * height * 0.05,
            at.y - (b + rnd() * 2 - (y0 + y1) / 2) * s - r * height * 0.065,
            at.z + (r ? -0.12 : 0.02) * height * (1 + rnd() * 0.3),
          ],
          i * 3,
        )
      }
      p.geometry.attributes.aim.needsUpdate = true
      u.o.value.copy(at)
      u.R.value = width * 0.62
      u.uS.value = Math.sqrt((L.length * 4 * s * s) / N) * 1.75
    },
  }
}
