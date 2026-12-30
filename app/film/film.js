import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js'
import { toCreasedNormals, mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { fx } from './fx.js'
import { createTube } from './tube.js'
import { paintSkyline } from './skyline.js'

// The whole film. `song` is {src,start,chorus}. It takes over the page, so call it once.
export async function startFilm(song) {
  const $ = (id) => document.getElementById(id),
    calm = matchMedia('(prefers-reduced-motion:reduce)').matches
  await Promise.all(
    [
      '400 80px Moul',
      '400 80px Freehand',
      '600 40px "Kantumruy Pro"',
      '400 16px "Noto Sans Khmer"',
      '600 16px "Noto Sans Khmer"',
    ].map((f) => document.fonts.load(f, 'Seen 2027 ឆ្នាំ')),
  )
  let seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    R = (a, b) => a + (b - a) * rnd()
  const V = (x, y, z) => new THREE.Vector3(x, y, z)
  const gl = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  gl.shadowMap.enabled = true
  gl.shadowMap.type = THREE.PCFSoftShadowMap
  gl.toneMapping = THREE.ACESFilmicToneMapping
  document.body.prepend(gl.domElement)
  const canvasTex = (w, h, draw) => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    draw(c.getContext('2d'), w, h)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return t
  }
  const NOISE = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.;a*=.5;}return s;}`
  const FULL = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}'

  /* Phnom Penh from the river: Royal Palace, Independence Monument, Wat Phnom, Central Market, Vattanac, the bridge, the flags */
  const W = 2600,
    H = 1000,
    HZ = 0.33
  const skyline = canvasTex(W, H, paintSkyline({ W, H, R, rnd }))

  const crowd = canvasTex(2600, 420, (x, w, h) => {
    x.fillStyle = '#03050d'
    x.fillRect(0, h - 74, w, 74)
    x.fillRect(0, h - 150, w, 7)
    for (let i = 0; i < w; i += 26) x.fillRect(i, h - 150, 5, 90)
    const man = (cx, s, tilt) => {
      x.save()
      x.translate(cx, h - 40)
      x.rotate(tilt)
      x.beginPath()
      x.ellipse(0, -196 * s, 25 * s, 30 * s, 0, 0, 7)
      x.fill()
      x.beginPath()
      x.moveTo(-9 * s, -175 * s)
      x.lineTo(9 * s, -175 * s)
      x.quadraticCurveTo(50 * s, -158 * s, 50 * s, -112 * s)
      x.lineTo(40 * s, 20)
      x.lineTo(-40 * s, 20)
      x.lineTo(-50 * s, -112 * s)
      x.quadraticCurveTo(-50 * s, -158 * s, -9 * s, -175 * s)
      x.fill()
      x.restore()
    }
    const phone = (cx, y) => {
      x.save()
      x.lineWidth = 13
      x.strokeStyle = '#03050d'
      x.beginPath()
      x.moveTo(cx - 18, h - 120)
      x.lineTo(cx, y + 24)
      x.stroke()
      x.fillRect(cx - 13, y - 22, 26, 46)
      x.fillStyle = '#ffdca0'
      x.fillRect(cx - 10, y - 19, 20, 38)
      x.restore()
    }
    for (const c of [90, 330, 560, 800, 1010, 1235, 1450, 1690, 1930, 2160, 2400]) {
      const s = R(0.86, 1.05)
      man(c, s * 0.92, 0.07)
      man(c + R(84, 92), s * R(0.78, 0.86), -0.13)
      if (rnd() < 0.45) phone(c - 52, h - 235)
    }
  })
  const city = new THREE.Scene(),
    flat = new THREE.OrthographicCamera(-1, 1, 1, 0, -5, 5)
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      depthTest: false,
      uniforms: {
        A: { value: 1 },
        T: { value: 0 },
        L: { value: Array.from({ length: 12 }, () => new THREE.Vector4()) },
        C: { value: Array.from({ length: 12 }, () => V(0, 0, 0)) },
      },
      vertexShader: FULL,
      fragmentShader:
        NOISE +
        `varying vec2 vUv;uniform float A,T;uniform vec4 L[12];uniform vec3 C[12];void main(){vec2 p=vec2((vUv.x-.5)*A,vUv.y);
  vec3 c=mix(vec3(.022,.05,.125),vec3(.006,.012,.045),smoothstep(.3,.95,vUv.y));c+=vec3(.17,.085,.055)*exp(-abs(vUv.y-.33)*7.);
  float s=step(.9982,h(floor(p*620.)))*smoothstep(.55,1.,vUv.y);c+=s*.35;
  float sm=fbm(p*5.+vec2(T*.05,-T*.03)+fbm(p*3.)*1.6);sm=smoothstep(.32,.85,sm);
  for(int i=0;i<12;i++){vec2 d=p-L[i].xy;float r=dot(d,d)/(L[i].z*L[i].z);c+=C[i]*L[i].w*(exp(-r*2.2)*(.03+sm*.24)+exp(-r*.6)*.012);}gl_FragColor=vec4(c,1.);}`,
    }),
  )
  sky.renderOrder = 0
  sky.frustumCulled = false
  city.add(sky)
  const sl = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: skyline, transparent: true, depthTest: false, toneMapped: false }),
  )
  sl.renderOrder = 2
  city.add(sl)

  skyline.wrapS = THREE.RepeatWrapping
  skyline.repeat.x = 3
  skyline.offset.x = 0
  /* ═════════ Sparks: every one is a formula of time ═════════ */
  const COL = ['#ffb52e', '#ff3f83', '#42e0a0', '#fff1cf', '#ff7a2e', '#5cb8ff'].map((c) => new THREE.Color(c)),
    LOOP = 5.2
  const FS = `varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;if(vA<.004||d>1.)discard;gl_FragColor=vec4(vC*(exp(-d*d*5.)*1.7+smoothstep(.35,0.,d)*1.2),vA);}`
  const pts = (uniforms, vertexShader) =>
    new THREE.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms,
      vertexShader,
      fragmentShader: FS,
    })
  const BURST = `float e=1.-exp(-t*2.6);vec2 p=o+a.xy*e;p.y-=.035*t*t*a.w;float f=clamp(1.-t/life,0.,1.);
  float tw=mix(1.,step(.35,fract(sin(a.x*91.+a.y*57.+floor(T*14.))*4375.)),smoothstep(.45,.8,t/life));vA=step(0.,t)*pow(f,.8)*tw*pow(1.-tail,1.7);`
  const shellMat = pts(
    { T: { value: 0 }, P: { value: 1 }, Q: { value: 1 } },
    `attribute vec4 a,b;attribute vec3 k;uniform float T,P,Q;varying vec3 vC;varying float vA;void main(){float tail=b.w,life=b.y,t=mod(T-b.x,${LOOP})-tail*b.z;vec2 o=position.xy;${BURST}vA*=Q*step(b.x,T);vC=mix(vec3(1.),k,smoothstep(0.,.16,t)*.94);gl_PointSize=P*a.z*(1.-tail*.55);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,0.,1.);}`,
  )
  const tapMat = pts(
    {
      T: { value: 0 },
      P: { value: 1 },
      U: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -99, 0)) },
      K: { value: COL.concat(COL.slice(0, 2)) },
    },
    `attribute vec4 a,b;uniform float T,P;uniform vec4 U[8];uniform vec3 K[8];varying vec3 vC;varying float vA;void main(){int i=int(b.x+.5);float tail=b.w,life=b.y,t=T-U[i].z-tail*b.z;vec2 o=U[i].xy;${BURST}vC=mix(vec3(1.),K[i],smoothstep(0.,.16,t)*.94);gl_PointSize=P*a.z*(1.-tail*.55);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,0.,1.);}`,
  )
  const rockMat = pts(
    { T: { value: 0 }, P: { value: 1 }, Q: { value: 1 } },
    `attribute vec4 a,b;attribute vec3 k;uniform float T,P,Q;varying vec3 vC;varying float vA;void main(){float t=mod(T-b.x+.95,${LOOP})-b.w*.2,u=clamp(t/.95,0.,1.),e=1.-(1.-u)*(1.-u);vec2 p=mix(vec2(a.x*.94,${HZ}),a.xy,e);p.x+=sin(t*38.+a.w*6.)*.0016*(.3+b.w*3.)+(a.w-.5)*.012*b.w;p.y-=b.w*b.w*.02;vA=Q*step(0.,t)*step(t,.95)*pow(1.-b.w,1.5)*(1.-u*.5)*step(.95,T);vC=mix(vec3(1.,.9,.7),vec3(1.,.55,.15),b.w);gl_PointSize=P*a.z*(1.-b.w*.6);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,0.,1.);}`,
  )
  const digMat = pts(
    { T: { value: 0 }, P: { value: 1 }, D: { value: 0 } },
    `attribute vec4 a,b;attribute vec3 k;uniform float T,P,D;varying vec3 vC;varying float vA;void main(){float t=max(0.,D-b.w*.05),e=1.-exp(-t*3.2);float w=b.x*6.28;vec2 p=position.xy+a.xy*e+vec2(sin(T*1.3+w),cos(T*1.7+w))*.0012;
  float fall=step(.86,b.y)*fract(T*.35+b.x);p.y-=fall*fall*.11;vA=step(.001,D)*pow(1.-b.w,1.6)*(1.-fall)*(.62+.38*sin(T*(5.+b.x*9.)+w*7.));vC=mix(vec3(1.),k,smoothstep(.0,.5,t)*.9);gl_PointSize=P*a.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,0.,1.);}`,
  )
  const geo = (o) => {
    const g = new THREE.BufferGeometry()
    for (const k in o) g.setAttribute(k, new THREE.Float32BufferAttribute(o[k], k === 'position' || k === 'k' ? 3 : 4))
    return g
  }
  const spray = (n, size, s, willow, tr, fn) => {
    for (let i = 0; i < n; i++) {
      const th = Math.acos(R(-1, 1)),
        ph = R(0, 6.283),
        v = size * R(0.9, 1.06),
        L = willow ? 3.4 : R(2, 2.8)
      for (let j = 0; j < tr; j++)
        fn(
          Math.sin(th) * Math.cos(ph) * v,
          Math.cos(th) * v,
          willow ? 6 : 7,
          willow ? 1.7 : 0.8,
          L,
          willow ? 0.8 : 0.42,
          j / tr,
        )
    }
  }
  const cache = {}
  function kit(A, tall) {
    const key = A.toFixed(2) + tall
    if (cache[key]) return cache[key]
    seed = 99
    const h = A / 2,
      s = tall ? 0.8 : 1,
      L = []
    const sh = (t, x, y, r, c, w) => L.push({ t, x, y, size: r * s, c: COL[c], w })
    sh(0.05, -0.78 * h, 0.5, 0.17, 0, 1)
    sh(0.3, 0.8 * h, 0.52, 0.17, 1, 1)
    sh(0.7, (tall ? 0.98 : 0.42) * h, tall ? 0.93 : 0.94, 0.13, 2)
    sh(1.1, (tall ? -0.98 : -0.72) * h, 0.86, 0.14, 5)
    sh(1.6, 0.4 * h, 0.5, 0.09, 4)
    sh(2.1, -0.36 * h, 0.52, 0.09, 2)
    sh(2.6, 0.84 * h, 0.72, 0.15, 0)
    sh(3.2, -0.86 * h, 0.68, 0.15, 1)
    sh(3.8, (tall ? 0.9 : 0.55) * h, 0.86, 0.13, 3)
    sh(4.3, -0.5 * h, 0.48, 0.1, 5)
    const P = [],
      a = [],
      b = [],
      k = []
    for (const q of L)
      spray(q.w ? 140 : 200, q.size, 1, q.w, q.w ? 52 : 20, (vx, vy, z, g, life, dt, tail) => {
        P.push(q.x, q.y, 0)
        a.push(vx, vy, z, g)
        b.push(q.t, life, dt, tail)
        k.push(q.c.r, q.c.g, q.c.b)
      })
    // the giant 2027
    const c = document.createElement('canvas')
    c.width = c.height = 900
    const x = c.getContext('2d', { willReadFrequently: true })
    x.fillStyle = '#fff'
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    x.font = `900 ${tall ? 440 : 340}px "Arial Black",Arial,sans-serif`
    ;(tall ? ['20', '27'] : ['2027']).forEach((r, i) => x.fillText(r, 450, tall ? 265 + i * 370 : 450))
    const d = x.getImageData(0, 0, 900, 900).data,
      on = (i, j) => d[(j * 900 + i) * 4 + 3] > 128,
      sc = tall ? 0.36 / 505 : 0.98 / 790,
      cy = tall ? 0.712 : 0.79,
      p2 = [],
      a2 = [],
      b2 = [],
      k2 = []
    for (let i = 6; i < 894; i += 3)
      for (let j = 6; j < 894; j += 3)
        if (on(i, j)) {
          const e = !on(i + 6, j) || !on(i - 6, j) || !on(i, j + 6) || !on(i, j - 6)
          if (e ? rnd() > 0.72 : rnd() > 0.15) continue
          const q = e ? COL[rnd() < 0.2 ? 3 : 0] : COL[rnd() < 0.25 ? 1 : 4],
            r1 = rnd(),
            r2 = rnd()
          for (let n = 0; n < 4; n++) {
            p2.push(0, cy, 0)
            a2.push((i - 450) * sc, (450 - j) * sc, e ? (tall ? 3.9 : 4.8) : tall ? 3 : 3.6, 0)
            b2.push(r1, r2, 0, n / 4)
            k2.push(q.r, q.g, q.b)
          }
        }
    const rp3 = [],
      ra = [],
      rb = [],
      rk = []
    for (const q of L)
      for (let i = 0; i < 70; i++) {
        rp3.push(0, 0, 0)
        ra.push(q.x, q.y, 5.5, rnd())
        rb.push(q.t, 0, 0, i / 70)
        rk.push(1, 1, 1)
      }
    const mk = (g, m, o) => {
      const q = new THREE.Points(g, m)
      q.frustumCulled = false
      q.renderOrder = o
      q.visible = false
      city.add(q)
      return q
    }
    return (cache[key] = {
      L,
      rock: mk(geo({ position: rp3, a: ra, b: rb, k: rk }), rockMat, 1),
      shells: mk(geo({ position: P, a, b, k }), shellMat, 1),
      dig: mk(geo({ position: p2, a: a2, b: b2, k: k2 }), digMat, 1),
    })
  }
  {
    const P = [],
      a = [],
      b = []
    for (let i = 0; i < 8; i++) {
      let n = 0,
        hx = 0,
        hy = 0
      const kind = i % 4
      spray(190, 0.17, 1, kind === 3, kind === 3 ? 40 : 18, (vx, vy, z, g, life, dt, tail) => {
        if (!tail) {
          const u = (n++ / 190) * 6.283,
            f = R(0.93, 1.05) * (n % 5 ? 1 : R(0.3, 0.9))
          ;[hx, hy] =
            kind === 1
              ? [
                  0.0105 * 16 * Math.sin(u) ** 3 * f,
                  0.0105 * (13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)) * f,
                ]
              : kind === 2
                ? [0.17 * Math.cos(u) * f, 0.075 * Math.sin(u) * f + 0.05 * Math.cos(u)]
                : [vx, vy]
        }
        P.push(0, 0, 0)
        a.push(hx, hy, z, kind === 1 ? 0.35 : g)
        b.push(i, kind === 1 ? 3 : life, dt, tail)
      })
    }
    const q = new THREE.Points(geo({ position: P, a, b }), tapMat)
    q.frustumCulled = false
    q.renderOrder = 3
    city.add(q)
  }
  /* the clock in the sky: only the digits that change fly to a new place */
  const SLOT = 300,
    N = SLOT * 8,
    cA = new Float32Array(N * 4),
    cR = new Float32Array(N * 4),
    cS = new Float32Array(N)
  for (let i = 0; i < N; i++) {
    cA.set([R(-0.6, 0.6), R(0.2, 1.2), 0, 0.75], i * 4)
    cR.set([rnd(), rnd(), rnd(), rnd()], i * 4)
    cS[i] = -9
  }
  const clockMat = pts(
    { T: { value: 0 }, P: { value: 1 }, V: { value: 1 }, Z: { value: 1 } },
    `attribute vec4 a,r;uniform float Z;attribute float s;uniform float T,P,V;varying vec3 vC;varying float vA;void main(){float e=clamp((T-s-r.z*.18)/.62,0.,1.);e=1.-pow(1.-e,3.);float m=sin(e*3.1416);vec2 p=mix(a.xy,a.zw,e)+m*vec2(r.x-.5,r.y*.7)*.12;float f=step(.84,r.w)*fract(T*.5+r.x);p.y-=f*f*.09;p.x+=sin(T*2.+r.y*20.)*.0008;
  vA=V*(1.-f)*(.6+.4*sin(T*(6.+r.x*8.)+r.y*30.));vC=mix(mix(vec3(1.,.62,.2),vec3(1.,.93,.75),r.y),vec3(1.),m);gl_PointSize=P*Z*(1.+r.z*.9+m*.8);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,0.,1.);}`,
  )
  const cg = new THREE.BufferGeometry()
  cg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3))
  cg.setAttribute('a', new THREE.BufferAttribute(cA, 4))
  cg.setAttribute('r', new THREE.BufferAttribute(cR, 4))
  cg.setAttribute('s', new THREE.BufferAttribute(cS, 1))
  const clockPts = new THREE.Points(cg, clockMat)
  clockPts.frustumCulled = false
  clockPts.renderOrder = 3
  city.add(clockPts)
  const glyph = {}
  function dots(ch) {
    if (glyph[ch]) return glyph[ch]
    const c = document.createElement('canvas')
    c.width = 200
    c.height = 200
    const x = c.getContext('2d', { willReadFrequently: true })
    x.fillStyle = '#fff'
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    x.font = '700 200px Arial,Helvetica,sans-serif'
    x.fillText(ch, 100, 106)
    const d = x.getImageData(0, 0, 200, 200).data,
      o = []
    for (let i = 0; i < 200; i += 3)
      for (let j = 0; j < 200; j += 3)
        if (d[(j * 200 + i) * 4 + 3] > 128) o.push([(i - 100 + rnd() * 3) / 145, (100 - j - rnd() * 3) / 145])
    return (glyph[ch] = o)
  }
  let shown = ''
  function setClock(text, cy, h, now) {
    const key = text + cy + h
    if (key === shown) return
    shown = key
    clockMat.uniforms.Z.value = 1.25 + h * 7
    const w = [...text].map((c) => (c === ':' ? 0.42 : 0.86)),
      W0 = w.reduce((a, b) => a + b, 0)
    let x = -W0 / 2
    const cx = w.map((q) => {
      x += q
      return x - q / 2
    })
    for (let s = 0; s < 8; s++) {
      const g = s % text.length,
        D = dots(text[g]),
        tag = (text[g] === ':' ? text[g - 1] + text[g + 1] : '') + text[g] + cx[g].toFixed(2) + cy + h
      if (setClock[s] === tag) continue
      setClock[s] = tag
      for (let i = 0; i < SLOT; i++) {
        const o = text[g] === ':' && i > 70,
          G = o ? g + (i & 1 ? 1 : -1) : g,
          E = o ? dots(text[G]) : D,
          q = E[(rnd() * E.length) | 0],
          n = s * SLOT + i
        cA[n * 4] = cA[n * 4 + 2]
        cA[n * 4 + 1] = cA[n * 4 + 3]
        cA[n * 4 + 2] = (cx[G] + q[0]) * h
        cA[n * 4 + 3] = cy + q[1] * h
        cS[n] = now
      }
    }
    cg.attributes.a.needsUpdate = cg.attributes.s.needsUpdate = true
  }
  /* water and the couples on the promenade */
  const water = new THREE.ShaderMaterial({
    depthTest: false,
    uniforms: { S: { value: null }, F: { value: crowd }, T: { value: 0 }, A: { value: 1 }, Hz: { value: HZ } },
    vertexShader: FULL,
    fragmentShader:
      NOISE +
      `varying vec2 vUv;uniform sampler2D S,F;uniform float T,A,Hz;void main(){vec2 u=vUv;vec3 c;
  if(u.y>Hz)c=texture2D(S,u).rgb;else{float d=(Hz-u.y)/Hz;vec2 w=vec2(u.x*A*9.,26.*log(1.+d*3.4));float r=n(w+vec2(T*.5,T*1.1))-.5,r2=n(w*vec2(3.1,2.4)-T*.8)-.5;c=vec3(0.);
   for(int i=0;i<12;i++){float q=(float(i)-6.+h(u*vec2(811.,977.)+T))/12.;c+=texture2D(S,vec2(u.x+(r*.034+r2*.022+q*.02)*(.25+d)/A,Hz+(Hz-u.y)*1.35+q*.2*(d+.12)+r*.05*d)).rgb;}
   c=c/12.*mix(.85,.62,d)*(1.+r*1.1)+vec3(.004,.01,.03);}
  float fh=.2,fw=fh*2600./420.;vec2 f=vec2(fract((u.x-.5)*A/fw+.5),u.y/fh);if(f.y<1.){vec4 k=texture2D(F,f);c=mix(c,k.rgb,k.a);}
  gl_FragColor=vec4(c,1.);}`,
  })
  const waterScene = new THREE.Scene()
  {
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), water)
    q.frustumCulled = false
    waterScene.add(q)
  }

  const pair = () => [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType })),
    RTW = pair(),
    RTM = pair(),
    RTF = pair()
  function drawCity(rt, w, h, o) {
    const A = w / h,
      K = kit(A, o.tall)
    w |= 0
    h |= 0
    if (rt[0].width !== w || rt[0].height !== h) rt.forEach((r) => r.setSize(w, h))
    flat.left = -A / 2
    flat.right = A / 2
    flat.updateProjectionMatrix()
    const sw = 1.3,
      sh = (sw * H) / W
    sl.scale.set(sw * 3, sh, 1)
    sl.position.set((0.5 - 1250 / W) * sw, HZ + sh / 2, 0)
    for (const k in cache) {
      cache[k].shells.visible = cache[k].rock.visible = cache[k] === K && o.Q > 0
      cache[k].dig.visible = cache[k] === K && o.D > 0
    }
    clockPts.visible = o.clock > 0
    const su = sky.material.uniforms
    su.A.value = A
    su.T.value = o.T
    for (let i = 0; i < 12; i++) {
      const q = K.L[i]
      if (q) {
        const e = (o.T - q.t) % LOOP
        su.L.value[i].set(q.x, q.y, q.size * 1.5, e < 0 || !o.Q ? 0 : Math.exp(-e * 0.9) * 1.3 * o.Q)
        su.C.value[i].setFromColor(q.c)
      } else {
        const u = tapMat.uniforms.U.value[(lastTap - (i - 10)) & 7],
          e = o.T - u.z
        su.L.value[i].set(u.x, u.y, 0.26, e < 0 ? 0 : Math.exp(-e * 1.1) * 1.5)
        su.C.value[i].setFromColor(COL[((lastTap - (i - 10)) & 7) % 6])
      }
    }
    for (const m of [rockMat, shellMat, tapMat, digMat, clockMat]) {
      m.uniforms.T.value = o.T
      m.uniforms.P.value = (h / 900) * o.px
    }
    shellMat.uniforms.Q.value = rockMat.uniforms.Q.value = o.Q
    digMat.uniforms.D.value = o.D
    clockMat.uniforms.V.value = o.clock
    water.uniforms.S.value = rt[0].texture
    water.uniforms.T.value = o.T
    water.uniforms.A.value = A
    const tm = gl.toneMapping
    gl.toneMapping = THREE.NoToneMapping
    gl.setRenderTarget(rt[0])
    gl.render(city, flat)
    gl.setRenderTarget(rt[1])
    gl.render(waterScene, flat)
    gl.setRenderTarget(null)
    gl.toneMapping = tm
    return rt[1].texture
  }
  const cityView = new THREE.Scene(),
    cv = new THREE.ShaderMaterial({
      depthTest: false,
      uniforms: { S: { value: null } },
      vertexShader: FULL,
      fragmentShader:
        'varying vec2 vUv;uniform sampler2D S;void main(){gl_FragColor=vec4(texture2D(S,vUv).rgb*1.15,1.);}',
    })
  {
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), cv)
    q.frustumCulled = false
    cityView.add(q)
  }
  /* ═════════ The rented room ═════════ */
  const room = new THREE.Scene()
  room.background = new THREE.Color('#04070f')
  const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.75, ...o })
  const put = (g, m, x = 0, y = 0, z = 0, p = room) => {
    const o = new THREE.Mesh(g, m)
    o.position.set(x, y, z)
    o.castShadow = o.receiveShadow = true
    p.add(o)
    return o
  }
  const box = (w, h, d, r = 0.006) => new RoundedBoxGeometry(w, h, d, 3, r)
  const plaster = canvasTex(512, 512, (x, w) => {
    x.fillStyle = '#fff'
    x.fillRect(0, 0, w, w)
    for (let i = 0; i < 2600; i++) {
      x.fillStyle = rnd() < 0.5 ? '#0000000a' : '#ffffff18'
      x.beginPath()
      x.arc(rnd() * w, rnd() * w, R(2, 26), 0, 7)
      x.fill()
    }
  })
  plaster.wrapS = plaster.wrapT = THREE.RepeatWrapping
  plaster.repeat.set(3, 2)
  const mint = mat('#5fae9f', { map: plaster, bumpMap: plaster, bumpScale: 1.2, roughness: 0.9 }),
    band = mat('#1f6a6c', { roughness: 0.45, clearcoat: 0.3 })
  const WX = 0.12,
    WY = 1.86,
    WW = 1.12,
    WH = 0.92 // window
  put(box(3, 3.4, 0.1), mint, WX - WW / 2 - 1.5, 1.7, -0.8)
  put(box(3, 3.4, 0.1), mint, WX + WW / 2 + 1.5, 1.7, -0.8)
  put(box(WW, WY - WH / 2, 0.1), mint, WX, (WY - WH / 2) / 2, -0.8)
  put(box(WW, 1.4, 0.1), mint, WX, WY + WH / 2 + 0.7, -0.8)
  put(box(7, 0.98, 0.02), band, 0, 0.49, -0.745)
  put(box(7, 0.02, 0.03), mat('#12474b'), 0, 0.985, -0.742)
  put(box(0.1, 3.4, 7), mint, -2.1, 1.7, 2.4)
  put(box(0.1, 3.4, 7), mint, 2.4, 1.7, 2.4)
  const tiles = canvasTex(512, 512, (x, w) => {
    x.fillStyle = '#d9c9a3'
    x.fillRect(0, 0, w, w)
    const h = w / 2
    for (const [i, j] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ]) {
      x.save()
      x.translate(i * h + h / 2, j * h + h / 2)
      x.fillStyle = '#8c2f28'
      for (let k = 0; k < 4; k++) {
        x.rotate(Math.PI / 2)
        x.beginPath()
        x.moveTo(0, 0)
        x.quadraticCurveTo(h * 0.3, -h * 0.06, h * 0.42, -h * 0.42)
        x.quadraticCurveTo(h * 0.06, -h * 0.3, 0, 0)
        x.fill()
      }
      x.fillStyle = '#1d5a5e'
      x.beginPath()
      x.arc(0, 0, h * 0.1, 0, 7)
      x.fill()
      x.strokeStyle = '#1d5a5e'
      x.lineWidth = 7
      x.strokeRect(-h / 2, -h / 2, h, h)
      x.restore()
    }
  })
  tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping
  tiles.repeat.set(9, 9)
  {
    const f = put(
      new THREE.PlaneGeometry(5, 7),
      mat('#9a9a98', { map: tiles, roughness: 0.28, clearcoat: 0.6, clearcoatRoughness: 0.25 }),
      0,
      0,
      2.5,
    )
    f.rotation.x = -Math.PI / 2
  }
  // window: blurred city behind wet glass
  const glass = new THREE.ShaderMaterial({
    uniforms: {
      S: { value: null },
      B: { value: 0 },
      E: { value: 1.6 },
      F: { value: 1 },
      M: { value: null },
      O: { value: V(0.5, 0.5, 0) },
      W: { value: [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)] },
      WC: { value: [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)] },
      T: { value: 0 },
      G: { value: V(0, 0, 0) },
    },
    vertexShader:
      'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      NOISE +
      `varying vec2 vUv;uniform sampler2D S;uniform float T,B,E,F;uniform sampler2D M;uniform vec3 O,W[3],WC[3];uniform vec3 G;
  vec3 drops(vec2 u,float s,float dens,float sp){u*=vec2(s*1.25,s);float col=floor(u.x);u.y+=T*sp*(.4+h(vec2(col,3.)))+h(vec2(col,9.))*9.;vec2 i=floor(u),f=fract(u)-.5;float r=h(i+s);if(r>dens)return vec3(0.);vec2 o=(vec2(h(i+1.3),h(i+4.7))-.5)*.5;vec2 d=(f-o)*vec2(1.,.8);float R=.09+.17*h(i+8.);float m=smoothstep(R,R*.72,length(d));return vec3(d/R*m,m);}
  void main(){vec3 a=drops(vUv,9.,.26-.12*F,.22),b=drops(vUv+.37,19.,.5-.34*F,.05),c=drops(vUv+.71,42.,.55-.33*F,0.);vec3 d=a.z>0.?a:b.z>0.?b:c;
  vec2 u=vUv;float tr=smoothstep(.5,.75,fbm(vec2(vUv.x*34.,vUv.y*2.4+T*.12)));u.x+=tr*.012;if(d.z>0.)u-=d.xy*.17*d.z;
  float fg=F*(1.-texture2D(M,vUv).r)*smoothstep(O.z-.22,O.z+.02,distance(vUv,O.xy)+step(O.z,.0001))*(1.-d.z*.55);float j=h(vUv*900.)*6.28;vec3 k=vec3(0.);for(int i=0;i<14;i++){float a=float(i)*2.4+j,q=sqrt((float(i)+.5)/14.)*(B*(1.-d.z)+fg*.05);k+=texture2D(S,clamp(u+vec2(cos(a)*.82,sin(a))*q,.002,.998)).rgb;}k*=E/14.;vec3 gl=vec3(0.);for(int i=0;i<3;i++){vec2 q=(vUv-W[i].xy)*vec2(1.22,1.);gl+=WC[i]*W[i].z*(exp(-dot(q,q)*70.)*.75+exp(-dot(q,q)*14.)*.22);}k=mix(k,vec3(.045,.095,.19)*(.5+.9*fbm(vUv*vec2(5.,4.)+3.))+k*.8+gl*.9,fg*.95);k*=1.-tr*.18;k+=d.z*(.22*smoothstep(.55,.95,dot(normalize(d.xy+1e-4),vec2(-.6,.75))*length(d.xy)));k+=G;gl_FragColor=vec4(k,1.);}`,
  })
  {
    const g = put(new THREE.PlaneGeometry(WW, WH), glass, WX, WY, -0.79)
    g.castShadow = false
    const wood = mat('#6a3a20', { roughness: 0.9, specularIntensity: 0.25 })
    for (const s of [-1, 1]) {
      put(box(0.05, WH + 0.1, 0.09), wood, WX + (s * WW) / 2, WY, -0.74)
      put(box(WW + 0.1, 0.05, 0.09), wood, WX, WY + (s * WH) / 2, -0.74)
    }
    put(box(WW + 0.2, 0.035, 0.17), wood, WX, WY - WH / 2 - 0.04, -0.7)
  }
  // desk
  const wood2 = mat('#8d5630', { roughness: 0.42, clearcoat: 0.35 })
  put(box(1.9, 0.035, 0.62), wood2, 0.05, 0.74, -0.4)
  for (const s of [-0.85, 0.95]) put(box(0.05, 0.73, 0.05), wood2, s, 0.365, -0.15)
  // screen that shows the city
  const scr = new THREE.MeshBasicMaterial({ color: '#dfe9ff', toneMapped: true })
  const SX = 0.13,
    SY = 1.06,
    SW = 0.72,
    SH = 0.405
  {
    const b = mat('#15181f', { roughness: 0.35 })
    put(box(SW + 0.025, SH + 0.03, 0.025), b, SX, SY, -0.52)
    const s = put(new THREE.PlaneGeometry(SW, SH), scr, SX, SY + 0.003, -0.506)
    s.castShadow = s.receiveShadow = false
    put(box(0.05, 0.16, 0.03), b, SX, 0.82, -0.54)
    put(box(0.24, 0.012, 0.16), b, SX, 0.763, -0.5)
  }
  const idle = canvasTex(1440, 810, (x, w, h) => {
    x.fillStyle = '#22386a'
    x.fillRect(0, 0, w, h)
    x.fillStyle = '#0a1122'
    x.fillRect(0, 0, w, 70)
    x.fillStyle = '#e9f0fb'
    x.font = '600 34px "Kantumruy Pro"'
    x.fillText('គេ', 60, 48)
    x.fillStyle = '#7e8ba6'
    x.fillText('Active 2h ago', 130, 48)
    const b = (t, y) => {
      x.font = '600 74px "Kantumruy Pro"'
      const m = x.measureText(t).width + 76
      x.fillStyle = '#2f6bff'
      x.beginPath()
      x.roundRect(w - m - 50, y, m, 132, 66)
      x.fill()
      x.fillStyle = '#fff'
      x.fillText(t, w - m - 12, y + 90)
    }
    b('សួស្តីឆ្នាំថ្មី', 110)
    b('ឆ្នាំនេះទៅលេងណា?', 275)
    b('អាឡូ?', 440)
    x.fillStyle = '#9aa8c4'
    x.font = '600 60px "Kantumruy Pro"'
    x.textAlign = 'right'
    x.fillText('Seen 20:00', w - 56, 665)
  })
  // plastic chair
  const plastic = mat('#c81f1c', { roughness: 0.33, clearcoat: 0.5, clearcoatRoughness: 0.3, side: THREE.DoubleSide })
  function chair(x, z, ry) {
    const g = new THREE.Group()
    g.position.set(x, 0, z)
    g.rotation.y = ry
    room.add(g)
    const s = new THREE.Shape()
    s.moveTo(-0.2, 0)
    s.lineTo(0.2, 0)
    s.quadraticCurveTo(0.215, 0.25, 0.2, 0.37)
    s.quadraticCurveTo(0.17, 0.44, 0, 0.445)
    s.quadraticCurveTo(-0.17, 0.44, -0.2, 0.37)
    s.quadraticCurveTo(-0.215, 0.25, -0.2, 0)
    for (let i = -2; i <= 2; i++) {
      const h = new THREE.Path(),
        c = i * 0.066,
        w = 0.013,
        t = 0.35 - Math.abs(i) * 0.012
      h.moveTo(c - w, 0.09)
      h.lineTo(c - w, t)
      h.absarc(c, t, w, Math.PI, 0, true)
      h.lineTo(c + w, 0.09)
      h.absarc(c, 0.09, w, 0, Math.PI, true)
      s.holes.push(h)
    }
    const e = new TessellateModifier(0.035, 8).modify(
        new THREE.ExtrudeGeometry(s, {
          depth: 0.012,
          bevelSize: 0.005,
          bevelThickness: 0.005,
          bevelSegments: 3,
          curveSegments: 14,
        }),
      ),
      p = e.attributes.position
    for (let i = 0; i < p.count; i++) {
      const X = p.getX(i),
        Y = p.getY(i)
      p.setZ(i, p.getZ(i) - X * X * 1.5 + Y * 0.24)
    }
    put(toCreasedNormals(e, 0.7), plastic, 0, 0.44, 0.19, g)
    put(box(0.45, 0.03, 0.43, 0.014), plastic, 0, 0.43, 0, g)
    put(box(0.42, 0.05, 0.4, 0.02), plastic, 0, 0.405, 0, g)
    for (const a of [-1, 1]) {
      for (const b of [-1, 1]) {
        const l = put(new THREE.CylinderGeometry(0.026, 0.017, 0.42, 14), plastic, a * 0.2, 0.205, b * 0.18, g)
        l.rotation.set(b * 0.09, 0, -a * -0.09)
      }
      const c = new THREE.CatmullRomCurve3([
        V(a * 0.2, 0.68, 0.25),
        V(a * 0.245, 0.665, 0.12),
        V(a * 0.25, 0.655, -0.05),
        V(a * 0.24, 0.61, -0.15),
        V(a * 0.215, 0.43, -0.17),
      ])
      const m = put(new THREE.TubeGeometry(c, 30, 0.019, 12), plastic, 0, 0, 0, g)
      for (const q of [c.getPoint(0), c.getPoint(1)])
        put(new THREE.SphereGeometry(0.0195, 16, 12), plastic, q.x, q.y, q.z, g)
    }
    return g
  }
  const CX = 0.5,
    DX = -0.3
  const c1 = chair(DX, 0.3, 0.08),
    c2 = chair(CX, 0.38, -0.3)

  /* ═════════ The developer ═════════ */
  const krama = canvasTex(256, 256, (x, w) => {
    x.fillStyle = '#f6eee2'
    x.fillRect(0, 0, w, w)
    x.fillStyle = '#b3161bcc'
    for (let i = 0; i < 8; i += 2) {
      x.fillRect(i * 32, 0, 32, w)
      x.fillRect(0, i * 32, w, 32)
    }
  })
  krama.wrapS = krama.wrapT = THREE.RepeatWrapping
  const weave = canvasTex(256, 256, (x, w) => {
    x.fillStyle = '#888'
    x.fillRect(0, 0, w, w)
    for (let i = 0; i < w; i += 4) {
      x.fillStyle = i % 8 ? '#6e6e6e' : '#a2a2a2'
      x.fillRect(i, 0, 2, w)
    }
    for (let i = 0; i < 900; i++) {
      x.fillStyle = rnd() < 0.5 ? '#0002' : '#fff2'
      x.fillRect(rnd() * w, rnd() * w, 3, 8)
    }
  })
  weave.wrapS = weave.wrapT = THREE.RepeatWrapping
  weave.repeat.set(7, 7)
  const cloth = mat('#b9b2a4', {
      roughness: 0.96,
      bumpMap: weave,
      bumpScale: 0.8,
      sheen: 0.7,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color('#fff1da'),
    }),
    skin = mat('#c08a60', { roughness: 0.55, sheen: 0.4, sheenColor: new THREE.Color('#ff9a7a') }),
    hair = mat('#15100f', { roughness: 0.42, sheen: 1, sheenRoughness: 0.3, sheenColor: new THREE.Color('#5d7198') }),
    dark = mat('#141418', { roughness: 0.3, clearcoat: 0.6 })
  const dev = new THREE.Group()
  dev.position.set(DX, 0, 0.18)
  room.add(dev)
  const tube = (p, r, m, g, seg = 30, taper) => {
    const c = new THREE.CatmullRomCurve3(p.map((a) => V(...a))),
      q = new THREE.TubeGeometry(c, seg, r, 14)
    if (taper) {
      const P = q.attributes.position,
        v = V(0, 0, 0)
      for (let i = 0; i <= seg; i++) {
        const o = c.getPointAt(i / seg),
          k = taper(i / seg)
        for (let j = 0; j <= 14; j++) {
          const n = i * 15 + j
          v.fromBufferAttribute(P, n).sub(o).multiplyScalar(k).add(o)
          P.setXYZ(n, v.x, v.y, v.z)
        }
      }
      q.computeVertexNormals()
    }
    return put(q, m, 0, 0, 0, g)
  }
  const torso = new THREE.Group()
  dev.add(torso)
  {
    const pr = [
        [0, 0.44],
        [0.165, 0.44],
        [0.182, 0.5],
        [0.17, 0.62],
        [0.182, 0.76],
        [0.19, 0.86],
        [0.16, 0.94],
        [0.095, 0.985],
        [0.06, 1.0],
        [0, 1],
      ].map((a) => new THREE.Vector2(...a)),
      sp = new THREE.SplineCurve(pr).getPoints(80)
    sp.forEach((q) => (q.x = Math.max(0, q.x)))
    const b = new THREE.LatheGeometry(sp, 72),
      p = b.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        f =
          (Math.sin(y * 38 + x * 22) * 0.5 + Math.sin(y * 71 - x * 41 + 1) * 0.3) *
          Math.max(0, 1 - Math.abs(y - 0.62) * 2.6)
      p.setXYZ(i, x * (1.08 + 0.06 * ss0(y)), y, z * 0.7 + f * 0.007 * Math.sign(z) - Math.max(0, y - 0.58) * 0.24)
    }
    b.computeVertexNormals()
    put(b, cloth, 0, 0, 0, torso)
    for (const a of [-1, 1]) {
      tube(
        [
          [a * 0.155, 0.905, -0.075],
          [a * 0.235, 0.82, -0.085],
          [a * 0.262, 0.715, -0.15],
          [a * 0.2, 0.755, -0.31],
          [a * 0.105, 0.79, -0.43],
        ],
        0.057,
        cloth,
        torso,
        44,
        (t) => 1 + 0.1 * Math.sin(t * 34) * (t > 0.3 && t < 0.62 ? 1 : 0.35) - 0.12 * t,
      )
      put(new THREE.SphereGeometry(0.062, 24, 18), cloth, a * 0.155, 0.9, -0.075, torso)
      const k = put(new THREE.TorusGeometry(0.044, 0.012, 10, 24), cloth, a * 0.112, 0.788, -0.42, torso)
      k.rotation.set(0.2, a * 0.7, 0)
      const h = put(new THREE.SphereGeometry(0.037, 20, 16), skin, a * 0.085, 0.79, -0.47, torso)
      h.scale.set(1, 0.62, 1.25)
      for (let j = 0; j < 4; j++)
        put(
          new THREE.CapsuleGeometry(0.0085, 0.03, 4, 8),
          skin,
          a * 0.085 + (j - 1.5) * 0.017,
          0.782,
          -0.515,
          torso,
        ).rotation.x = 1.35
    }
    // hood, then the krama around the neck
    const hd = put(new THREE.TorusGeometry(0.098, 0.04, 20, 48), cloth, 0, 0.95, -0.02, torso)
    hd.rotation.x = 1.2
    hd.scale.set(1.1, 1.12, 1)
    const hb = put(new THREE.SphereGeometry(0.088, 30, 20), cloth, 0, 0.905, 0.05, torso)
    hb.scale.set(1.12, 0.72, 0.55)
    const km = new THREE.MeshPhysicalMaterial({ map: krama, roughness: 0.95, sheen: 0.5 })
    krama.repeat.set(6, 1.4)
    for (const [y, r, t, rx] of [
      [1.005, 0.078, 0.03, 1.42],
      [1.035, 0.07, 0.026, 1.72],
    ]) {
      const q = put(new THREE.TorusGeometry(r, t, 18, 48), km, 0, y, -0.045, torso)
      q.rotation.x = rx
      q.scale.set(1.12, 1.08, 1)
    }
    const tail = new THREE.PlaneGeometry(0.085, 0.2, 8, 14),
      tp = tail.attributes.position
    for (let i = 0; i < tp.count; i++) {
      const X = tp.getX(i),
        Y = tp.getY(i)
      tp.setZ(i, Math.sin(X * 75) * 0.007 + Math.sin(Y * 18) * 0.01)
    }
    tail.computeVertexNormals()
    const kt = new THREE.MeshPhysicalMaterial({ map: krama.clone(), roughness: 0.95, side: THREE.DoubleSide })
    kt.map.repeat.set(0.55, 1.3)
    const t = put(tail, kt, 0.05, 0.915, 0.128, torso)
    t.rotation.set(-0.16, 0.1, 0.1)
    const lg = mat('#232a3c', { roughness: 0.95 })
    for (const a of [-1, 1])
      tube(
        [
          [a * 0.09, 0.49, -0.02],
          [a * 0.11, 0.5, -0.25],
          [a * 0.11, 0.46, -0.36],
          [a * 0.1, 0.25, -0.36],
          [a * 0.1, 0.05, -0.33],
        ],
        0.066,
        lg,
        dev,
      )
  }
  function ss0(y) {
    return Math.min(1, Math.max(0, (y - 0.7) / 0.2))
  }
  const head = new THREE.Group()
  head.position.set(0, 1.02, -0.06)
  head.scale.setScalar(1.16)
  torso.add(head)
  const face = new THREE.Group()
  head.add(face)
  {
    put(new THREE.CylinderGeometry(0.042, 0.05, 0.1, 20), skin, 0, 0.03, 0.005, head)
    const g = new THREE.SphereGeometry(0.1, 56, 44),
      p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      let X = p.getX(i),
        Y = p.getY(i),
        Z = p.getZ(i)
      const lo = Math.max(0, -Y / 0.1),
        fr = Math.max(0, -Z / 0.1)
      X *= 0.9 * (1 - lo * lo * 0.3)
      Y *= 1.08 + fr * lo * 0.12
      Z *= Z < 0 ? 0.94 : 1
      X *= 1 + 0.05 * Math.exp(-((Y + 0.028) ** 2) / 0.0006) * fr
      p.setXYZ(i, X, Y, Z)
    }
    g.computeVertexNormals()
    put(g, skin, 0, 0.15, -0.008, face)
    const wh = mat('#fbf7f0', { roughness: 0.15, clearcoat: 1 }),
      ir = mat('#2a1710', { roughness: 0.08, clearcoat: 1 }),
      hl = new THREE.MeshBasicMaterial({ color: '#fff' }),
      lip = mat('#a5604c', { roughness: 0.5 }),
      bl = mat('#e0785f', { transparent: true, opacity: 0.22, roughness: 1 })
    for (const a of [-1, 1]) {
      const e = put(new THREE.SphereGeometry(0.0185, 24, 18), wh, a * 0.036, 0.148, -0.083, face)
      e.scale.set(1, 0.92, 0.55)
      const q = put(new THREE.SphereGeometry(0.0112, 20, 16), ir, a * 0.036 - 0.002, 0.1455, -0.0905, face)
      q.scale.z = 0.45
      put(new THREE.SphereGeometry(0.003, 10, 8), hl, a * 0.036 + 0.003, 0.1505, -0.0962, face).castShadow = false
      const l = put(new THREE.SphereGeometry(0.0205, 24, 14, 0, 6.3, 0, 1.35), skin, a * 0.036, 0.149, -0.0835, face)
      l.scale.z = 0.62
      l.rotation.set(-0.12, 0, a * -0.2)
      const b = put(new THREE.CapsuleGeometry(0.0042, 0.027, 6, 10), hair, a * 0.038, 0.181, -0.0885, face)
      b.rotation.z = Math.PI / 2 + a * -0.36
      put(new THREE.SphereGeometry(0.014, 16, 12), bl, a * 0.052, 0.117, -0.0745, face).scale.set(1.1, 0.7, 0.1)
      const o = put(new THREE.TorusGeometry(0.0285, 0.0028, 12, 44), dark, a * 0.036, 0.147, -0.1, face)
      o.rotation.y = a * 0.12
      tube(
        [
          [a * 0.064, 0.151, -0.095],
          [a * 0.09, 0.155, -0.05],
          [a * 0.097, 0.152, 0.0],
        ],
        0.0026,
        dark,
        face,
        12,
      )
      const er = put(new THREE.SphereGeometry(0.024, 20, 16), skin, a * 0.092, 0.143, 0.004, face)
      er.scale.set(0.42, 1.05, 0.72)
      er.rotation.y = a * 0.35
      put(new THREE.SphereGeometry(0.013, 14, 12), mat('#a06a48'), a * 0.0985, 0.143, -0.001, face).scale.set(
        0.3,
        1,
        0.6,
      )
    }
    tube(
      [
        [-0.009, 0.151, -0.103],
        [0, 0.154, -0.106],
        [0.009, 0.151, -0.103],
      ],
      0.0026,
      dark,
      face,
      8,
    )
    const n = put(new THREE.SphereGeometry(0.0115, 18, 14), skin, 0, 0.122, -0.099, face)
    n.scale.set(1, 0.85, 0.85)
    put(new THREE.CapsuleGeometry(0.0065, 0.025, 6, 10), skin, 0, 0.139, -0.0955, face).rotation.x = 0.16
    tube(
      [
        [-0.0165, 0.0875, -0.0865],
        [-0.006, 0.0935, -0.093],
        [0.006, 0.0935, -0.093],
        [0.0165, 0.0875, -0.0865],
      ],
      0.0027,
      lip,
      face,
      14,
    )
  }
  const tear = put(
    new THREE.SphereGeometry(0.006, 16, 14),
    new THREE.MeshPhysicalMaterial({
      color: '#bfe6ff',
      roughness: 0.05,
      clearcoat: 1,
      transparent: true,
      opacity: 0.85,
      emissive: '#3a86c8',
      emissiveIntensity: 0.35,
    }),
    0.04,
    0.12,
    -0.092,
    face,
  )
  tear.scale.y = 1.45
  /* hair: 210 tapered locks that grow from one whorl */
  {
    const G = [],
      lock = (az, p0, p1, tw, r, lift) => {
        const P = []
        for (let i = 0; i < 5; i++) {
          const t = i / 4,
            po = p0 + (p1 - p0) * t,
            a = az + tw * t,
            k = 0.106 + lift * Math.sin(t * 2.6) + 0.004 * t
          P.push(
            V(
              Math.sin(po) * Math.sin(a) * k * 0.96,
              Math.cos(po) * k * 1.1 + 0.156,
              Math.sin(po) * Math.cos(a) * k + 0.004,
            ),
          )
        }
        const c = new THREE.CatmullRomCurve3(P),
          q = new THREE.TubeGeometry(c, 9, r, 6),
          A = q.attributes.position,
          v = V(0, 0, 0)
        for (let i = 0; i <= 9; i++) {
          const o = c.getPointAt(i / 9),
            t = i / 9,
            k = (0.55 + t * 1.1) * Math.pow(1 - t, 0.55) + 0.02
          for (let j = 0; j < 7; j++) {
            const n = i * 7 + j
            v.fromBufferAttribute(A, n).sub(o).multiplyScalar(k).add(o)
            A.setXYZ(n, v.x, v.y, v.z)
          }
        }
        q.computeVertexNormals()
        G.push(q)
      }
    for (let i = 0; i < 210; i++) {
      const az = R(-Math.PI, Math.PI),
        front = Math.cos(az) < -0.45,
        side = Math.abs(Math.sin(az)) > 0.72 && !front,
        lay = rnd()
      const end = front ? R(0.95, 1.2) : side ? R(1.2, 1.42) : R(1.75, 2.08)
      lock(
        az,
        R(0.05, 0.5) + lay * 0.45,
        end * (1 - lay * 0.12),
        front ? R(0.35, 0.75) : R(-0.1, 0.45),
        R(0.0125, 0.019),
        R(0.004, 0.016) + (front ? 0.012 : 0),
      )
    }
    const cap = new THREE.SphereGeometry(0.1035, 40, 30, 0, 6.3, 0, 1.75)
    const m = put(mergeGeometries(G), hair, 0, 0, 0, head)
    m.castShadow = true
    const c = put(cap, hair, 0, 0.154, 0.012, head)
    c.scale.set(0.95, 1.08, 0.98)
    c.rotation.x = 0.42
  }
  {
    const w = new THREE.MeshLambertMaterial({ color: '#57524d' }),
      rd = new THREE.MeshLambertMaterial({ color: '#7a1512' }),
      pad = new THREE.MeshLambertMaterial({ color: '#1b1a1c' })
    const t = put(new THREE.TorusGeometry(0.124, 0.0085, 14, 60, Math.PI), w, 0, 0.16, 0.012, head)
    t.scale.y = 1.18
    const t2 = put(new THREE.TorusGeometry(0.118, 0.0095, 12, 50, 1.7), pad, 0, 0.166, 0.012, head)
    t2.rotation.z = 0.72
    t2.scale.y = 1.16
    for (const a of [-1, 1]) {
      const cup = (r, h, m, X) => {
        const c = put(new THREE.CylinderGeometry(r, r * 0.94, h, 34), m, a * X, 0.143, 0.01, head)
        c.rotation.z = (a * -Math.PI) / 2
        return c
      }
      cup(0.037, 0.02, pad, 0.104)
      cup(0.04, 0.022, w, 0.12)
      cup(0.026, 0.004, rd, 0.133)
    }
  }
  /* ═════════ The cat, with real fur ═════════ */
  const lids = [],
    cat = new THREE.Group()
  cat.position.set(CX - 0.005, 0.86, 0.5)
  cat.rotation.y = -0.12
  room.add(cat)
  const ctail = new THREE.Group()
  function fur(g, col, len, dens, par, pos, scl, rot, n = 15) {
    const out = new THREE.Group()
    out.position.set(...pos)
    out.scale.set(...scl)
    if (rot) out.rotation.set(...rot)
    par.add(out)
    for (let i = 0; i < n; i++) {
      const L = i / (n - 1),
        m = new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.95 })
      m.onBeforeCompile = (s) => {
        s.uniforms.L = { value: L }
        s.vertexShader =
          'uniform float L;varying vec3 vO;\n' +
          s.vertexShader.replace(
            '#include <begin_vertex>',
            `vec3 transformed=position+normal*L*${len.toFixed(4)};transformed.y-=L*L*${(len * 0.45).toFixed(4)};vO=normalize(position);`,
          )
        s.fragmentShader =
          'uniform float L;varying vec3 vO;float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n' +
          s.fragmentShader.replace(
            '#include <color_fragment>',
            `vec3 o=normalize(vO),q=abs(o);vec2 u=q.x>q.y&&q.x>q.z?o.yz/q.x:q.y>q.z?o.xz/q.y+3.:o.xy/q.z+7.;vec2 g=u*${dens.toFixed(1)},c=floor(g);float r=hh(c);if(L>0.&&(r<L||length(fract(g)-.5)>.62*(1.-L/r)+.1))discard;vec3 k;${col}diffuseColor.rgb=k*mix(.42,1.12,L)*(.86+.28*hh(c+9.));`,
          )
      }
      m.customProgramCacheKey = () => 'fur' + col + len + dens
      const e = new THREE.Mesh(g, m)
      e.castShadow = i === 0
      e.receiveShadow = true
      out.add(e)
    }
    return out
  }
  const OR = 'k=vec3(.86,.40,.09);',
    WHT = 'vec3(.98,.93,.85)',
    DK = 'vec3(.50,.18,.03)'
  {
    const st = mat('#c9641c'),
      blk = mat('#0d0908', { roughness: 0.05, clearcoat: 1 }),
      hl = new THREE.MeshBasicMaterial({ color: '#fff' }),
      pink = mat('#e48b86', { roughness: 0.5 })
    fur(
      new THREE.SphereGeometry(0.1, 56, 40),
      OR +
        `float s=smoothstep(.25,.6,sin(o.x*17.+1.57))*smoothstep(.45,.62,o.y)*smoothstep(-.5,.1,o.z);s=max(s,smoothstep(.3,.6,sin(o.y*19.))*smoothstep(.62,.8,abs(o.x)));k=mix(k,${DK},s*.85);k=mix(k,${WHT},1.-smoothstep(.34,.52,distance(o,normalize(vec3(0.,-.42,.9)))));`,
      0.017,
      34,
      cat,
      [0, 0.115, 0],
      [1.15, 0.95, 0.95],
    )
    fur(
      new THREE.SphereGeometry(0.11, 40, 30),
      OR + `k=mix(k,${DK},smoothstep(.3,.7,sin(o.y*16.))*.8*step(o.z,.45));k=mix(k,${WHT},smoothstep(.55,.8,o.z));`,
      0.017,
      30,
      cat,
      [0, -0.06, -0.075],
      [1.02, 1.45, 0.95],
    )
    for (const a of [-1, 1]) {
      fur(
        new THREE.ConeGeometry(0.042, 0.085, 28, 6),
        OR,
        0.008,
        22,
        cat,
        [a * 0.072, 0.212, -0.005],
        [1, 1, 0.5],
        [0.1, a * 0.25, -a * 0.3],
        8,
      )
      const i = put(new THREE.ConeGeometry(0.024, 0.055, 20), pink, a * 0.071, 0.206, 0.018, cat)
      i.rotation.set(0.1, a * 0.25, -a * 0.3)
      i.scale.z = 0.35
      const m = put(
        new THREE.SphereGeometry(0.027, 24, 18),
        mat('#fbefdc', { roughness: 0.9 }),
        a * 0.019,
        0.081,
        0.094,
        cat,
      )
      m.scale.set(1, 0.78, 0.7)
      const eye = put(
        new THREE.SphereGeometry(0.029, 32, 24),
        mat('#e9b93a', { roughness: 0.06, clearcoat: 1, emissive: '#7a5a10', emissiveIntensity: 0.5 }),
        a * 0.047,
        0.129,
        0.079,
        cat,
      )
      eye.scale.set(1, 0.98, 0.62)
      const p = put(new THREE.SphereGeometry(0.0185, 24, 18), blk, a * 0.0455, 0.1265, 0.0895, cat)
      p.scale.set(0.62, 1, 0.5)
      put(new THREE.SphereGeometry(0.0052, 12, 10), hl, a * 0.0455 + 0.007, 0.136, 0.0985, cat).castShadow = false
      put(new THREE.SphereGeometry(0.0025, 10, 8), hl, a * 0.0455 - 0.005, 0.121, 0.0995, cat).castShadow = false
      const rim = put(new THREE.TorusGeometry(0.0285, 0.0026, 10, 36), blk, a * 0.047, 0.129, 0.081, cat)
      rim.rotation.y = a * 0.2
      const lid = (lids[lids.length] = put(
        new THREE.SphereGeometry(0.0312, 28, 16, 0, 6.3, 0, 1.42),
        st,
        a * 0.047,
        0.1295,
        0.0795,
        cat,
      ))
      lid.scale.z = 0.66
      lid.rotation.set(0.16, 0, a * 0.13)
      const pw = fur(
        new THREE.SphereGeometry(0.036, 28, 20),
        `k=${WHT};`,
        0.007,
        20,
        cat,
        [a * 0.072, 0.008, 0.058],
        [1, 0.75, 1.2],
        null,
        8,
      )
      for (let j = -1; j < 2; j++)
        tube(
          [
            [a * 0.072 + j * 0.0125, 0.02, 0.1],
            [a * 0.072 + j * 0.0135, 0.003, 0.104],
          ],
          0.0016,
          mat('#b98a70'),
          cat,
          4,
        )
      for (let j = -1; j < 2; j++) {
        const q = tube(
          [
            [a * 0.03, 0.084 + j * 0.006, 0.108],
            [a * 0.085, 0.09 + j * 0.013, 0.118],
            [a * 0.148, 0.082 + j * 0.026, 0.095],
          ],
          0.0009,
          mat('#fff8ee'),
          cat,
          10,
          (t) => 1.2 - t,
        )
        q.castShadow = false
      }
    }
    const ns = put(new THREE.SphereGeometry(0.0095, 16, 12), pink, 0, 0.099, 0.1155, cat)
    ns.scale.set(1.35, 0.8, 0.7)
    tube(
      [
        [0, 0.093, 0.116],
        [0, 0.083, 0.1165],
      ],
      0.0014,
      blk,
      cat,
      4,
    )
    for (const a of [-1, 1])
      tube(
        [
          [0, 0.083, 0.1165],
          [a * 0.009, 0.0765, 0.115],
          [a * 0.019, 0.0795, 0.111],
        ],
        0.0014,
        blk,
        cat,
        8,
      )
    put(
      new THREE.TorusGeometry(0.074, 0.0085, 12, 44),
      mat('#b3161b', { roughness: 0.4 }),
      0,
      0.034,
      -0.012,
      cat,
    ).rotation.x = 1.45
    put(
      new THREE.SphereGeometry(0.0145, 20, 16),
      mat('#f0b429', { metalness: 0.9, roughness: 0.25, emissive: '#7a4d00', emissiveIntensity: 0.3 }),
      0,
      0.022,
      0.072,
      cat,
    )
    const hat = new THREE.Group()
    hat.position.set(0.018, 0.232, -0.005)
    hat.rotation.set(-0.08, 0, -0.2)
    cat.add(hat)
    const ht = canvasTex(256, 256, (x, w) => {
      x.fillStyle = '#b3161b'
      x.fillRect(0, 0, w, w)
      x.fillStyle = '#ffd15c'
      for (let i = 0; i < 6; i++) {
        x.save()
        x.translate(i * 52, 0)
        x.transform(1, 0, -0.5, 1, 0, 0)
        x.fillRect(60, 0, 18, w)
        x.restore()
      }
    })
    put(
      new THREE.ConeGeometry(0.042, 0.105, 36, 1, true),
      new THREE.MeshPhysicalMaterial({ map: ht, roughness: 0.5, clearcoat: 0.5, side: THREE.DoubleSide }),
      0,
      0.04,
      0,
      hat,
    )
    fur(new THREE.SphereGeometry(0.013, 16, 12), 'k=vec3(1.,.95,.8);', 0.009, 9, hat, [0, 0.094, 0], [1, 1, 1], null, 8)
    ctail.position.set(0.1, -0.12, -0.12)
    cat.add(ctail)
    const T = []
    for (let i = 0; i < 11; i++) {
      const t = i / 10
      T.push([0.03 + Math.sin(t * 2.6) * 0.09, t * 0.3, -0.02])
    }
    T.forEach((p, i) =>
      fur(
        new THREE.SphereGeometry(0.024, 16, 12),
        i % 3 === 2 ? `k=${DK};` : OR,
        0.012,
        11,
        ctail,
        p,
        [1, 1.25, 1],
        null,
        6,
      ),
    )
  }

  // things on the desk and wall
  {
    const tea = mat('#7a3f18', { roughness: 0.15, clearcoat: 1 }),
      cl = mat('#e9f3f5', { transparent: true, opacity: 0.45, roughness: 0.1, clearcoat: 1 })
    for (const X of [-0.62]) {
      put(new THREE.CylinderGeometry(0.036, 0.028, 0.11, 30), tea, X, 0.815, -0.3)
      put(new THREE.CylinderGeometry(0.04, 0.03, 0.14, 30), cl, X, 0.83, -0.3)
      put(new THREE.SphereGeometry(0.04, 24, 12, 0, 6.3, 0, 1.57), cl, X, 0.9, -0.3)
      const s = put(new THREE.CylinderGeometry(0.004, 0.004, 0.2, 10), mat('#ff5a8c'), X + 0.012, 0.93, -0.3)
      s.rotation.z = -0.15
    }
    const cup = canvasTex(512, 128, (x, w, h) => {
      x.fillStyle = '#f3ead6'
      x.fillRect(0, 0, w, h)
      x.fillStyle = '#c81f1c'
      x.fillRect(0, 0, w, 26)
      x.fillRect(0, h - 20, w, 20)
      x.font = '600 54px "Kantumruy Pro"'
      x.fillText('មី', 60, 84)
      x.fillText('មី', 316, 84)
    })
    put(new THREE.CylinderGeometry(0.056, 0.042, 0.1, 36), mat('#fff', { map: cup, roughness: 0.6 }), 0.66, 0.81, -0.28)
    const lid = put(new THREE.CylinderGeometry(0.058, 0.058, 0.004, 36), mat('#e8e2d2'), 0.66, 0.866, -0.285)
    lid.rotation.x = 0.14
    put(box(0.012, 0.2, 0.006, 0.002), mat('#caa06a'), 0.68, 0.88, -0.27).rotation.z = 1.35
    for (let i = 0; i < 3; i++)
      put(box(0.36, 0.012, 0.12, 0.004), mat(['#20242e', '#20242e', '#20242e'][i]), SX - 0.12, 0.764, -0.24)
    window.calTex = (y) =>
      canvasTex(300, 400, (x, w, h) => {
        x.fillStyle = '#fbf7ec'
        x.fillRect(0, 0, w, h)
        x.fillStyle = '#b3161b'
        x.fillRect(0, 0, w, 92)
        x.fillStyle = '#fff'
        x.textAlign = 'center'
        x.font = '600 50px "Kantumruy Pro"'
        x.fillText(y ? 'មករា 2027' : 'ធ្នូ 2026', w / 2, 64)
        x.fillStyle = '#b3161b'
        x.font = '400 200px Moul'
        x.fillText(y ? '1' : '31', w / 2, 310)
      })
  }
  const cals = [window.calTex(0), window.calTex(1)],
    cal = put(new THREE.PlaneGeometry(0.2, 0.27), mat('#fff', { map: cals[0], roughness: 0.9 }), -0.66, 1.62, -0.735)
  // light
  room.add(new THREE.HemisphereLight('#8fb2ff', '#3a2320', 0.32))
  const spot = (c, i, p, t, ang, pen = 0.8, sh = true) => {
    const l = new THREE.SpotLight(c, i, 0, ang, pen, 2)
    l.position.copy(p)
    l.target.position.copy(t)
    l.castShadow = sh
    l.shadow.mapSize.set(1024, 1024)
    l.shadow.bias = -0.0004
    l.shadow.normalBias = 0.012
    l.shadow.radius = 5
    room.add(l, l.target)
    return l
  }
  const screenL = spot('#a9c8ff', 5, V(SX, SY, -0.47), V(SX - 0.12, 0.85, 1.6), 1.35, 1)
  const back = spot('#a9c8ff', 1.6, V(DX + 0.05, 1.95, -0.6), V(DX, 0.9, 0.3), 0.75, 1, false)
  const lonely = spot('#ffe2b0', 46, V(CX + 0.3, 3.1, 1.25), V(CX, 0.55, 0.38), 0.2, 0.7)
  const amber = spot('#ff9a55', 7, V(-1.7, 2.4, 2.2), V(-0.2, 0.9, 0), 0.8, 1)
  const wash = spot('#5f86ff', 7, V(0.9, 2.9, 1.9), V(-0.3, 1.4, -0.8), 0.9, 1, false)
  const party = new THREE.PointLight('#ffb52e', 0, 4, 1.6)
  party.position.set(SX, SY + 0.12, -0.2)
  room.add(party)
  const dust = new THREE.Points(
    new THREE.BufferGeometry(),
    new THREE.PointsMaterial({
      color: '#ffe2b0',
      size: 0.006,
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  )
  {
    const a = []
    for (let i = 0; i < 150; i++) {
      const y = R(0.5, 2.6),
        r = (3.1 - y) * 0.17 * Math.sqrt(rnd()),
        q = R(0, 6.3)
      a.push(CX + 0.08 + Math.cos(q) * r + (y - 0.4) * 0.07, y, 0.5 + Math.sin(q) * r)
    }
    dust.geometry.setAttribute('position', new THREE.Float32BufferAttribute(a, 3))
    room.add(dust)
  }

  /* what the monitor shows */
  const codeOf = (bad) =>
    canvasTex(1120, 630, (x, w, h) => {
      x.fillStyle = '#0d1424'
      x.fillRect(0, 0, w, h)
      x.font = '600 40px Consolas,Menlo,monospace'
      const L = [
        [
          ['async function ', '#c792ea'],
          ['love', '#82aaff'],
          ['(you) {', '#dfe9ee'],
        ],
        [
          ['  const ', '#c792ea'],
          ['heart = ', '#dfe9ee'],
          ['await ', '#c792ea'],
          ['you.reply()', '#82aaff'],
        ],
        [
          ['  return ', '#c792ea'],
          ['heart.forever', '#dfe9ee'],
        ],
        [['}', '#dfe9ee']],
      ]
      L.forEach((r, i) => {
        let c = 50
        if (bad && i === 2) {
          x.fillStyle = '#ff4b4b30'
          x.fillRect(0, 64 + i * 68, w, 64)
        }
        for (const [t, f] of r) {
          x.fillStyle = f
          x.fillText(t, c, 110 + i * 68)
          c += x.measureText(t).width
        }
      })
      if (!bad) {
        x.fillStyle = '#152036'
        x.fillRect(0, 400, w, 230)
        x.fillStyle = '#ffd15c'
        x.font = '700 54px Consolas,Menlo,monospace'
        x.fillText('Deadline 23:59', 50, 488)
        x.fillStyle = '#8fa0c2'
        x.font = '600 34px Consolas,Menlo,monospace'
        x.fillText('31 Dec, still working ...', 50, 558)
        return
      }
      x.fillStyle = '#3a0d14'
      x.fillRect(0, 400, w, 230)
      x.fillStyle = '#ff6b6b'
      x.font = '700 54px Consolas,Menlo,monospace'
      x.fillText('Error: heart is null', 50, 488)
      x.fillStyle = '#ffb3b3'
      x.font = '600 34px Consolas,Menlo,monospace'
      x.fillText('waiting for you.reply() ... 365 days', 50, 558)
    })
  const CODE = codeOf(0),
    BAD = codeOf(1)
  /* ═════════ Camera path ═════════ */
  const cam = new THREE.PerspectiveCamera(38, 1, 0.03, 30),
    TAN = Math.tan((19 * Math.PI) / 180)
  let KEY = [],
    A = 1,
    tall = true
  function path() {
    const fit = (w, h) => Math.max(h / 2 / TAN, w / 2 / TAN / A),
      fill = (w, h) => Math.min(h / 2 / TAN, w / 2 / TAN / A) * 0.96,
      k = (p, l, off, d) => {
        const o = V(...off)
            .normalize()
            .multiplyScalar(d),
          L = V(...l)
        return { p, l: L, c: L.clone().add(o) }
      }
    const win = [WX, WY, -0.79],
      wd = fill(WW, WH) * 0.93,
      x = tall ? 0 : -0.3,
      md = Math.max(fit(0.86, 0.5), tall ? 0.9 : 1.15),
      mx = tall ? SX + 0.01 : SX - 0.27
    KEY = [
      k(0, win, [0, 0, 1], wd),
      k(0.42, win, [0, 0, 1], wd * 0.93),
      k(1.15, [0.1 + x, tall ? 1.24 : 1.1, -0.1], [0.04, 0.07, 1], fit(tall ? 1.62 : 2.2, 1.75)),
      k(1.75, [0.1 + x, tall ? 1.2 : 1.1, -0.1], [-0.05, 0.09, 1], fit(tall ? 1.55 : 2.1, 1.68)),
      k(2.25, [mx, tall ? 0.98 : SY - 0.03, -0.5], [0.16, 0.12, 1], md),
      k(3.05, [mx, tall ? 0.99 : SY - 0.03, -0.5], [0.1, 0.08, 1], md * 0.93),
      k(3.35, [mx, tall ? 0.99 : SY - 0.03, -0.5], [0.27, 0.05, 1], md * 0.96),
      k(3.9, [mx, tall ? 1 : SY - 0.03, -0.5], [0.34, 0.07, 1], md * 0.9),
      k(4.3, [CX + (tall ? 0 : -0.62), tall ? 0.55 : 0.62, 0.3], [0.42, 0.42, 1], fit(0.95, 1.25)),
      k(4.85, [CX + (tall ? 0 : -0.56), tall ? 0.55 : 0.62, 0.3], [0.12, 0.36, 1], fit(0.85, 1.15)),
      k(5.35, win, [0, 0, 1], wd),
      k(6, win, [0, 0, 1], wd * 0.72),
      k(7, [SX, SY + 0.003, -0.506], [0, 0, 1], fill(SW, SH)),
      k(7.18, [SX, SY + 0.003, -0.506], [0, 0, 1], fill(SW, SH)),
      k(8.15, [0.1 + x, tall ? 1.0 : 1.02, -0.1], [0.08, 0.15, 1], fit(tall ? 1.58 : 2.05, 1.6)),
      k(9.2, [0.1 + x, tall ? 1.0 : 1.02, -0.1], [-0.03, 0.11, 1], fit(tall ? 1.55 : 1.95, 1.52)),
    ]
  }
  const faceL = new THREE.PointLight('#ffd2a0', 0, 1.6, 1.6)
  faceL.position.set(0.12, 1.3, 0.72)
  room.add(faceL)
  const solid = [dev, cat, c1, c2]
  const ss = (a, b, x) => {
    x = Math.min(1, Math.max(0, (x - a) / (b - a)))
    return x * x * (3 - 2 * x)
  }
  function aim(p, mx, my) {
    let i = 0
    while (i < KEY.length - 2 && p >= KEY[i + 1].p) i++
    const a = KEY[i],
      b = KEY[i + 1],
      e = ss(a.p, b.p, p)
    cam.position.lerpVectors(a.c, b.c, e)
    const l = a.l.clone().lerp(b.l, e)
    const free = (p > 0.5 && p < 5) || p > 7.4 ? 1 : p < 0.5 && !clear ? 0 : 0.25
    cam.position.x += mx * 0.07 * free
    cam.position.y += my * 0.04 * free
    cam.lookAt(l)
  }
  /* ═════════ Lens ═════════ */
  gl.shadowMap.autoUpdate = false
  const comp = new EffectComposer(gl, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 })),
    rp = new RenderPass(room, cam),
    bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.4, 0.6, 0.85)
  const lens = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, T: { value: 0 }, F: { value: 0 }, X: { value: 0 } },
    vertexShader:
      'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      NOISE +
      `varying vec2 vUv;uniform sampler2D tDiffuse;uniform float T,F,X;void main(){vec2 d=vUv-.5;vec2 s=d*X;vec3 c=vec3(texture2D(tDiffuse,vUv-s).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv+s).b);c*=1.-dot(d,d)*.75;c=mix(c,vec3(1.,.93,.8),F);c+=(h(vUv*vec2(913.,717.)+fract(T))-.5)*.028;gl_FragColor=vec4(c,1.);}`,
  })
  comp.addPass(rp)
  comp.addPass(bloom)
  comp.addPass(new OutputPass())
  comp.addPass(lens)
  let dpr = Math.min(devicePixelRatio, 1.4),
    vw = 0,
    vh = 0
  function size() {
    vw = innerWidth
    vh = innerHeight
    A = vw / vh
    tall = A < 1.1
    gl.setPixelRatio(dpr)
    gl.setSize(vw, vh, false)
    comp.setPixelRatio(dpr)
    comp.setSize(vw, vh)
    cam.aspect = A
    cam.updateProjectionMatrix()
    path()
    winDirty = true
  }
  /* ═════════ The film ═════════ */
  const NY = Date.UTC(2026, 11, 31, 17) // midnight in Phnom Penh
  const secs = [...document.querySelectorAll('#ui>section')].map((e) => ({ e, a: +e.dataset.a, b: +e.dataset.b }))
  let hello = true,
    winShadow = true,
    P = 0,
    T = 0,
    rainT = 0,
    frame = 0,
    winDirty = true,
    flash = 0,
    lastP = 0,
    lastTap = 0,
    mx = 0,
    my = 0,
    tx = 0,
    ty = 0,
    scrKey = ''
  function lights(e) {
    const m = (a, b) => a + (b - a) * e
    screenL.color.set('#a9c8ff').lerp(new THREE.Color('#ffbe78'), e)
    back.color.set('#9fc0ff').lerp(new THREE.Color('#ffb060'), e)
    back.intensity = 1.6
    screenL.intensity = 6
    amber.intensity = m(12, 8)
    wash.intensity = m(15, 7)
    lonely.intensity = m(52, 34)
    party.intensity = e * (1.3 + 0.5 * Math.sin(T * 2.1) * Math.sin(T * 3.3))
    if (P > 3.15 && P < 4.05) {
      screenL.color.set('#ff8a80')
    }
    if (P > 4 && P < 5) {
      amber.intensity = 5
      wash.intensity = 6
      lonely.intensity = 80
    }
  }
  function draw() {
    frame++
    const after = P >= 7,
      view = P >= 6 && P < 7
    const open = P < 1,
      cd = P >= 5.1 && P < 6,
      cy = tall ? 0.77 : 0.73
    if (open) {
      const s = Math.max(0, Math.ceil((NY - Date.now()) / 1000)),
        h = (s / 3600) | 0,
        two = (n) => String(n).padStart(2, '0')
      document.body.classList.toggle('last', s > 0 && s < 10)
      if (s > 0 && s < 10) setClock(String(s), tall ? 0.7 : 0.63, tall ? 0.36 : 0.27, T)
      else
        setClock(
          s ? `${two(Math.min(99, h))}:${two(((s / 60) | 0) % 60)}:${two(s % 60)}` : '2027',
          cy,
          s ? Math.min(0.13, A * 0.142) : Math.min(0.18, A * 0.25),
          T,
        )
      $('left').textContent = s ? 'ម៉ោងដែលនៅសល់ មុនដល់ឆ្នាំថ្មី' : 'ឆ្នាំថ្មីមកដល់ហើយ'
    } else if (cd) setClock(P < 5.4 ? '3' : P < 5.7 ? '2' : '1', tall ? 0.7 : 0.63, tall ? 0.36 : 0.27, T)
    bloom.strength = view ? 0.36 : 0.34
    bloom.radius = 0.55
    bloom.threshold = view ? 0.78 : 0.9
    if (view) {
      cv.uniforms.S.value = drawCity(RTF, vw * dpr, vh * dpr, {
        T,
        tall,
        Q: ss(6, 6.08, P),
        D: Math.max(0.02, (P - 6) * 5.5),
        clock: 0,
        px: 1.3,
      })
      rp.scene = cityView
    } else {
      rp.scene = room
      const live = open || cd
      if (after !== draw.after) {
        draw.after = after
        winDirty = true
      }
      if (live || winDirty || (P < 6 && frame % 5 === 0)) {
        glass.uniforms.S.value = drawCity(RTW, 900, 740, {
          T: live || P < 6 ? T : T,
          tall: true,
          Q: 0,
          D: 0,
          clock: open ? clear : live ? 1 : 0,
          px: live ? 1.5 : 1.2,
        })
        winDirty = false
      }
      if (after)
        scr.map = drawCity(RTM, tall ? 1280 : 1440, tall ? 720 : 810, { T, tall, Q: 1, D: 9, clock: 0, px: 1.45 })
      else scr.map = P > 3.15 ? BAD : CODE
      const kk = (scr.map && 1) + '' + after
      if (kk !== scrKey) {
        scrKey = kk
        scr.needsUpdate = true
      }
      scr.color.set(after ? '#ffffff' : '#c9d6f2')
      const e = ss(6.9, 7.1, P)
      lights(e)
      glass.uniforms.T.value = rainT
      glass.uniforms.B.value =
        0.013 * ss(0.3, 1.1, P) * (1 - ss(4.9, 5.3, P)) + (after ? 0.013 : 0) + (1 - ss(0, 2.4, T)) * 0.03
      glass.uniforms.E.value = 1.35
      glass.uniforms.F.value = 1 - ss(0.15, 0.5, P)
      glass.uniforms.O.value.z = opened ? ss(0, 1.7, T - T0) * 1.7 : 0
      glows()
      mist()
      fogDraw()
      if (opened && T - T0 > 1.8) fogDone = true
      clear = opened ? ss(0.5, 1.5, T - T0) : 0
      cal.material.map = cals[after ? 1 : 0]
      const up = ss(7.75, 8.2, P)
      cat.visible = P > 7.6
      cat.position.y = 0.865 - (1 - up) * 0.5
      cat.rotation.y = -0.12 + Math.sin(T * 0.6) * 0.12 * up
      cat.rotation.z = Math.sin(T * 0.9) * 0.03
      const bl = Math.max(0, 1 - Math.abs((T % 3.7) - 0.12) * 11)
      lids.forEach((l) => (l.rotation.x = -0.92 + bl * 2.1 + 0.12 * Math.sin(T * 0.5)))
      const sad = ss(2.8, 3, P) * (1 - ss(4.9, 5.2, P))
      head.rotation.set(
        (after ? 0.05 : 0.2) + sad * 0.22 + Math.sin(T * 1.5) * 0.025,
        after ? -0.3 : -0.18 + sad * 0.1,
        (after ? 0.13 : 0.05) + Math.sin(T * 0.8) * 0.03,
      )
      dev.scale.y = 1 + Math.sin(T * 1.7) * 0.004
      {
        const k = ss(8.0, 8.45, P)
        torso.rotation.y = -0.5 * k
        head.rotation.y = head.rotation.y * (1 - k) - 1.62 * k
        faceL.intensity = k * 0.42
        head.rotation.x *= 1 - k * 0.5
        tear.position.y = 0.124 - ((T * 0.22) % 1) * 0.04
        tear.visible = P > 2.9 && (T * 0.22) % 1 < 0.9
        ctail.rotation.z = Math.sin(T * 1.6) * 0.22
        ctail.rotation.x = Math.sin(T * 1.1) * 0.1
      }
      const only = P < 0.42 || P > 5.4
      for (const o of solid) o.visible = o === cat ? P > 7.6 : !(only && !after)
      aim(P, mx, my)
      if ((frame % 4 === 0 && ((P > 0.7 && P < 5.2) || P > 7.15)) || winShadow) gl.shadowMap.needsUpdate = true
    }
    lens.uniforms.T.value = T
    lens.uniforms.F.value = calm ? 0 : flash
    lens.uniforms.X.value = calm ? 0 : 0.0015 + Math.min(0.012, Math.abs(P - lastP) * 0.12)
    comp.render()
  }
  function words() {
    chat()
    pawDraw()
    document.body.classList.toggle('up', tall && ((P > 1.88 && P < 5.02) || P > 8.1))
    document.body.classList.toggle('shutb', !opened)
    for (const s of secs) {
      const o = (s.e.id === 's0' ? clear : 1) * ss(s.a, s.a + 0.1, P) * (1 - ss(s.b - 0.1, s.b, P))
      s.e.style.opacity = o
      s.e.style.visibility = o > 0.01 ? 'visible' : 'hidden'
      s.e.style.transform = calm
        ? ''
        : `translateY(${((1 - ss(s.a, s.a + 0.14, P)) * 22 - ss(s.b - 0.12, s.b, P) * 22).toFixed(1)}px)`
    }
    $('hint').style.opacity = P < 0.12 && opened && T - T0 > 2.2 ? 1 : 0
    $('end').inert = P < 8.4
  }
  const MAXP = 9.2 /* ═════════ The chat: what you see depends only on how far you scrolled, so it also plays backwards ═════════ */
  const ASK = [
      ['យប់នេះទៅលេងណា?', 'ហូបបាយនៅ?', 'នឹកហើយ'],
      ['រវល់មែន?', 'សួរលេងទេ', 'ឆ្លងឆ្នាំជាមួយគ្នាទេ?'],
      ['អត់អីទេ', 'អូខេ សប្បាយៗណា', 'ខ្ញុំក៏ផ្ញើច្រឡំដែរ'],
    ],
    pick = [0, 0, 0]
  const STAGE = [2.32, 2.42, 2.52, 2.6, 2.68, 2.78, 2.87, 2.96, 3.02, 3.08],
    NEXT = [2.56, 2.92, 3.11]
  let stage = -1
  const row = (who, t, c = '') => `<div class="m ${who} ${c}">${t}</div>`,
    typing = '<div class="m you dots"><i></i><i></i><i></i></div>'
  function chat() {
    let n = 0
    while (n < STAGE.length && P >= STAGE[n]) n++
    const up = ss(1.92, 2.12, P) * (1 - ss(3.15, 3.26, P))
    $('phone').style.transform =
      `translate(-50%,${((1 - up) * 112).toFixed(1)}%) perspective(900px) rotateX(${((1 - up) * 22).toFixed(1)}deg)`
    $('phone').style.visibility = $('dim').style.visibility = up > 0.01 ? 'visible' : 'hidden'
    $('dim').style.opacity = up * 0.62
    $('phone').inert = up < 0.9
    if (n === stage) return
    const fwd = n > stage && stage >= 0
    stage = n
    let h =
      `<div class="friend">${$('ava').querySelector('svg').outerHTML}<b>គេម្នាក់នោះ</b><span>គ្រាន់តែជាមិត្តភក្តិ</span></div>` +
      row('sep', '31 ធ្នូ 2025, 23:58') +
      row('me', 'សួស្តីឆ្នាំថ្មី 2026 ណា 🎉') +
      row('you big', '👍') +
      row('sep', 'ថ្ងៃនេះ, 23:41')
    if (n >= 1) h += row('me', ASK[0][pick[0]])
    if (n === 2) h += typing
    if (n >= 4) h += row('me', ASK[1][pick[1]])
    if (n === 5) h += typing
    if (n >= 6) h += row('you', 'សួស្តីឆ្នាំថ្មី បងសម្លាញ់ ❤️')
    if (n >= 7) h += row('you', 'អូ សុំទោស ផ្ញើច្រឡំ')
    if (n >= 8) h += row('me', ASK[2][pick[2]])
    if (n >= 9) h += '<div class="seen">Seen 23:59 <b>' + $('ava').querySelector('svg').outerHTML + '</b></div>'
    if (n >= 10) h += '<div class="sys">អ្នកបានប្តូរឈ្មោះហៅទៅជា<br><b>អូនគេ</b></div>'
    $('who').textContent = n >= 10 ? 'អូនគេ' : 'គេម្នាក់នោះ'
    $('log').innerHTML = h
    $('log').lastElementChild.classList.add('new')
    $('state').textContent = n === 2 || n === 5 ? 'typing...' : n >= 9 ? 'Active 1m ago' : 'Active now'
    $('phone').classList.toggle('off', n >= 9)
    const q = n < 1 ? 0 : n === 3 ? 1 : n === 7 ? 2 : -1
    $('chips').innerHTML =
      q < 0 ? '' : ASK[q].map((t, i) => `<button data-q="${q}" data-i="${i}">${t}</button>`).join('')
    $('log').scrollTop = 9999
    $('log').classList.toggle('full', $('log').scrollHeight > $('log').clientHeight + 2)
    if (fwd && P < 3.2) {
      if ([1, 4, 8].includes(n)) play('send')
      else if (n === 6 || n === 7) {
        play('receive')
        navigator.vibrate?.(n === 6 ? [30, 60, 30] : 120)
      } else if (n === 9) play('seen')
      else if (n === 10) play('tick')
    }
  }
  $('chips').onclick = (e) => {
    const b = e.target.closest('button')
    if (!b) return
    const q = +b.dataset.q
    pick[q] = +b.dataset.i
    ride(NEXT[q], q === 2 ? 3600 : 4200)
  }
  /* scroll position and film position: the chat gets three times more road */
  const MAP = [
      [0, 2, 1],
      [2, 3.1, 3.2],
      [3.1, 9.2, 1],
    ],
    ROAD = MAP.reduce((s, [a, b, w]) => s + (b - a) * w, 0),
    room4 = () => Math.max(1, document.documentElement.scrollHeight - innerHeight)
  const want = () => {
      let r = (scrollY / room4()) * ROAD
      for (const [a, b, w] of MAP) {
        if (r <= (b - a) * w) return a + r / w
        r -= (b - a) * w
      }
      return MAXP
    },
    yOf = (p) => {
      let r = 0
      for (const [a, b, w] of MAP) r += (Math.min(p, b) - Math.min(p, a)) * w
      return (r / ROAD) * room4()
    }
  let trip = 0
  function ride(p, ms) {
    const a = scrollY,
      b = yOf(p),
      t0 = performance.now(),
      id = ++trip
    const go = (t) => {
      if (id !== trip) return
      const k = Math.min(1, (t - t0) / ms)
      scrollTo(0, a + (b - a) * (k * 0.75 + 0.25 * k * k * (3 - 2 * k)))
      if (k < 1) requestAnimationFrame(go)
    }
    requestAnimationFrame(go)
  }
  for (const e of ['wheel', 'touchstart', 'keydown'])
    addEventListener(
      e,
      (x) => {
        if (!x.target.closest?.('#chips')) trip++
      },
      { passive: true },
    )
  setInterval(() => {
    if ((stage === 2 || stage === 5) && P < 3.1) play('tick')
  }, 170)
  /* ═════════ The first page: a foggy window, a title written by finger. Wipe it to open, which also starts the sound ═════════ */
  const fogC = document.createElement('canvas')
  fogC.width = 1024
  fogC.height = 840
  const fx2 = fogC.getContext('2d'),
    strokes = document.createElement('canvas')
  strokes.width = 1024
  strokes.height = 840
  const sx = strokes.getContext('2d'),
    fogT = new THREE.CanvasTexture(fogC)
  glass.uniforms.M.value = fogT
  let clear = 0,
    opened = false,
    wiped = 0,
    last = null,
    fogDone = false
  const view = () => {
    const h = 2 * TAN * Math.min(WH / 2 / TAN, WW / 2 / TAN / A) * 0.96 * 0.93
    return [(h * A) / WW, h / WH]
  }
  function fogDraw() {
    if (fogDone) return
    const [uw, uh] = view(),
      w = uw * 1024,
      h = uh * 840,
      L = tall ? ['ឆ្លងឆ្នាំ', 'ម្នាក់ឯង'] : ['ឆ្លងឆ្នាំម្នាក់ឯង'],
      y0 = 420 - h * 0.5,
      x = fx2
    x.globalCompositeOperation = 'source-over'
    x.fillStyle = '#000'
    x.fillRect(0, 0, 1024, 840)
    x.font = '400 100px Freehand'
    const f = Math.min(
      tall
        ? ((w * 0.8) / Math.max(...L.map((t) => x.measureText(t).width))) * 100
        : ((w * 0.56) / x.measureText(L[0]).width) * 100,
      h * (tall ? 0.19 : 0.25),
    )
    x.font = `400 ${f}px Freehand`
    x.textAlign = 'center'
    x.lineJoin = x.lineCap = 'round'
    x.strokeStyle = x.fillStyle = '#fff'
    x.lineWidth = f * 0.03
    L.forEach((t, i) => {
      const k = calm ? 1 : Math.min(1, Math.max(0, (T - 0.5 - i * 1.0) / 1.0)),
        W2 = x.measureText(t).width,
        y = y0 + h * (tall ? 0.27 : 0.36) + i * f * 1.55
      x.save()
      x.beginPath()
      const X0 = 512 - W2 * 0.6,
        X1 = X0 + W2 * 1.3 * k
      x.moveTo(X0, y - f * 1.6)
      for (let q = 0; q <= 8; q++)
        x.lineTo(X1 - q * f * 0.05 + Math.sin(q * 1.7 + T * 9) * f * 0.05, y - f * 1.6 + q * f * 0.36)
      x.lineTo(X0, y + f * 1.3)
      x.clip()
      x.strokeText(t, 512, y)
      x.fillText(t, 512, y)
      x.restore()
      for (let d = 0; d < 4; d++) {
        const X = 512 + W2 * (-0.4 + d * 0.27 + i * 0.05),
          g = Math.max(0, Math.min(1, (T - 2.2 - d * 0.6 - i * 0.4) / 5))
        x.fillStyle = '#fffb'
        x.fillRect(X, y + f * 0.2, f * 0.032, g * f * (0.8 + (d % 3) * 0.5))
        x.beginPath()
        x.arc(X + f * 0.016, y + f * 0.2 + g * f * (0.8 + (d % 3) * 0.5), f * 0.032 * (g > 0), 0, 7)
        x.fill()
        x.fillStyle = '#fff'
      }
    })
    // a sad face: tap it and it smiles, but not for long
    const s = Math.min(1, Math.max(0, (T - 2.6) / 0.8)),
      { cx, cy, r } = faceAt(),
      m = ss(0, 0.25, T - smile) * (1 - ss(1.9, 2.6, T - smile))
    if (s > 0) {
      x.lineWidth = r * 0.17
      x.beginPath()
      x.arc(cx, cy, r, -1.57, -1.57 + 6.28 * s)
      x.stroke()
      if (s >= 1) {
        x.beginPath()
        x.arc(cx - r * 0.36, cy - r * 0.2, r * 0.1, 0, 7)
        x.arc(cx + r * 0.36, cy - r * 0.2, r * 0.1, 0, 7)
        x.fill()
        x.beginPath()
        const my = cy + r * 0.4,
          b = r * 0.3 * (1 - 2 * m)
        x.moveTo(cx - r * 0.42, my + b * 0.5)
        x.quadraticCurveTo(cx, my - b, cx + r * 0.42, my + b * 0.5)
        x.stroke()
        const t = (T * 0.35) % 1
        if (m < 0.1) {
          x.beginPath()
          x.arc(cx + r * 0.4, cy + r * (0.1 + t * 1.6), r * 0.09 * (1 - t * 0.4), 0, 7)
          x.fill()
        }
      }
    }
    x.drawImage(strokes, 0, 0)
    fogT.needsUpdate = true
  }
  const faceAt = () => {
      const [uw, uh] = view(),
        w = uw * 1024,
        h = uh * 840
      return { cx: 512, cy: 420 - h * 0.5 + h * (tall ? 0.535 : 0.62), r: Math.min(w * 0.11, h * 0.075) }
    },
    onFace = (q) => {
      const f = faceAt()
      return T > 3.4 && Math.hypot(q[0] * 1024 - f.cx, q[1] * 840 - f.cy) < f.r * 1.4
    }
  const uvOf = (e) => {
    const [uw, uh] = view()
    return [0.5 + (e.clientX / vw - 0.5) * uw, 0.5 + (e.clientY / vh - 0.5) * uh]
  }
  function open(e) {
    if (opened) return
    opened = true
    const [u, v] = e?.clientX !== undefined ? uvOf(e) : [0.5, 0.5]
    glass.uniforms.O.value.set(u, 1 - v)
    document.documentElement.classList.remove('shut')
    sound()
    video?.open()
    T0 = T
  }
  let T0 = 0,
    smile = -9,
    smiled = false
  let run = 0,
    squeakAt = 0
  addEventListener('pointerdown', (e) => {
    if (!opened && !e.target.closest('button')) {
      last = uvOf(e)
      wiped = 0
      touched = true
    }
  })
  addEventListener('pointermove', (e) => {
    if (opened || !last) return
    const q = uvOf(e),
      [uw] = view()
    const go = Math.hypot(q[0] - last[0], q[1] - last[1]) / uw
    rub(last, q, tall ? Math.max(46, uw * 1024 * 0.2) : uw * 1024 * 0.09)
    wiped += go
    run += go
    if (run > 0.12) {
      run = 0
      drips.push({
        x: q[0] * 1024,
        y: q[1] * 840 + uw * 60,
        t: T + rnd() * 0.5,
        v: 30 + rnd() * 70,
        r: uw * (3 + rnd() * 4),
      })
      if (drips.length > 40) drips.shift()
    }
    if (live() && ac.currentTime > squeakAt && go > 0.004) {
      squeakAt = ac.currentTime + 0.13
      play('squeak', go)
    }
    last = q
    if (ac === undefined && e.pointerType === 'mouse') sound()
  })
  addEventListener('pointerup', (e) => {
    if (opened || !last) return
    const at = last
    last = null
    sound()
    if (wiped < 0.04 && !smiled && onFace(at)) {
      smiled = true
      smile = T
      play('meow')
      return
    }
    if (wiped < 0.04 || (open.sum = (open.sum || 0) + wiped) > 1.1) open(e)
  })
  addEventListener('wheel', () => open(), { passive: true })
  addEventListener('keydown', (e) => {
    if (!opened && ['Enter', ' ', 'ArrowDown', 'PageDown'].includes(e.key)) open()
  })

  /* ═════════ The cat's paw that shows how to wipe, and the far fireworks that light the fog ═════════ */
  const paw = $('paw'),
    PW = 260,
    PH = 760
  {
    paw.width = PW
    paw.height = PH
    const x = paw.getContext('2d'),
      M = PW / 2,
      toes = [
        [-66, 78, 33],
        [-24, 50, 37],
        [24, 50, 37],
        [66, 78, 33],
      ],
      arm = (y) => 62 + (y - 190) * 0.03
    const shape = (k = 0) => {
      x.beginPath()
      for (const [a, b, r] of toes) {
        x.moveTo(M + a + r + k, b)
        x.arc(M + a, b, r + k, 0, 7)
      }
      x.moveTo(M + 92 + k, 122)
      x.ellipse(M, 122, 92 + k, 74 + k, 0, 0, 7)
    }
    const col = (X, y) => {
      const edge = 196 + Math.sin(X * 0.09) * 9
      return y < edge ? [252, 244, 232] : y > 235 && y % 104 < 38 ? [186, 98, 38] : [232, 146, 66]
    }
    const lit = (X, y) => {
      const u = y < 196 ? (X - M) / 98 : (X - M) / arm(y)
      return 1.04 - 0.5 * Math.pow(Math.abs(u + 0.22), 2.2)
    }
    for (let y = 170; y < PH; y += 2) {
      const c = col(M, y)
      x.fillStyle = `rgb(${c.map((v) => (v * 0.72) | 0)})`
      x.fillRect(M - arm(y), y, arm(y) * 2, 3)
    }
    shape()
    x.fillStyle = '#d8cbb8'
    x.fill()
    const hair = (X, y, a, q, c, l, w) => {
      x.strokeStyle = `rgba(${c.map((v) => Math.min(255, v * l) | 0)},.75)`
      x.lineWidth = w
      x.beginPath()
      x.moveTo(X, y)
      x.quadraticCurveTo(X + Math.cos(a) * q * 0.5, y + Math.sin(a) * q * 0.6, X + Math.cos(a) * q, y + Math.sin(a) * q)
      x.stroke()
    }
    x.lineCap = 'round'
    for (let i = 0; i < 9000; i++) {
      const y = PH - rnd() * (PH - 180),
        u = rnd() * 2 - 1,
        X = M + u * arm(y)
      hair(
        X,
        y,
        -1.57 + u * 0.75 + (rnd() - 0.5) * 0.6,
        9 + rnd() * 8,
        col(X, y),
        lit(X, y) * (0.8 + rnd() * 0.35),
        0.9 + rnd(),
      )
    }
    // the round white mitten: short soft hairs that follow each toe
    for (let i = 0; i < 5200; i++) {
      const an = rnd() * 6.283,
        d = Math.sqrt(rnd()),
        X = M + Math.cos(an) * d * 90,
        y = 124 + Math.sin(an) * d * 72
      hair(
        X,
        y,
        -1.57 + Math.cos(an) * d * 0.9 + (rnd() - 0.5) * 0.7,
        6 + rnd() * 6,
        [252, 244, 232],
        lit(X, y) * (0.84 + rnd() * 0.22) * (y > 150 ? 1 - (y - 150) * 0.0012 : 1),
        0.9 + rnd() * 0.8,
      )
    }
    for (const [a, b, r] of toes) {
      for (let i = 0; i < 1300; i++) {
        const an = rnd() * 6.283,
          d = Math.sqrt(rnd()),
          X = M + a + Math.cos(an) * d * r,
          y = b + Math.sin(an) * d * r
        hair(
          X,
          y,
          -1.57 + Math.cos(an) * d * 1.2 + (rnd() - 0.5) * 0.6,
          4 + rnd() * 4,
          [255, 249, 240],
          (1.04 - 0.42 * Math.pow(d, 3) * (Math.sin(an) > -0.2 ? 1 : 0.45) + -Math.cos(an) * 0.05 * d) *
            (0.88 + rnd() * 0.16),
          0.9 + rnd() * 0.7,
        )
      }
    }
    x.lineWidth = 5
    x.strokeStyle = '#8d7a6a99'
    x.filter = 'blur(1.5px)'
    for (const [a, b] of [
      [-45, 66],
      [0, 58],
      [45, 66],
    ]) {
      x.beginPath()
      x.moveTo(M + a, b - 10)
      x.quadraticCurveTo(M + a * 0.96, b + 16, M + a * 0.86, b + 38)
      x.stroke()
    }
    x.filter = 'none'
  }
  let pawIn = 0,
    pawLast = null,
    pawT = 0,
    touched = false
  const pawAt = (t) => {
    const c = (((t - 3.4) % 7.5) + 7.5) % 7.5,
      L = tall ? vw * 0.72 : vh * 0.56,
      px = tall ? vw * 1.04 : vw * 0.8,
      py = tall ? vh * 0.79 : vh * 1.02,
      a = ((tall ? -73 + 13 * Math.cos(c * 4.6) : -26 + 20 * Math.cos(c * 4.6)) * Math.PI) / 180
    return {
      L,
      px,
      py,
      a,
      on: t < 3.4 ? 0 : ss(0, 0.45, c) * (1 - ss(4.4, 4.9, c)),
      x: px + L * Math.sin(a),
      y: py - L * Math.cos(a),
    }
  }
  function pawDraw() {
    const p = pawAt(T),
      W = tall ? vw * 0.27 : vh * 0.2,
      away = opened || touched || calm
    pawIn += ((away ? 0 : p.on) - pawIn) * (still ? 1 : 0.25)
    paw.style.visibility = pawIn > 0.01 ? 'visible' : 'hidden'
    paw.style.setProperty('--w', W + 'px')
    paw.style.setProperty('--h', (W * PH) / PW + 'px')
    paw.style.transform = `translate(${p.px - W / 2}px,${p.py - p.L - W * 0.3}px) rotate(${p.a}rad) translateY(${(1 - pawIn) * p.L * 1.35}px)`
    paw.style.transformOrigin = `50% ${p.L + W * 0.3}px`
    if (away || calm) {
      pawLast = null
      return
    }
    for (let t = Math.max(pawT, T - 1.6); t < T; t += 0.02) {
      const q = pawAt(t)
      if (q.on < 0.9) {
        pawLast = null
        continue
      }
      const [u, v] = uvOf({ clientX: q.x, clientY: q.y })
      if (pawLast) rub(pawLast, [u, v], ((W * 0.62) / vw) * view()[0] * 1024)
      pawLast = [u, v]
    }
    pawT = T
  }
  function rub(a, b, w) {
    sx.globalCompositeOperation = 'source-over'
    sx.lineCap = 'round'
    sx.lineWidth = w
    sx.strokeStyle = '#fff'
    sx.shadowColor = '#fff'
    sx.shadowBlur = 12
    sx.beginPath()
    sx.moveTo(a[0] * 1024, a[1] * 840)
    sx.lineTo(b[0] * 1024, b[1] * 840)
    sx.stroke()
  }
  /* the fog slowly comes back; water runs down from where you wiped */
  const drips = []
  let fade = 0
  function mist() {
    if (!opened && ++fade % 10 === 0) {
      sx.save()
      sx.shadowBlur = 0
      sx.globalCompositeOperation = 'destination-out'
      sx.fillStyle = 'rgba(0,0,0,.05)'
      sx.fillRect(0, 0, 1024, 840)
      sx.restore()
    }
    for (const d of drips) {
      const t = T - d.t
      if (t > 2.6 || t < 0) continue
      sx.save()
      sx.shadowBlur = 0
      sx.fillStyle = '#fff'
      const y = d.y + d.v * t * t * 0.5
      sx.beginPath()
      sx.arc(d.x + Math.sin(y * 0.05) * 1.5, y, d.r, 0, 7)
      sx.fill()
      sx.restore()
    }
  }
  /* three far bursts glow through the glass, each a formula of time */
  const GLOW = [
    [0.5, 0.6],
    [0.42, 0.5],
    [0.58, 0.54],
    [0.46, 0.66],
    [0.55, 0.47],
  ]
  function glows() {
    const w = glass.uniforms.W.value,
      c = glass.uniforms.WC.value,
      [uw] = view()
    for (let i = 0; i < 3; i++) {
      const p = 2.7,
        t = T - 0.4 - i * 0.9,
        n = Math.floor(t / p),
        e = t - n * p,
        g = GLOW[(n * 3 + i + 50) % 5]
      w[i].set(
        0.5 + (g[0] - 0.5) * uw * 4,
        g[1],
        t < 0 ? 0 : Math.min(1, e * 9) * Math.exp(-e * 1.7) * (e < 1.4 ? 0.86 + 0.14 * Math.sin(e * 46) : 1),
      )
      c[i].setFromColor(COL[(n * 2 + i + 30) % 6])
    }
  }

  // The real midnight: someone waiting at the window hears the last seconds, then the fireworks start by themselves.
  let wait = NY - Date.now()
  function midnight() {
    const was = wait
    wait = NY - Date.now()
    if (!opened || P >= 1 || was <= 0) return
    if (wait > 0 && wait < 9000 && Math.ceil(wait / 1000) !== Math.ceil(was / 1000)) play('heart', 1.1)
    if (wait <= 0) {
      trip++
      P = 5.98
      scrollTo(0, yOf(6.6))
    }
  }
  function step(dt) {
    T += dt
    midnight()
    rainT += dt * (P > 5 && P < 6.9 ? 1 - ss(5, 5.5, P) : 1)
    lastP = P
    const w = want()
    P += (w - P) * (calm ? 1 : 1 - Math.exp(-dt * 5.5))
    mx += (tx - mx) * 0.05
    my += (ty - my) * 0.05
    if (lastP < 6 && P >= 6) {
      flash = 0.75
      boom(1.25, 0)
      boom(0.8, -0.5)
      boom(0.8, 0.5)
    }
    for (const b of [5.1, 5.4, 5.7]) if (lastP < b && P >= b) play('heart', 1.1)
    if (lastP < 7.8 && P >= 7.8) play('meow')
    if (P < 5 && !(frame % 47)) play('drop')
    if (hello && opened && T - T0 > 1.5) {
      hello = false
      lastTap = 1
      tapMat.uniforms.U.value[1].set(tall ? 0.1 : 0.42, tall ? 0.63 : 0.6, T, 0)
      boom(0.8, 0.1)
    }
    flash *= Math.exp(-dt * 4)
    if (P >= 6) {
      const K = kit(P < 7 ? vw / vh : tall ? 1280 / 720 : 1440 / 810, tall),
        n = P >= 7 ? 0.4 : 0.62
      for (const q of K.L) {
        const a = (T - q.t) % LOOP,
          b = (T - dt - q.t) % LOOP,
          pan = q.x / (vw / vh / 2)
        if (a < b && T > q.t) boom(n * (0.5 + q.size * 3), pan, q.w ? 1 : 0.6)
        if (a > LOOP - 0.95 && b <= LOOP - 0.95) play('whistle', 0.93, pan, n * 0.5)
      }
    }
    words()
    draw()
    mix()
  }
  let prev = 0,
    slow = 0,
    still = false
  function tick(n) {
    requestAnimationFrame(tick)
    if (still) return
    const ms = n - prev
    prev = n
    if (ms < 200 && T > 1) {
      slow = slow * 0.93 + ms * 0.07
      if (slow > 21 && dpr > 1) {
        dpr = Math.max(1, dpr - 0.25)
        slow = 16
        size()
      }
    }
    step(Math.min(0.05, ms / 1000))
  }
  /* ═════════ Tap the sky ═════════ */
  let down = null
  addEventListener('pointerdown', (e) => (down = [e.clientX, e.clientY]))
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') {
      tx = (e.clientX / vw) * 2 - 1
      ty = 1 - (e.clientY / vh) * 2
    }
  })
  addEventListener('click', (e) => {
    if (e.target.closest('button') || P < 6 || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 12)
      return
    let x = (e.clientX / vw - 0.5) * A,
      y = 1 - e.clientY / vh
    if (P >= 7) {
      const r = new THREE.Raycaster()
      r.setFromCamera(new THREE.Vector2((e.clientX / vw) * 2 - 1, 1 - (e.clientY / vh) * 2), cam)
      const q = r.ray.at((-0.506 - r.ray.origin.z) / r.ray.direction.z, V(0, 0, 0))
      const u = (q.x - SX) / SW,
        v = (q.y - SY) / SH + 0.5
      x = Math.abs(u) < 0.5 ? (u * 16) / 9 : R(-0.75, 0.75)
      y = v > 0.35 && v < 1 ? v : R(0.55, 0.9)
    }
    if (P < 6) return
    lastTap = (lastTap + 1) & 7
    tapMat.uniforms.U.value[lastTap].set(x, Math.max(0.42, y), T, 0)
    boom(1, x / (A / 2))
    navigator.vibrate?.(12)
  })
  /* ═════════ Sound. fx() works on any audio context, so check.py can measure it offline ═════════ */
  let ac,
    FX,
    rain,
    master,
    room_lp,
    songG,
    songLP,
    on = true,
    songNode
  const FULLSONG = song,
    VOL = 0.6 // the song's volume: 0.6 is 60%
  /* the song is unpacked while people look at the foggy window, so it starts with the first wipe */
  let songP
  const decodeSong = () =>
    (songP ??= (async () => {
      const r = await fetch(song.src)
      if (!r.ok) throw Error('song ' + r.status)
      return new OfflineAudioContext(2, 1, 44100).decodeAudioData(await r.arrayBuffer())
    })())
  const video = song.youtube && createTube(song.youtube)
  async function sound() {
    if (ac) return
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    ac = new AC()
    ac.resume()
    master = ac.createGain()
    master.gain.value = 0
    const lim = ac.createDynamicsCompressor()
    lim.threshold.value = -9
    lim.ratio.value = 8
    master.connect(lim).connect(ac.destination)
    room_lp = ac.createBiquadFilter()
    room_lp.type = 'lowpass'
    room_lp.frequency.value = 16000
    const fb = ac.createGain()
    fb.gain.value = 0.8
    room_lp.connect(fb).connect(master)
    FX = fx(ac, room_lp)
    S2 = fx(ac, master)
    rain = S2.rain()
    songLP = ac.createBiquadFilter()
    songLP.type = 'lowpass'
    songLP.frequency.value = 900
    songG = ac.createGain()
    songG.gain.value = 0
    songLP.connect(songG).connect(master)
    master.gain.setTargetAtTime(on ? 0.9 : 0, ac.currentTime, 0.2)
    try {
      const b = await decodeSong()
      songBuf = b
      part = -1
      songPart(P >= 6 ? 1 : 0)
    } catch (e) {
      console.warn('song', e)
    }
  }
  let songBuf,
    part = -1,
    partG /* part 0 is the sad part, repeating; part 1 is the chorus, from midnight on */
  function songPart(n) {
    if (!songBuf || n === part) return
    const t = ac.currentTime,
      first = part < 0
    part = n
    if (!FULLSONG && !first) return
    if (songNode) {
      partG.gain.setTargetAtTime(0, t, n ? 0.03 : 0.4)
      songNode.stop(t + (n ? 0.3 : 2.5))
    }
    partG = ac.createGain()
    partG.gain.setValueAtTime(n || first ? 1 : 0, t)
    if (!n) partG.gain.setTargetAtTime(1, t, 0.6)
    songNode = ac.createBufferSource()
    songNode.buffer = songBuf
    songNode.loop = true
    const C = FULLSONG && FULLSONG.chorus
    songNode.loopStart = FULLSONG ? FULLSONG.start : 0
    songNode.loopEnd = FULLSONG ? (n ? songBuf.duration : C) : songBuf.duration
    songNode.connect(partG).connect(songLP)
    songNode.start(t, FULLSONG ? (n ? C : FULLSONG.start) : 0)
  }
  let S2
  const live = () => ac && on && ac.state === 'running',
    play = (n, ...a) => {
      if (live()) S2[n](ac.currentTime + 0.01, ...a)
    }
  function boom(v, pan = 0, cr = 1) {
    if (live()) FX.burst(ac.currentTime + 0.01, pan, v, cr)
  }
  function mix() {
    if (!live()) return
    songPart(P >= 6 ? 1 : 0)
    const t = ac.currentTime,
      inside = P >= 7,
      cd = P >= 5.1 && P < 6
    const g = (n, v, k = 0.35) => n.setTargetAtTime(v, t, k)
    g(rain.gain, P < 0.7 ? 0.45 : P < 5 ? 0.25 : P < 6 ? 0.12 : inside ? 0.15 : 0)
    const loud = cd ? VOL * 0.3 : VOL
    video?.update({ volume: Math.round(loud * 100), part: P >= 6 ? 1 : 0 })
    g(songG.gain, video?.quiet() ? 0 : loud, cd ? 0.2 : 0.5)
    g(songLP.frequency, cd ? 380 : P >= 6 && P < 7 ? 18000 : P < 1 ? 5200 : inside ? 9000 : 2600)
    g(room_lp.frequency, P >= 7 ? 1100 + 900 * ss(8, 9, P) : 16000)
  }
  function setOn(v) {
    on = v
    $('snd').setAttribute('aria-label', on ? 'បិទសំឡេង' : 'បើកសំឡេង')
    $('snd').setAttribute('aria-pressed', on)
    video?.setOn(on)
    if (ac) {
      ac.resume()
      master.gain.setTargetAtTime(on ? 0.9 : 0, ac.currentTime, 0.12)
    }
  }
  $('snd').onclick = () => {
    if (!ac) {
      setOn(true)
      sound()
    } else setOn(!on)
  }
  document.addEventListener('visibilitychange', () => {
    if (ac) document.hidden ? ac.suspend() : ac.resume()
    video?.setOn(on && !document.hidden)
  })

  $('again').onclick = () => {
    hello = true
    pick.fill(0)
    T0 = -9
    scrollTo(0, 0)
    P = 0
    T = 0
    shown = ''
    for (let s = 0; s < 8; s++) delete setClock[s]
    cS.fill(-9)
    for (let i = 0; i < N; i++) {
      cA[i * 4 + 2] = 0
      cA[i * 4 + 3] = 0.75
    }
    tapMat.uniforms.U.value.forEach((u) => (u.z = -99))
  }
  $('save').onclick = () => {
    draw()
    const c = document.createElement('canvas'),
      s = gl.domElement
    c.width = s.width
    c.height = s.height
    const x = c.getContext('2d')
    x.drawImage(s, 0, 0)
    const w = c.width,
      h = c.height,
      cx = tall ? w / 2 : w * 0.21,
      f = tall ? w * 0.082 : w * 0.031
    const g = x.createLinearGradient(0, h * 0.7, 0, h)
    g.addColorStop(0, '#0000')
    g.addColorStop(1, '#000a')
    if (tall) {
      x.fillStyle = g
      x.fillRect(0, h * 0.7, w, h * 0.3)
    }
    x.textAlign = 'center'
    x.fillStyle = '#fff'
    x.shadowColor = '#000'
    x.shadowBlur = f * 0.4
    x.font = `400 ${f}px Moul`
    x.fillText('សួស្តីឆ្នាំថ្មី 2027', cx, h * (tall ? 0.88 : 0.5))
    x.font = `600 ${f * 0.55}px "Kantumruy Pro"`
    x.fillText('មានឆ្មានៅជាមួយ ក៏គ្រាន់ដែរ', cx, h * (tall ? 0.88 : 0.5) + f * 1.5)
    c.toBlob(async (b) => {
      const F = new File([b], 'happy-new-year-2027.png', { type: 'image/png' })
      if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [F] })) {
        try {
          await navigator.share({ files: [F] })
        } catch {}
        return
      }
      const a = document.createElement('a')
      a.href = URL.createObjectURL(b)
      a.download = F.name
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 9000)
    })
  }
  addEventListener('resize', () => {
    if (innerWidth !== vw || Math.abs(innerHeight - vh) > 90) size()
  })
  size()
  kit(A, tall)
  kit(tall ? 1280 / 720 : 1440 / 810, tall)
  window.film = {
    fx,
    async level() {
      const an = ac.createAnalyser()
      an.fftSize = 32768
      songG.connect(an)
      const all = ac.createAnalyser()
      all.fftSize = 32768
      master.connect(all)
      await new Promise((r) => setTimeout(r, 1100))
      const d = new Float32Array(32768)
      an.getFloatTimeDomainData(d)
      songG.disconnect(an)
      master.disconnect(all)
      const q = new Float32Array(32768)
      all.getFloatTimeDomainData(q)
      let peak = 0,
        z = 0
      for (const x of q) {
        z += x * x
        peak = Math.max(peak, Math.abs(x))
      }
      let e = 0
      for (const x of d) e += x * x
      return {
        part,
        vol: +songG.gain.value.toFixed(3),
        pageDb: Math.round(10 * Math.log10(z / 32768 + 1e-9)),
        peak: +peak.toFixed(2),
        songDb: Math.round(10 * Math.log10(e / 32768 + 1e-9)),
      }
    },
    open,
    get state() {
      return {
        opened,
        sound: ac && ac.state,
        song: !!songNode,
        on,
        stage,
        vol: songG && +songG.gain.value.toFixed(3),
        full: !!FULLSONG,
        part,
        tube: video && { state: video.state, time: video.time, volume: video.volume },
      }
    },
    yOf,
    ride,
    get P() {
      return P
    },
    get dpr() {
      return dpr
    },
    at(p, sec = 3, shut) {
      still = true
      opened = !shut
      fogDone = false
      T0 = -9
      document.documentElement.classList.toggle('shut', !!shut)
      let t0 = T
      P = lastP = p
      flash = 0
      winShadow = true
      for (let i = 0; i < 3; i++) {
        T = sec + i * 0.45
        P = lastP = p
        winDirty = true
        words()
        draw()
      }
    },
    play() {
      still = false
    },
  }
  for (const p of [1.4, 2.6, 3.5, 5.5, 6.5, 8.6, 0]) {
    P = lastP = p
    T = 3
    draw()
  }
  winShadow = false
  shown = ''
  for (let s = 0; s < 8; s++) delete setClock[s]
  for (let i = 0; i < N; i++) {
    cA[i * 4 + 2] = R(-0.6, 0.6)
    cA[i * 4 + 3] = R(0.2, 1.2)
  }
  T = 0
  frame = 0
  winDirty = true
  draw()
  gl.getContext().finish()
  document.body.classList.add('ready')
  decodeSong().catch(() => {})
  requestAnimationFrame((n) => {
    prev = n
    tick(n)
  })
}
