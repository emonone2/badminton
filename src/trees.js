import * as T from 'three'
import { graphic, V, shape } from './model.js'

const tau = Math.PI * 2

// Draw branching sprays with tapered blades and a lighter fold along each
// midrib. The gaps between groups of leaves also cut out the shadow map.
function spray(r) {
  const tex = graphic(512, 512, (c) => {
    function leaf(x, y, angle, length, tone) {
      c.save()
      c.translate(x, y)
      c.rotate(angle)
      const width = length * (0.14 + 0.09 * r())
      const end = (r() - 0.5) * width
      c.fillStyle = tone
      c.beginPath()
      c.moveTo(0, 0)
      c.bezierCurveTo(length * 0.24, -width, length * 0.55, -width, length, end)
      c.bezierCurveTo(length * 0.63, width, length * 0.17, width, 0, 0)
      c.fill()
      c.fillStyle = '#ffffab42'
      c.beginPath()
      c.moveTo(0, 0)
      c.bezierCurveTo(length * 0.24, -width, length * 0.55, -width, length, end)
      c.quadraticCurveTo(length * 0.56, -width * 0.17, 0, 0)
      c.fill()
      c.restore()
    }
    const colors = ['#294938', '#33593c', '#466438', '#557535', '#719044', '#8d9c4c', '#afbe61']
    for (let j = 0; j < 17; j++) {
      const a = j * 2.399 + 0.14 * r()
      const reach = 102 + r() * 82
      const startX = 256 + (r() - 0.5) * 64,
        startY = 260 + (r() - 0.5) * 64
      for (let k = 0; k < 7; k++) {
        const t = (k + 1) / 7
        const x = startX + Math.cos(a) * reach * t,
          y = startY + Math.sin(a) * reach * t
        c.lineWidth = 3 - 2 * t
        c.strokeStyle = '#50482d'
        c.beginPath()
        c.moveTo(x - (Math.cos(a) * reach) / 7, y - (Math.sin(a) * reach) / 7)
        c.lineTo(x, y)
        c.stroke()
        for (const s of [-1, 1]) {
          const branch = a + s * (0.48 + r() * 0.62)
          const v = Math.min(6, Math.floor(r() * 3.5 + t * 1.7 + j * 0.085))
          leaf(x, y, branch, 25 + 32 * r(), colors[v])
          if (k % 2 === 1)
            leaf(
              x + Math.cos(branch) * 16,
              y + Math.sin(branch) * 16,
              branch + s * 0.56,
              19 + 30 * r(),
              colors[v],
            )
        }
      }
    }
  })
  tex.anisotropy = 2
  return tex
}

function bark(r) {
  const map = graphic(256, 512, (c, w, h) => {
    c.fillStyle = '#675346'
    c.fillRect(0, 0, w, h)
    for (let n = 0; n < 2800; n++) {
      const x = r() * w,
        y = r() * h,
        l = 5 + r() * 110
      c.lineWidth = 0.5 + r() * 3
      c.strokeStyle = r() > 0.42 ? '#271e1b36' : '#b8aa862e'
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x + 7 * r() - 3, y + l * 0.55, x + 6 * r() - 3, y + l)
      c.stroke()
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({
    map,
    roughness: 0.98,
    bumpMap: map,
    bumpScale: 0.025,
    vertexColors: true,
  })
}

// Sweep non-circular rings along each branch. Trunks, buttress roots and
// smaller boughs all share a single indexed mesh.
function wood(root, r) {
  const pos = [],
    normal = [],
    uv = [],
    rgb = [],
    idx = []
  function grow(points, radii, sides = 7) {
    const base = pos.length / 3,
      axis = points.at(-1).clone().sub(points[0]).normalize()
    let across = V()
      .crossVectors(axis, Math.abs(axis.z) < 0.88 ? V(0, 0, 1) : V(1, 0, 0))
      .normalize()
    const grain = r() * tau
    let v = r()
    points.forEach((point, i) => {
      const tangent = points[Math.min(i + 1, points.length - 1)]
        .clone()
        .sub(points[Math.max(0, i - 1)])
        .normalize()
      const along = V().crossVectors(tangent, across).normalize()
      across = V().crossVectors(along, tangent)
      if (i) v += point.distanceTo(points[i - 1]) * 0.48
      for (let j = 0; j <= sides; j++) {
        const theta = (tau * j) / sides
        const direction = across
          .clone()
          .multiplyScalar(Math.cos(theta))
          .addScaledVector(along, Math.sin(theta))
        const ridge = 0.98 + 0.11 * Math.sin(5 * theta + grain) + 0.058 * Math.sin(3 * theta + i * 0.4)
        const vertex = point.clone().addScaledVector(direction, radii[i] * ridge)
        pos.push(vertex.x, vertex.y, vertex.z)
        normal.push(direction.x, direction.y, direction.z)
        uv.push(j / sides, v)
        const shade = (point.y < 0.18 ? 0.44 : point.y > 3 ? 0.71 : 1) * ridge
        rgb.push(shade, shade, shade)
        if (i && j) {
          const d = base + i * (sides + 1) + j,
            a = d - sides - 2
          idx.push(a, a + 1, d, d, d - 1, a)
        }
      }
    })
  }
  function finish() {
    const g = new T.BufferGeometry()
    for (const [key, array, n] of [
      ['position', pos, 3],
      ['normal', normal, 3],
      ['uv', uv, 2],
      ['color', rgb, 3],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(array, n))
    g.setIndex(idx)
    shape(root, g, bark(r), 0, 0, 0)
  }
  return { grow, finish }
}

function branches(x, y, z, a, length, rise) {
  return V(x + Math.cos(a) * length, y + rise, z + Math.sin(a) * length)
}

export function plantTrees(root, r, lite) {
  const { grow, finish } = wood(root, r)
  const patches = [],
    silhouettes = [],
    trunks = []
  const wind = { value: 0 }
  const treeSites = [
    [6.3, -10.7],
    [9.1, -5.6],
    [8.7, 1],
    [9.8, 6.7],
    [12, -14],
    [14, -3],
    [17, 1],
    [4.6, -17],
  ]
  for (const [x, z] of treeSites) {
    const girth = 0.27 + 0.17 * r()
    const h = 2.36 + 1.03 * r()
    const base = V(x, -0.11, z)
    const fork = V(x + r() * 0.59 - 0.38, h, z + r() * 0.69 - 0.34)
    trunks.push({ x, z, girth })
    grow(
      [base, V(x, 0.26, z), V(x - 0.04, 1.4, z + 0.04), fork, fork.clone().add(V(0.15, 1.4, 0.28))],
      [girth * 1.84, girth * 1.16, girth, girth * 0.83, girth * 0.49],
      14,
    )
    for (let n = 0; n < 7; n++) {
      const a = (tau * n) / 7 + r() * 0.4
      grow(
        [
          V(x, 0.55, z),
          branches(x, 0, z, a, girth * 1.35, 0.12),
          branches(x, 0, z, a + 0.25, girth * 2.68, -0.08),
        ],
        [girth * 0.58, girth * 0.38, 0.045],
      )
    }
    for (let j = 0; j < 10; j++) {
      const a = j * 2.399 + r() * 0.46
      const start = fork.clone().add(V(0, j * 0.094 - 0.24, 0))
      const spread = 1.42 + r() * 1.43
      const high = 1.6 + 2.4 * r() - spread * 0.19
      const mid = branches(start.x, start.y, start.z, a - 0.19, spread * 0.55, high * 0.32)
      const tip = branches(start.x, start.y, start.z, a, spread, high)
      grow(
        [
          start,
          mid,
          mid
            .clone()
            .lerp(tip, 0.57)
            .add(V(0.11, -0.14, 0.04)),
          tip,
        ],
        [girth * 0.47, 0.137, 0.092, 0.048],
      )
      for (let k = 0; k < 4; k++) {
        const angle = a + (k - 1.5) * 1.34
        const from = k % 2 ? tip : mid.clone().lerp(tip, 0.58)
        const end = branches(from.x, from.y, from.z, angle, 0.4 + r() * 0.88, 0.23 + r() * 0.98)
        grow(
          [
            from,
            from
              .clone()
              .lerp(end, 0.5)
              .add(V(-0.12, -0.11, 0.09)),
            end,
          ],
          [0.069, 0.045, 0.013],
          5,
        )
        silhouettes.push(end)
        const n = lite ? 2 : 4
        for (let p = 0; p < n; p++) {
          const yaw = p * 2.399 + angle
          const center = branches(end.x, end.y, end.z, yaw, 0.32 + 0.49 * r(), r() * 0.95 - 0.38)
          const width = 1.42 + r() * 1.36
          const shade = 0.52 + r() * 0.37 + Math.min(0.32, (center.y - 3) * 0.072)
          patches.push({ center, yaw, tilt: (r() - 0.56) * 2.18, width, shade })
        }
      }
    }
  }
  finish()
  // Curved leaf surfaces intercept light in different directions. Instance
  // one crown geometry and bend the exposed tips in the vertex shader.
  const geo = new T.PlaneGeometry(1, 1, lite ? 2 : 4, lite ? 2 : 4)
  geo.rotateX(-Math.PI / 2)
  const pts = geo.attributes.position
  for (let i = 0; i < pts.count; i++) {
    const x = pts.getX(i),
      z = pts.getZ(i)
    pts.setY(i, 0.095 - 0.58 * (x * x + z * z) + 0.027 * Math.sin(i * 1.73))
  }
  geo.computeVertexNormals()
  const material = new T.MeshLambertMaterial({ map: spray(r), side: T.DoubleSide, alphaTest: 0.38 })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.breeze = wind
    shader.vertexShader =
      'uniform float breeze;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
     #include <begin_vertex>
     vec3 center = instanceMatrix[3].xyz;
     float gust = sin(breeze*1.25+center.x*.79+center.z*.51) + .31*sin(breeze*2.43+center.y*2.1);
     transformed.y += gust * .044 * (position.x*position.x + position.z*position.z);
     transformed.x += gust * .016;
   `,
      )
  }
  const foliage = new T.InstancedMesh(geo, material, patches.length)
  const dummy = new T.Object3D()
  patches.forEach(({ center, yaw, tilt, width, shade }, i) => {
    dummy.position.copy(center)
    dummy.rotation.set(tilt, yaw, r() - 0.5, 'YXZ')
    dummy.scale.set(width, width, width * (0.72 + r() * 0.38))
    dummy.updateMatrix()
    foliage.setMatrixAt(i, dummy.matrix)
    foliage.setColorAt(i, new T.Color(shade, shade * (0.93 + r() * 0.18), shade * (0.82 + r() * 0.34)))
  })
  root.add(foliage)
  return { wind, silhouettes, trunks, leaves: material.map.image }
}
