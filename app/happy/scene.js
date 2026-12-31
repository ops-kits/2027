import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { makeToy, C } from './cat.js'
import { K, makeCity, makeName, makeShell, makeSparks } from './light.js'
import { fx } from '../film/fx.js'
import { paintSkyline } from '../film/skyline.js'
import { isMaker, readCode, writeCode } from './link.js'

/* `sha` is the SHA-256 of the owner's key and `search` the part of the address after `?`: see link.js */
export async function startHappy(sha, search) {
  const friend = readCode(search),
    maker = !friend && (await isMaker(sha, search))
  const $ = (i) => document.getElementById(i),
    { min, max, sin, cos, PI, tan, random: rnd } = Math,
    V = (...a) => new T.Vector3(...a)
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches,
    clamp = (v, a = 0, b = 1) => min(b, max(a, v)),
    ss = (a, b, v) => {
      const t = clamp((v - a) / (b - a))
      return t * t * (3 - 2 * t)
    },
    mix = (a, b, t) => a + (b - a) * t
  await Promise.all(
    ['400 60px Koulen', '700 20px "Kantumruy Pro"'].map((f) => document.fonts.load(f, 'Dara 2027 ផាវត្រាឆ្មា')),
  )
  const cv = $('c'),
    gl = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }),
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(30, 1, 0.5, 400),
    title = document.querySelector('h1')
  gl.toneMapping = T.NeutralToneMapping
  gl.shadowMap.enabled = true
  gl.shadowMap.type = T.PCFSoftShadowMap
  scene.environment = new T.PMREMGenerator(gl).fromScene(new RoomEnvironment(), 0.03).texture
  scene.environmentIntensity = 0.55
  const sun = new T.DirectionalLight('#fff4dc', 2.6)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 7, bottom: -5, far: 40 })
  sun.shadow.radius = 7
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.03
  scene.add(sun, sun.target)
  const rim = new T.DirectionalLight('#ff8f6b', 1.4)
  scene.add(rim, rim.target)
  const flash = new T.PointLight('#ffb52e', 0, 0, 1.2)
  scene.add(flash)
  /* the toy stands low on a yellow stage; the river of Phnom Penh is at height 0, far above it */
  const LOW = -90,
    t = makeToy(),
    stage = new T.Group()
  stage.position.y = LOW
  scene.add(stage)
  stage.add(t.all)
  const floor = new T.Mesh(new T.PlaneGeometry(80, 80), new T.ShadowMaterial({ color: '#8a2a00', opacity: 0.34 }))
  floor.rotation.x = -PI / 2
  floor.position.y = -2
  floor.receiveShadow = true
  stage.add(floor)
  const puffs = new T.InstancedMesh(
      new T.SphereGeometry(1, 28, 20),
      new T.MeshStandardMaterial({ color: C.w, roughness: 0.75, emissive: '#fff1d6', emissiveIntensity: 0.22 }),
      60,
    ),
    puff = [],
    dummy = new T.Object3D()
  puffs.frustumCulled = false
  scene.add(puffs)
  const sparks = makeSparks(),
    name = makeName(),
    shells = [0, 1, 2, 0, 2, 0].map(makeShell),
    sky = new T.Group(),
    mirror = new T.Group()
  scene.add(sparks.p, sky, mirror)
  mirror.scale.y = -1
  sky.visible = mirror.visible = false
  let seed = 7
  const pr = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    art = document.createElement('canvas')
  art.width = 2600
  art.height = 1000
  paintSkyline({ W: 2600, H: 1000, R: (a, b) => a + (b - a) * pr(), rnd: pr })(art.getContext('2d'))
  const city = makeCity(art, 1)
  for (const o of [city, name.p, ...shells.map((s) => s.p)]) {
    sky.add(o)
    const m = new T.Points(o.geometry, o.material)
    m.frustumCulled = false
    if (o === city) city.twin = m
    mirror.add(m)
  }
  /* camera frames for any screen */
  let wide, dayZ, nz, nh, nw
  const HALF = tan((15 * PI) / 180) * 2
  function size() {
    const w = innerWidth,
      h = innerHeight,
      a = w / h
    wide = a >= 1
    gl.setPixelRatio(min(devicePixelRatio, 2))
    gl.setSize(w, h, false)
    cam.aspect = a
    cam.updateProjectionMatrix()
    K.value = (h * gl.getPixelRatio()) / HALF
    dayZ = max((wide ? 9 : 11) / HALF, 5.3 / (HALF * a))
    nz = max(13 / HALF, 11 / (HALF * a))
    nh = nz * HALF
    nw = nh * a
    const s = max(nh * 0.52, nw * 0.4) / 1000
    for (const c of [city, city.twin]) c.scale.setScalar(s)
    city.material.uniforms.uS.value = s
    if (at > 3) spell()
  }
  /* sound */
  let ac, S, out, noise
  function audio() {
    if (ac) return ac.resume()
    ac = new AudioContext()
    out = ac.createGain()
    out.gain.value = 0.6
    const c = ac.createDynamicsCompressor()
    out.connect(c).connect(ac.destination)
    S = fx(ac, out)
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate)
    const n = noise.getChannelData(0)
    for (let i = 0; i < n.length; i++) n[i] = rnd() * 2 - 1
  }
  function pop(q, len, v, f) {
    const s = ac.createBufferSource(),
      b = ac.createBiquadFilter(),
      g = ac.createGain()
    s.buffer = noise
    b.type = 'bandpass'
    b.frequency.value = f
    b.Q.value = 0.7
    g.gain.setValueAtTime(v, q)
    g.gain.exponentialRampToValueAtTime(0.0001, q + len)
    s.connect(b).connect(g).connect(out)
    s.start(q, rnd() * 0.5, len)
  }
  /* story: at = -1 waiting, then seconds since the match */
  const BURN = 1.7,
    GO = 2.15,
    BANG = 5
  let at = -1,
    who = '',
    now = 0,
    done = {}
  const once = (k, f) => {
    if (!done[k]) {
      done[k] = true
      f()
    }
  }
  const spell = () => name.spell(who, nw * (wide ? 0.5 : 0.84), nh * 0.19, V(0, nh * 0.36, 0))
  function light() {
    if (at >= 0) return
    audio()
    who = $('to').value.trim() || 'មិត្តភក្តិ'
    $('to').blur()
    $('ask').classList.add('off')
    spell()
    done = {}
    at = calm ? BANG - 0.1 : 0
    spin.v = 0
  }
  const smoke = (p, r, v, life) =>
    puff.length < 60 &&
    puff.push({ p: p.clone(), r: r * (0.7 + rnd() * 0.6), v, a: 0, life: life * (0.8 + rnd() * 0.5) })
  const COL = [
    ['#ffc60b', '#ff6a00'],
    ['#ff3b2f', '#ffb000'],
    ['#fff3c4', '#ffc60b'],
    ['#5fd0ff', '#fffdf5'],
    ['#ff5aa0', '#ffd23b'],
  ]
  let nextShell = 0,
    si = 0
  function shell(big) {
    const s = shells[si++ % shells.length],
      c = COL[(rnd() * COL.length) | 0],
      side = rnd() < 0.5 ? -1 : 1,
      p = big ? V(0, nh * 0.36, -1) : V(side * nw * (0.12 + rnd() * 0.36), nh * (0.3 + rnd() * 0.3), -2 - rnd() * 7)
    s.fire(p, big ? nw * 0.6 : min(nw, nh) * (0.22 + rnd() * 0.16), ...c, nh * (big ? 0.012 : 0.0085))
    flash.position.copy(p).setZ(6)
    flash.color.set(c[0])
    flash.userData.v = big ? 900 : 260
    S.burst(ac.currentTime + 0.02, clamp((p.x / nw) * 2, -1, 1), big ? 1.1 : 0.4, 1)
  }
  /* touch: turn the toy; the cat looks at the pointer */
  const mouse = { x: 0, y: 0 },
    look = { x: 0, y: 0 },
    spin = { a: 0, v: 0 }
  let drag = null,
    seen = -9
  addEventListener('pointermove', (e) => {
    mouse.x = (e.clientX / innerWidth) * 2 - 1
    mouse.y = 1 - (e.clientY / innerHeight) * 2
    seen = now
    if (drag && at < 0) {
      const d = e.clientX - drag.x
      drag.far += Math.abs(d)
      drag.x = e.clientX
      spin.v = d * 0.5
      spin.a += d * 0.009
    }
  })
  cv.onpointerdown = (e) => {
    cv.setPointerCapture(e.pointerId)
    drag = { x: e.clientX, far: 0, typing: e.pointerType === 'touch' && document.activeElement === $('to') }
  }
  cv.onpointerup = () => {
    if (drag && drag.far < 7) {
      if (at < 0 && !drag.typing) light()
      else if (at > BANG + 1.6) shell()
    }
    drag = null
  }
  cv.onpointercancel = () => (drag = null)
  $('ask').onsubmit = (e) => {
    e.preventDefault()
    light()
  }
  $('to').oninput = () => t.write($('to').value.trim())
  function reset(keep) {
    at = -1
    $('end').classList.add('off')
    $('ask').classList.remove('off')
    t.burn(0)
    t.mode(false)
    t.toy.position.set(0, 0, 0)
    t.toy.rotation.set(0, 0, 0)
    t.toy.scale.setScalar(1)
    stage.add(t.all)
    t.all.add(t.toy)
    sky.visible = mirror.visible = false
    puff.length = 0
    spin.a = 0
    flash.userData.v = 0
    if (!keep) {
      $('to').value = ''
      t.write('')
      $('to').focus()
    }
  }
  $('again').onclick = () => reset(!maker)
  $('send').onclick = async () => {
    if (!maker) return
    const u = new URL(location.href)
    u.search = writeCode(who)
    u.hash = ''
    try {
      if (navigator.share && matchMedia('(pointer:coarse)').matches)
        await navigator.share({ title: `ផាវមួយកញ្ចប់ ជូន ${who}`, url: u.href })
      else {
        await navigator.clipboard.writeText(u.href)
        $('send').textContent = 'Copy link ហើយ'
      }
    } catch (e) {
      if (e.name !== 'AbortError') prompt('Link', u.href)
    }
  }
  function finish() {
    $('again').textContent = !maker ? 'មើលម្តងទៀត' : 'ប្តូរឈ្មោះ'
    if (maker) $('send').textContent = `ផ្ញើជូន ${who}`
    $('end').classList.remove('off')
  }
  /* the sky changes ink as the rocket climbs */
  const RAMP = [
      [0, C.y],
      [0.3, '#ff8a1f'],
      [0.52, '#d9261c'],
      [0.74, '#5a1a6e'],
      [1, '#0c1550'],
    ].map(([k, c]) => [k, new T.Color(c)]),
    bg = new T.Color()
  function backdrop(k) {
    let i = 1
    while (i < RAMP.length - 1 && k > RAMP[i][0]) i++
    bg.lerpColors(RAMP[i - 1][1], RAMP[i][1], clamp((k - RAMP[i - 1][0]) / (RAMP[i][0] - RAMP[i - 1][0])))
    gl.setClearColor(bg, k > 0 ? 1 : 0)
  }
  const tip = V(),
    eye = V(),
    aim = V(),
    W0 = V(),
    W1 = V(),
    W2 = V()
  function update(dt) {
    now += dt
    if (at >= 0) at += dt
    const fly = at < GO ? 0 : clamp((at - GO) / (BANG - GO)),
      rise = fly * fly * (1.7 - 0.7 * fly),
      night = at >= BANG
    /* cat */
    const idle = now - seen > 3,
      tx = idle ? sin(now * 0.7) * 0.6 : mouse.x,
      ty = idle ? sin(now * 0.43) * 0.3 : mouse.y,
      wideEye =
        at < 0 ? (now % 4.2 > 4.05 ? -0.35 : 0) : ss(0.9, 1.5, at) * (night ? 1 - ss(BANG + 1.9, BANG + 2.2, at) : 1),
      f = 1 - Math.exp(-dt * 7)
    if (at >= 0 && at < BURN) {
      t.curve.getPointAt(1 - at / BURN, tip)
      look.x += (clamp(tip.x * 0.5) - look.x) * f
      look.y += (-0.9 + at * 0.4 - look.y) * f
    } else {
      look.x += (tx - look.x) * f
      look.y += (ty - look.y) * f
    }
    t.face(look, wideEye)
    t.head.rotation.set(-look.y * 0.22, look.x * 0.5, -look.x * 0.06)
    if (!drag) {
      spin.a += spin.v * dt
      spin.v *= Math.exp(-dt * 2.5)
      if (at >= 0 || Math.abs(spin.v) < 0.25)
        spin.a += (Math.round(spin.a / (2 * PI)) * 2 * PI - spin.a) * (1 - Math.exp(-dt * 3))
    }
    t.all.rotation.y = night ? 0 : spin.a - 0.2 + (at < 0 ? look.x * 0.08 : 0)
    if (!night) t.toy.scale.set(1, 1 + sin(now * 2.4) * 0.006, 1)
    /* fuse */
    if (at >= 0 && at < BURN) {
      t.burn(at / BURN)
      t.all.localToWorld(tip)
      for (let i = 0; i < 5; i++)
        sparks.emit(tip, V(0, 1.5, 1), 3.2, 0.09 + rnd() * 0.1, [C.w, C.r, '#ff7a00'][(rnd() * 3) | 0], 0.32)
      if (rnd() < 0.5) pop(ac.currentTime, 0.03, 0.15 + rnd() * 0.35, 2500 + rnd() * 4500)
      flash.position.copy(tip)
      flash.color.set('#ff9d2e')
      flash.userData.v = 3 + rnd() * 3
    } else if (at >= BURN && !night) t.burn(1)
    /* take off */
    if (at >= BURN && at < GO) {
      t.toy.position.set(sin(at * 90) * 0.05, 0, 0)
      once('hiss', () => S.whistle(ac.currentTime + GO - BURN, BANG - GO, 0, 0.7))
    }
    if (at >= GO && !night) {
      once('smoke', () => {
        for (let i = 0; i < 34; i++) {
          const q = (i / 34) * 6.283
          smoke(
            V(cos(q) * 1.6, LOW + 0.1 - rnd() * 1.6, sin(q) * 1.2 + 0.3),
            0.85,
            V(cos(q) * 5, 0.8 + rnd() * 2, sin(q) * 3.4),
            1.3,
          )
        }
        for (let i = 0; i < 26; i++) pop(ac.currentTime + i * 0.035, 0.08, 0.6, 400 + rnd() * 1500)
      })
      t.toy.position.set(sin(at * 13) * 0.1 * fly, rise * (nh * 0.36 - LOW), 0)
      t.toy.rotation.set(0, sin(at * 5) * 0.5 * fly, sin(at * 9) * 0.05)
      t.rocket.getWorldPosition(W0)
      W0.y -= 0.8
      if (!done.trail) {
        done.trail = true
        W1.copy(W0)
      }
      for (let i = 0; i < 16; i++)
        sparks.emit(
          W2.lerpVectors(W1, W0, rnd()),
          V(0, -9, 0),
          2.6,
          0.14 + rnd() * 0.24,
          [C.w, C.y, '#ff7a00', C.r][(rnd() * 4) | 0],
          0.5,
        )
      W1.copy(W0)
      if (fly < 0.9 && rnd() < 0.55) smoke(W0.clone().add(V(rnd() - 0.5, -0.5, -0.4)), 0.3, V(rnd() - 0.5, -2, 0), 0.7)
    }
    /* bang */
    if (night)
      once('bang', () => {
        sky.visible = mirror.visible = true
        name.u.uT.value = 0
        city.material.uniforms.uIn.value = 0
        shell(true)
        for (let i = 0; i < 24; i++) pop(ac.currentTime + 0.2 + i * 0.05, 0.07, 0.3, 700 + rnd() * 3000)
        nextShell = BANG + 1.7
        puff.length = 0
        t.mode(true)
        scene.add(t.toy)
        setTimeout(finish, 2600)
        S.meow(ac.currentTime + 2.4)
      })
    if (night) {
      const q = at - BANG
      name.u.uT.value += dt
      const cu = city.material.uniforms
      cu.uT.value += dt
      cu.uIn.value = ss(0.15, 2.3, q)
      if (at > nextShell && !calm) {
        shell()
        nextShell = at + 0.45 + rnd() * 0.6
      }
      const s = nh * (wide ? 0.034 : 0.027),
        land = 1 - Math.exp(-max(0, q - 0.9) * 0.9)
      t.toy.scale.setScalar(s)
      t.toy.position.set(
        (wide ? -0.33 : -0.27) * nw * 0.82 + sin(now * 0.8) * nh * 0.012,
        mix(nh * 0.95, nh * (wide ? 0.13 : 0.055), land) + sin(now * 1.1) * nh * 0.006,
        nz * 0.14,
      )
      t.toy.rotation.set(0, 0.25 + sin(now * 0.5) * 0.25, sin(now * 0.8 + 1) * 0.09)
      name.u.uM.value.set(
        ...(idle || calm
          ? [999, 999, 0]
          : [cam.position.x + (mouse.x * nw) / 2, cam.position.y + (mouse.y * nh) / 2, 0]),
      )
    }
    for (const s of shells) s.u.uT.value += dt
    flash.userData.v = (flash.userData.v || 0) * Math.exp(-dt * 3.2)
    flash.intensity = flash.userData.v
    for (let i = puff.length; i--;) {
      const p = puff[i]
      p.a += dt / p.life
      p.p.addScaledVector(p.v, dt)
      p.v.multiplyScalar(Math.exp(-dt * 2.4))
      if (p.a >= 1) puff.splice(i, 1)
    }
    for (let i = 0; i < 60; i++) {
      const p = puff[i]
      dummy.scale.setScalar(p ? p.r * ss(0, 0.18, p.a) * (1 - ss(0.35, 1, p.a)) + 1e-4 : 1e-4)
      if (p) dummy.position.copy(p.p)
      dummy.updateMatrix()
      puffs.setMatrixAt(i, dummy.matrix)
    }
    puffs.instanceMatrix.needsUpdate = true
    sparks.step(dt)
    /* camera */
    const h = nh * 0.36 - LOW,
      ty0 = rise * h,
      back = ss(0.62, 1, fly),
      dy = wide ? 0.45 : 1.35,
      kick = night
        ? 0.12 * nh * 0.12 * Math.exp(-(at - BANG) * 5) * sin(at * 60)
        : at > GO
          ? 0.05 * sin(at * 50) * (1 - fly)
          : 0
    eye.set(look.x * -0.5, LOW + dy + 2.1 + ty0, dayZ)
    aim.set(0, LOW + dy + ty0, 0)
    if (back > 0) {
      const yaw = night && !calm ? sin(now * 0.22) * 0.06 + look.x * 0.09 : 0
      eye.lerp(W0.set(sin(yaw) * nz, nh * 0.16 + (night ? look.y * nh * 0.012 : 0), cos(yaw) * nz), back)
      aim.lerp(W0.set(0, nh * 0.16, 0), back)
    }
    cam.position.copy(eye)
    cam.position.y += kick
    cam.lookAt(aim)
    backdrop(night ? 1 : rise ** 0.62 * 0.999)
    title.style.transform = `translate(${look.x * (at < 0 ? -6 : 0)}px,${fly * 420}vh)`
    title.style.visibility = fly > 0.25 ? 'hidden' : ''
    const base = night ? t.toy.position : W0.set(0, LOW + ty0, 0)
    sun.position.copy(base).add(V(-5, 10, 8))
    sun.target.position.copy(base)
    rim.position.copy(base).add(V(6, 3, -6))
    rim.target.position.copy(base)
    sun.intensity = mix(2.6, 1.5, back)
    rim.intensity = mix(1.4, 3, back)
  }
  let last = performance.now()
  size()
  addEventListener('resize', size)
  t.mode(false)
  if (!maker) {
    document.body.classList.add('friend')
    $('to').value = friend || 'មិត្តភក្តិ'
    $('to').disabled = true
    $('ask').querySelector('button').textContent = 'អុជផាវ'
    t.write($('to').value)
  }
  const draw = () => gl.render(scene, cam)
  let manual = false
  function tick(n) {
    const dt = clamp((n - last) / 1000, 0, 0.05)
    last = n
    if (!manual) {
      update(dt)
      draw()
    }
    requestAnimationFrame(tick)
  }
  update(0.016)
  draw()
  cv.classList.add('on')
  $('ask').classList.remove('off')
  requestAnimationFrame(tick)
  window.happy = {
    get at() {
      return at
    },
    get sound() {
      return ac?.state
    },
    get tris() {
      return gl.info.render.triangles
    },
    friend,
    maker,
    jump(v) {
      manual = true
      while (at < v) update(1 / 60)
      draw()
    },
    play() {
      manual = false
    },
    light,
    ...(maker && { code: writeCode }),
  }
}
