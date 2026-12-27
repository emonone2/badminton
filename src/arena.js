import { scuffs } from './surfaces.js'
import { courtNet } from './net.js'
import { lighting, courtLamps } from './lighting.js'
import { makeCrowd } from './crowd.js'
import { makeCampus } from './campus.js'
import * as T from 'three'
import { V, group, box, graphic, shape, panel, rod, decal, paint } from './model.js'
const PI = Math.PI
function rand(seed = 11) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
function floorMap(c, w, h) {
  const r = rand()
  c.fillStyle = '#8b5630'
  c.fillRect(0, 0, w, h)
  for (let y = 0; y < h; y += 26) {
    for (let x = -r() * 380; x < w; x += 380) {
      const b = Math.floor(r() * 28) - 7
      c.fillStyle = 'rgb(' + (211 + b) + ',' + (164 + b) + ',' + (114 + b) + ')'
      c.fillRect(x, y, 379, 25)
      c.fillStyle = '#ffecbe55'
      c.fillRect(x, y, 380, 1)
      for (let q = 0; q < 25; q++) {
        c.fillStyle = r() > 0.52 ? '#7c431518' : '#fff4c61c'
        c.fillRect(x + r() * 275, y + r() * 26, 100 * r(), 0.4 + r() * 0.6)
      }
    }
  }
  for (let q = 0; q < 19500; q++) {
    c.fillStyle = '#5e391a14'
    c.fillRect(r() * w, r() * h, r() * 6, r() * 3)
  }
  const g = c.createLinearGradient(0, 0, 0, h)
  for (let [s, col] of [
    [0, '#1c182588'],
    [0.15, '#25191d40'],
    [0.46, '#49220c00'],
    [0.56, '#43140000'],
    [0.74, '#21172234'],
    [1, '#15101b88'],
  ])
    g.addColorStop(s, col)
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
  // Regulation doubles and singles lines, singles service boxes.
  c.save()
  c.translate(w / 2, h / 2)
  c.scale(w / 7.55, h / 14.7)
  scuffs(c, r, false)
  c.strokeStyle = '#fffbe9'
  c.lineWidth = 0.042
  c.beginPath()
  for (let s of [-1, 1]) {
    for (let x of [2.59, 3.05]) {
      c.moveTo(s * x, -6.7)
      c.lineTo(s * x, 6.7)
    }
    for (let z of [1.98, 5.94, 6.7]) {
      c.moveTo(-3.05, z * s)
      c.lineTo(3.05, z * s)
    }
    c.moveTo(0, s * 1.98)
    c.lineTo(0, s * 6.7)
  }
  c.stroke()
  c.restore()
}
function facade(c, w, h) {
  const r = rand()
  c.fillStyle = '#3b3740'
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 9; i++) {
    let x = i * 180 - 30
    c.fillStyle = ['#5c4f4e', '#403d43', '#514749', '#413d43'][i % 4]
    c.fillRect(x, 0, 178, h)
    for (let j = 0; j < 3; j++) {
      let y = 45 + j * 193
      c.fillStyle = '#1a1721'
      c.fillRect(x + 22, y - 5, 135, 123)
      c.fillStyle = r() > 0.76 ? '#977555' : r() > 0.5 ? '#564944' : '#343341'
      c.fillRect(x + 26, y, 126, 116)
      c.fillStyle = '#252330'
      for (let k = 0; k < 12; k++) c.fillRect(x + 28 + k * 11, y, 3, 116)
      c.fillRect(x + 26, y + 68, 124, 3)
      c.fillRect(x + 77, y, 10, 116)
      c.fillStyle = '#24202a'
      c.fillRect(x, y + 124, 180, 24)
    }
    c.fillStyle = i % 3 === 1 ? '#353139' : '#78604b'
    c.fillRect(x + 6, 648, 168, 360)
    for (let n = 0; n < 44; n++) {
      c.fillStyle = '#2a232c88'
      c.fillRect(x + 7, 690 + n * 7, 166, 3)
    }
    c.fillStyle = i % 2 ? '#293337' : '#782e21'
    c.fillRect(x, 615, 179, 54)
    c.fillStyle = '#dfa760'
    c.font = '700 24px Game'
    c.textAlign = 'center'
    c.fillText(['চায়ের দোকান', 'নিউ স্টোর', 'খেলা ঘর'][i % 3], x + 90, 652)
  }
  for (let q = 0; q < 45000; q++) {
    c.fillStyle = '#120d161a'
    c.fillRect(r() * w, r() * h, 3 + r() * 6, 1 + r() * 6)
  }
}
function banner(c, w, h, bn, arena) {
  c.fillStyle = ['#942223', '#143c53', '#202f64'][arena]
  c.fillRect(0, 0, w, h)
  c.strokeStyle = '#f9b961'
  c.lineWidth = 5
  c.strokeRect(8, 8, w - 16, h - 16)
  c.fillStyle = '#ffce82'
  c.font = '700 57px Game'
  c.textAlign = 'center'
  c.fillText(
    bn
      ? ['শীতকালীন ব্যাডমিন্টন টুর্নামেন্ট', 'ইনডোর ব্যাডমিন্টন কাপ', 'নাইট ব্যাডমিন্টন লীগ'][arena]
      : ['WINTER BADMINTON CUP', 'INDOOR BADMINTON CUP', 'MIDNIGHT LEAGUE'][arena],
    w / 2,
    80,
  )
  c.font = '600 29px Game'
  c.fillStyle = '#fff4de'
  c.fillText(bn ? 'আয়োজনে • পাড়ার তরুণ সমাজ' : 'D H A K A   •   S P O R T S   C L U B', w / 2, 127)
}
function batch(root) {
  const collections = new Map()
  root.updateWorldMatrix(true, true)
  root.traverse((m) => {
    if (!m.isMesh || m.isInstancedMesh || m.material.transparent || m.parent.userData.animated) return
    const key = m.geometry.id + ':' + m.material.id
    if (!collections.has(key)) collections.set(key, [])
    collections.get(key).push(m)
  })
  for (let list of collections.values()) {
    if (list.length < 3) continue
    const mesh = new T.InstancedMesh(list[0].geometry, list[0].material, list.length)
    list.forEach((item, i) => {
      mesh.setMatrixAt(i, item.matrixWorld)
      item.removeFromParent()
    })
    root.add(mesh)
  }
}
function glowMap(c, w, h) {
  const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
  for (let [at, a] of [
    [0, 1],
    [0.04, 0.96],
    [0.083, 0.54],
    [0.17, 0.25],
    [0.3, 0.115],
    [0.63, 0.041],
    [1, 0],
  ])
    g.addColorStop(at, 'rgba(255,255,255,' + a + ')')
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
}
const warm = [0xffaf24, 0xffb628, 0xffaa16]
export function makeArena(scene, lite) {
  const halo = graphic(256, 256, glowMap)
  function flare(p, x, y, z, color, w, opacity = 1) {
    let light = new T.Sprite(
      new T.SpriteMaterial({
        map: halo,
        color,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        opacity,
        fog: false,
      }),
    )
    light.position.set(x, y, z)
    light.scale.set(w, w, 1)
    light.renderOrder = 4
    p.add(light)
    return light
  }
  const updateNet = courtNet(scene)
  const poles = group(scene)
  const setLamps = courtLamps(poles)
  batch(poles)
  poles.traverse((m) => {
    if (m.isMesh) m.castShadow = true
  })
  const sun = new T.DirectionalLight(0xffe1b4, 1.49)
  sun.position.set(2, 6, -5)
  const sky = new T.HemisphereLight(0xfff2df, 0xffbf94, 1.15)
  scene.add(sky, sun)
  // Only static geometry enters this depth pass. The players have separate
  // articulated projected shadows that follow every swing on all devices.
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -13, right: 13, bottom: -13, top: 13, near: 0.3, far: 64 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = 0.028
  sun.shadow.bias = -0.0003
  function simplify(root) {
    if (!lite) return
    const replace = new Map()
    root.traverse((m) => {
      if (m.material?.map) m.material.map.anisotropy = 1
      if (m.material?.isMeshStandardMaterial) {
        if (!replace.has(m.material))
          replace.set(
            m.material,
            new T.MeshLambertMaterial({
              color: m.material.color,
              map: m.material.map,
              vertexColors: m.material.vertexColors,
              emissive: m.material.emissive,
              emissiveMap: m.material.emissiveMap,
            }),
          )
        m.material = replace.get(m.material)
      }
    })
  }

  // The street venues share one court. Build it or the Hall on first
  // selection so a launch never pays for both worlds and their textures.
  function makeStreet() {
    const r = rand(),
      world = group(scene),
      court = group(world)
    const ground = graphic(1024, 2048, floorMap)
    const wood = panel(
      court,
      new T.MeshStandardMaterial({ map: ground, roughness: 0.53, bumpMap: ground, bumpScale: 0.003 }),
      0,
      0,
      0,
      7.55,
      14.7,
    )
    wood.rotation.x = -PI / 2
    const outside = graphic(1024, 1024, (c, w, h) => {
      c.fillStyle = '#463e39'
      c.fillRect(0, 0, w, h)
      for (let q = 0; q < 50000; q++) {
        c.fillStyle = r() < 0.5 ? '#9587784d' : '#211d1d59'
        c.fillRect(r() * w, r() * h, r() * 3, r() * 4)
      }
    })
    outside.wrapS = outside.wrapT = T.RepeatWrapping
    outside.repeat.set(5, 5)
    panel(court, new T.MeshLambertMaterial({ map: outside }), 0, -0.017, 0, 45, 42).rotation.x = -PI / 2
    for (const s of [-1, 1]) {
      const x = s * 3.13
      box(court, 0x483023, x, 0.8, 0, 0.046, 1.6, 0.048)
      box(court, 0xfab751, x, 1.57, 0, 0.065, 0.08, 0.065)
      box(court, 0x3f302a, x, 0.022, 0, 0.21, 0.045, 0.21)
      rod(court, 0x816952, V(x, 1.56, 0), V(x + s * 0.72, 0.01, 0), 0.009)
    }
    const walls = group(world),
      seats = group(world)
    const map = graphic(1590, 1024, facade)
    const sign = new T.MeshLambertMaterial({ map })
    for (let i = 0; i < 3; i++) {
      let w = group(walls)
      if (i) {
        w.position.set(i === 1 ? 8.6 : -8.6, 0, 0)
        w.rotation.y = i === 1 ? -PI / 2 : PI / 2
      } else w.position.z = -10.4
      panel(w, sign, 0, 6.8, 0, 21.5, 13.6)
      for (let n = 0; n < 4; n++) {
        box(w, 0x332c32, 0, 5.35 + n * 2.55, 0.24, 21.5, 0.25, 0.82)
        box(w, 0x4a3e38, 0, 4, 0.28, 21.5, 0.16, 1.1)
      }
      for (let j = -4; j <= 4; j++) box(w, 0x3f3431, j * 2.35, 2, 0.18, 0.12, 4, 0.35)
    }
    for (let j = 0; j < 7; j++) {
      const z = -8.7 - j * 0.94
      box(seats, 0x242637, 0, 0.35 * j, z, 19, 0.66, 1.03)
      for (let i = -13; i <= 13; i++) {
        const x = i * 0.66
        box(seats, j % 2 ? 0x773830 : 0x1c3850, x, 0.49 + j * 0.35, z, 0.51, 0.51, 0.46)
        box(seats, j % 2 ? 0x99463a : 0x215781, x, 0.784 + j * 0.35, z - 0.19, 0.51, 0.54, 0.08)
      }
    }
    box(seats, 0x1f2c43, 0, 7, -15.51, 34, 11, 0.65)
    const stadiumLights = new T.MeshBasicMaterial()
    for (let i = -8; i <= 8; i++) {
      let x = i * 1.48
      box(seats, 0x627595, x, 6.53, -15, 0.084, 8, 0.37)
      box(seats, 0x33435e, x, 7.27, -9, 0.15, 0.28, 12)
      if (i % 2 === 0) {
        box(seats, 0x222130, x, 6.19, -12.5, 1.28, 0.68, 0.42)
        for (let j = 0; j < 5; j++)
          box(seats, stadiumLights, x + (j - 2) * 0.239, 6.19, -12.25, 0.17, 0.45, 0.078)
        flare(seats, x, 6.17, -12.05, 0xffac29, 4.45, 0.9)
      }
    }
    for (let j = 0; j < 3; j++) box(seats, 0x98b2cc, 0, 4.02 + j * 0.18, -15, 32, 0.079, 0.1)
    for (let s of [-1, 1]) {
      box(seats, 0x17293e, s * 9.14, 4, 0, 0.3, 9, 30)
      for (let i = 0; i < 12; i++) {
        box(seats, 0x3d6185, s * 8.89, 3.55, i * 2 - 13, 0.25, 7, 0.08)
        box(seats, stadiumLights, s * 8.66, 5.35, i * 2 - 13, 0.1, 0.062, 1.81)
      }
    }
    let label = panel(world, new T.MeshBasicMaterial(), 0, 3.51, -8.61, 6.22, 1.09)
    for (const s of [-1, 1]) box(world, 0x87583a, s * 3.08, 2, -8.69, 0.056, 4.03, 0.055)
    // Two tea stands at the street corners, lit behind the spectators.
    const stands = group(walls),
      stall = graphic(512, 256, (c, w, h) => {
        const g = c.createRadialGradient(265, 30, 0, 265, 30, 230)
        g.addColorStop(0, '#ffe9a7')
        g.addColorStop(1, '#663c2b')
        c.fillStyle = g
        c.fillRect(0, 0, w, h)
        for (let j = 1; j <= 3; j++) {
          c.fillStyle = '#3c2c26'
          c.fillRect(0, j * 84, w, 9)
          for (let k = 0; k < 20; k++) {
            c.fillStyle = ['#91422b', '#49625b', '#773136', '#bf8446'][k % 4]
            c.fillRect(k * 26, j * 84 - 36, 19, 36)
            c.fillRect(k * 26 + 5, j * 84 - 42, 10, 8)
            c.fillStyle = '#ffe4a281'
            c.fillRect(k * 26 + 3, j * 84 - 29, 5, 20)
          }
        }
      })
    for (let s of [-1, 1]) {
      const kiosk = group(stands, s * 6.78, 0, -5.52)
      kiosk.rotation.y = -s * 0.74
      box(kiosk, 0x81432a, 0, 0.5, 0, 3.25, 1, 1.46)
      panel(kiosk, new T.MeshBasicMaterial({ map: stall }), 0, 1.77, -0.62, 3.18, 1.64)
      for (let i = 0; i < 9; i++) {
        box(kiosk, i % 2 ? 0xb95027 : 0xe59e53, (i - 4) * 0.4, 2.72, 0, 0.4, 0.14, 2.12).rotation.x = 0.15
        box(kiosk, 0xdec394, (i - 4) * 0.28, 1.15, 0.46, 0.13, 0.23, 0.14)
      }
      box(kiosk, paint(0xffefb2, false), 0, 2.39, 0.47, 1.66, 0.066, 0.068)
      flare(kiosk, 0, 2.29, 0.6, 0xffac49, 4, 0.59)
      for (let x of [-1.58, 1.58]) box(kiosk, 0x513125, x, 1.37, 0.39, 0.057, 2.56, 0.064)
    }
    const bulbs = [],
      colors = []
    for (let n = 0; n < 5; n++) {
      let z = -4 - n * 1.45,
        y = 7.4 + r() * 1.4
      const points = []
      for (let j = 0; j <= 52; j++) {
        let x = (j - 26) * 0.36
        let v = V(x, y - 1.31 + Math.pow(x / 8, 2) * 1.4 + 0.06 * x * (n - 2), z)
        points.push(v)
        if (n === 1 || n === 3) {
          const col = [0xfc9683, 0x8cfad0, 0xffcc70, 0x8bbcff][j % 4]
          box(world, paint(col, false), v.x, v.y - 0.039, z, 0.055, 0.094, 0.05)
          bulbs.push(v.x, v.y - 0.039, z + 0.045)
          colors.push(...new T.Color(col).toArray())
        }
      }
      shape(world, new T.TubeGeometry(new T.CatmullRomCurve3(points), 45, 0.019, 4), 0x100e18, 0, 0, 0)
    }
    const strings = new T.BufferGeometry()
    strings.setAttribute('position', new T.Float32BufferAttribute(bulbs, 3))
    strings.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    world.add(
      new T.Points(
        strings,
        new T.PointsMaterial({
          size: 1.04,
          transparent: true,
          map: halo,
          vertexColors: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
          fog: false,
        }),
      ),
    )
    let dust = new T.BufferGeometry(),
      p = []
    for (let j = 0; j < 280; j++) p.push(r() * 14 - 7, r() * 8, r() * 15 - 7)
    dust.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    const specks = new T.Points(
      dust,
      new T.PointsMaterial({
        size: 0.022,
        transparent: true,
        opacity: 0.44,
        color: 0xffdfa2,
        depthWrite: false,
      }),
    )
    world.add(specks)

    batch(seats)
    batch(walls)
    simplify(world)
    return { world, walls, seats, label, stadiumLights, specks }
  }
  function makeHall() {
    // Keep the same tree and planter layout regardless of selection order.
    const hall = makeCampus(scene, rand(1221916794), lite, flare)
    const campus = hall.root
    batch(campus)
    campus.traverse((m) => {
      if (!m.isMesh || m.material.transparent) return
      m.castShadow = m.geometry.type !== 'PlaneGeometry' || m.material.alphaTest > 0
      m.receiveShadow = !m.material.alphaTest
    })

    simplify(campus)
    return hall
  }
  simplify(poles)
  let hall, street
  scene.background = new T.Color(0x141520)
  scene.fog = new T.Fog(0x2b2631, 14, 34)
  // Independent fill on the athletes and stands when the lamps are behind them.
  const rim = new T.DirectionalLight(0xffdeba, 0)
  rim.position.set(3, 5, 11)
  scene.add(rim)
  let rimPower
  const audience = makeCrowd(scene, rand(149), lite)
  let current = ''
  function set(arena, bn, time, depth) {
    const key = [arena, bn, time, depth].join('-')
    if (current === key) return
    current = key
    setLamps(time)
    const outdoor = arena === 3
    if (outdoor && !hall) hall = makeHall()
    if (!outdoor && !street) street = makeStreet()
    if (street) street.world.visible = !outdoor
    if (hall) hall.root.visible = outdoor
    const light = lighting[time]
    scene.background.setHex(light.background)
    sky.color.setHex(light.sky)
    sky.groundColor.setHex(light.bounce)
    sky.intensity = light.fill
    sun.color.setHex(light.sun)
    sun.intensity = light.power
    sun.position.set(...light.position)
    sun.castShadow = outdoor
    rim.color.setHex([0xffefcd, 0xffc094, 0xc3d5ff][time])
    rimPower = outdoor ? [0.12, 0.76, 0.88][time] : 0.35
    scene.fog.color.setHex(light.haze)
    scene.fog.near = light.near
    scene.fog.far = light.far
    if (outdoor) {
      hall.illuminate(time, depth)
      return
    }
    // Preserve the street and stadium lighting rigs. Daylight and the
    // cooler evening fill mix with the venue-specific overhead fixtures.
    if (time === 2) {
      sky.color.setHex(0xfff2df)
      sky.groundColor.setHex(0xffbf94)
      sky.intensity = 0.81
      sun.position.set(2, 6, -5)
      sun.color.setHex(0xffe1b4)
      sun.intensity = 1.08
      scene.fog.color.setHex([0x302a33, 0x1b2535, 0x1a2351][arena])
      scene.fog.near = arena === 2 ? 10 : 14
      scene.fog.far = arena === 1 ? 40 : 34
    }
    const { walls, seats, label, stadiumLights } = street
    walls.visible = arena !== 1
    seats.visible = arena === 1
    label.material.map?.dispose()
    label.material.map = graphic(942, 166, (c, w, h) => banner(c, w, h, bn, arena))
    label.material.needsUpdate = true
    const tint = [0xfff5cd, 0xffab61, warm[arena]][time]
    stadiumLights.color.setHex(tint)
  }
  return {
    set,
    update(t, game, venue, netColor) {
      updateNet(game, venue, netColor)
      rim.intensity = rimPower + (game.replaying ? 1.15 * (1 - game.progress) : 0)
      audience(t, game, venue)
      if (venue === 3) hall.wind.value = t
      else street.specks.position.y = Math.sin(t * 0.48) * 0.42
    },
  }
}
