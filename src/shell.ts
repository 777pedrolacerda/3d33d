import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { material, texture, PI, type Builder, type Surface } from './geometry'
import { labels, type Part } from './parts'

const flare = (y: number) => 10 * Math.max(0, (-y - 30) / 87) ** 2.5
// Sweep a closed profile along the flared vertical axis.
function sweep(path: number[][], bottom: number, top: number) {
  const pos: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  const n = path.length
  for (let i = 0; i <= 40; i++) {
    const y = bottom + ((top - bottom) * i) / 40
    path.forEach(([x, z], j) => {
      pos.push(x + flare(y) * Math.sign(x) * Math.min(1, Math.max(0, (Math.abs(x) - 6) / 18)), y, z)
      uv.push(j / n, i / 40)
      const k = i * n + j,
        l = i * n + ((j + 1) % n)
      if (i < 40) indices.push(k, l, k + n, l, l + n, k + n)
    })
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
export function shell(b: Builder) {
  const { box, add, cylinder, decal, move } = b
  const grain = texture(512, 512, (c) => {
    let seed = 42
    const data = c.createImageData(512, 512)
    for (let i = 0; i < data.data.length; i += 4) {
      seed = (seed * 16807) % 2147483647
      const level = 218 + (seed % 38)
      data.data.set([level, level, level, 255], i)
    }
    c.putImageData(data, 0, 0)
  })
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  const polymer = (color: number, r: number) => {
    const mat = material(color, r, 0.09)
    mat.map = grain
    mat.bumpMap = grain
    mat.bumpScale = 0.14
    return mat
  }
  const graphite = polymer(0x48494c, 0.42),
    face = polymer(0x212326, 0.335)
  const seam = material(0x08090a, 0.85),
    dark = polymer(0x222429, 0.42)
  for (const sign of [1, -1]) {
    const id = sign === 1 ? 'right' : 'left'
    move(id, sign * 212, 0, 0)
    // Short vertical sections follow the changing width at the foot.
    function slab(
      y0: number,
      y1: number,
      z0: number,
      z1: number,
      mat = graphite,
      x = 25.6,
      t = 2.8,
      r = 0.48,
    ) {
      const h = y1 - y0
      const geo = r
        ? new RoundedBoxGeometry(t, h, z1 - z0, 1, r)
        : new T.BoxGeometry(t, h, z1 - z0, 1, h > 90 ? 32 : 1, 1)
      const p = geo.attributes.position
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i) + y0 + h / 2
        p.setXYZ(i, p.getX(i) + sign * (x + flare(y)), y, p.getZ(i) + (z0 + z1) / 2)
      }
      add(id, geo, mat)
    }
    for (const [start, count, dy] of [
      [66, 5, 9],
      [-106, 6, 7.7],
    ]) {
      // Recessed louvers leave a continuous air gap behind each slot.
      for (let j = 0; j < count; j++) {
        const y = start + j * dy
        slab(y - 0.2, y + 2.75, -68, 65, seam, 22.25, 3.5, 0.2)
        if (j < count - 1) slab(y + 4.1, y + dy, -69, 66)
        for (const z of [-69, 62]) slab(y - 0.4, y + 4.5, z, z + 4)
        for (let z = -61; z <= 60; z += 7) slab(y - 0.4, y + 4.5, z, z + 1.15, seam, 23.45, 2, 0)
      }
    }
    slab(106.1, 116, -69, 66)
    slab(-117, -106, -69, 66)
    slab(-63.4, 66, -69, 66, graphite, 25.6, 2.8, 0)
    if (sign === 1) {
      box(id, seam, [1, 35, 72], [26.82, 13, -2], 0.5)
      box(id, graphite, [1, 34.2, 71.2], [27, 13, -2], 0.5)
    } else {
      for (const z of [-34, 34]) {
        cylinder(id, seam, 4, 1, [-26.7, 88, z], 'x')
        box(id, seam, [1, 6, 4], [-26.7, 92, z], 0.7)
      }
    }
  }
  // Rounded front and rear rails, hollow on the inside.
  for (const front of [true, false]) {
    const id = front ? 'front' : 'rear',
      dir = front ? 1 : -1,
      d = front ? 66 : 69,
      r = front ? 21 : 18
    const path: number[][] = []
    for (const s of [-1, 1]) {
      for (let i = 0; i <= 32; i++) {
        const angle = ((s === 1 ? i : 32 - i) * PI) / 64
        path.push([s * (27 - r + r * Math.sin(angle)), dir * (d + r * Math.cos(angle))])
      }
    }
    path.push(...[...path].reverse().map(([x, z]) => [x * 0.91, z - dir * 2.3]))
    if (!front) path.reverse()
    add(id, sweep(path, -117, 116), front ? face : dark)
    move(id, 0, 0, dir * 94)
  }
  // Flat rear port well
  box('rear', seam, [29, 224, 3], [0, -4, -87.4], 1.4)
  box('rear', dark, [27.8, 223, 2.8], [0, -4, -87.65], 1.2)
  const cap = (id: Part, mat: Surface, y: number, w: number, h: number) => {
    const shape = new T.Shape()
    shape.moveTo(-w / 2 + 19, -87)
    shape.lineTo(w / 2 - 19, -87)
    shape.quadraticCurveTo(w / 2, -87, w / 2, -68)
    shape.lineTo(w / 2, 66)
    shape.quadraticCurveTo(w / 2, 87, w / 2 - 21, 87)
    shape.lineTo(-w / 2 + 21, 87)
    shape.quadraticCurveTo(-w / 2, 87, -w / 2, 66)
    shape.lineTo(-w / 2, -68)
    shape.quadraticCurveTo(-w / 2, -87, -w / 2 + 19, -87)
    if (id === 'top') {
      for (let j = -2; j <= 2; j++) {
        const x = j * 8, half = 61 - 1.5 * Math.abs(j)
        const slot = new T.Path()
        slot.absarc(x, -9 - half, 1.8, 0, -PI, true)
        slot.absarc(x, -9 + half, 1.8, PI, 0, true)
        slot.closePath()
        shape.holes.push(slot)
      }
    }
    add(
      id,
      new T.ExtrudeGeometry(shape, {
        depth: h,
        bevelSegments: 3,
        bevelSize: 0.45,
        bevelThickness: 0.45,
      }),
      mat,
      [0, y, 0],
      [PI / 2, 0, 0],
    )
  }
  move('base', 0, -54, 0)
  cap('base', seam, -116.8, 72.5, 2.6)
  for (const x of [-23, 23])
    for (const z of [-58, 58]) {
      cylinder('base', seam, 7, 2.4, [x, -120, z], 'y')
      cylinder('base', graphite, 2.5, 1, [x, -121, z], 'y')
    }
  move('top', 0, 56, 0)
  move('wps', 0, 56, 0)
  cap('top', seam, 116.55, 52.9, 1.6)
  cap('top', graphite, 118, 52.8, 0.85)
  for (let j = -2; j <= 2; j++) {
    for (let z = -65; z < 49; z += 8) box('top', dark, [5, 1.15, 1.2], [j * 8, 115.7, z])
  }
  for (let j = -3; j <= 3; j++) {
    const h = 3.3 - 0.28 * j * j
    box('top', graphite, [4.15, h, 130 - 3 * Math.abs(j)], [j * 8, 118.38 + h / 2, -9], 0.7)
  }
  cylinder('wps', seam, 6.2, 1, [0, 118.7, 67], 'y')
  cylinder('wps', face, 5.4, 1.6, [0, 119.3, 67], 'y')
  decal(
    'wps',
    [9, 4],
    [0, 120.2, 67],
    (c) => {
      c.font = 'bold 2.5px Arial'
      c.fillText('WPS', 4.5, 2)
    },
    [-PI / 2, 0, 0],
  )

  move('leds', 0, 0, 94)
  decal('front', [31, 14], [0, 96, 87.11], (c) => {
    c.font = 'bold 9px Arial'
    c.letterSpacing = '-0.6px'
    c.fillText('Claro', 14, 8)
    c.lineWidth = 0.95
    c.strokeStyle = 'white'
    for (let i = 0; i < 3; i++) {
      const a = (i * PI) / 4
      c.beginPath()
      c.moveTo(23 + 4.4 * Math.cos(a), 8 - 4.4 * Math.sin(a))
      c.lineTo(23 + 7.1 * Math.cos(a), 8 - 7.1 * Math.sin(a))
      c.stroke()
    }
  })
  decal('front', [18, 9], [0, 82, 87.13], (c) => {
    c.beginPath()
    c.roundRect(0.5, 0.3, 17, 5.25, 2)
    c.fill()
    c.fillStyle = 'black'
    c.font = '900 5px Arial'
    c.fillText('WiFi 6', 9, 3.3)
    c.fillStyle = 'white'
    c.font = 'bold 2.4px Arial'
    c.fillText('CERTIFIED', 9, 7.4)
  })
  decal('front', [22, 16], [0, -91, 87.14], (c) => {
    c.font = 'bold 6px Arial'
    c.fillText('EMTA', 11, 4.8)
    c.fillText('D3.1', 11, 11.7)
  })
  labels.forEach((label, i) => {
    const y = 68 - 17 * i
    decal('leds', [16, 4], [0, y - 3.67, 87.14], (c) => {
      c.font = 'bold 2.95px Arial'
      c.fillText(label, 8, 2)
    })
    cylinder('leds', seam, 1.53, 0.6, [0, y, 87.05])
    const lens = material(0x17231f, 0.22)
    lens.name = 'LED-' + i
    add('leds', new T.SphereGeometry(0.99, 20, 12), lens, [0, y, 87.36])
  })
}
