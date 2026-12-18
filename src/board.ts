import * as T from 'three'
import { PI, material, type Builder } from './geometry'
import type { Part } from './parts'

export function board({ box, cylinder, add, decal, move }: Builder) {
  const pcb = material(0x075346, 0.52),
    gold = material(0xd4a54c, 0.36, 0.65)
  const silver = material(0xc8d1d6, 0.37, 0.77),
    aluminum = material(0x9aa6ae, 0.41, 0.68)
  const chip = material(0x171b21),
    black = material(0x080a10),
    mask = material(0x12806b)
  box('board', pcb, [2, 205, 141], [-5, 0, 0], 0.95)
  // Printed traces and silkscreen on both sides
  for (const sign of [1, -1]) {
    decal(
      'board',
      [139, 202],
      [-5 + sign * 1.02, 0, 0],
      (c) => {
        for (let i = 0; i < 190; i++) {
          const u = (i * 43) % 136,
            v = (i * 71) % 200,
            d = i % 2 ? 1 : -1
          c.strokeStyle = i % 3 ? '#298778' : '#166858'
          c.lineWidth = 0.32
          c.beginPath()
          c.moveTo(u, v)
          c.lineTo(u, v + 16)
          c.lineTo(u + d * 10, v + 26)
          c.lineTo(u + d * 10, v + 58)
          c.stroke()
          c.beginPath()
          c.arc(u, v, 0.55, 0, 2 * PI)
          c.fillStyle = '#d4b166'
          c.fill()
          if (i % 6 === 0) {
            c.fillStyle = 'white'
            c.font = '1.4px monospace'
            c.fillText('C' + i, u, v - 1.6)
            c.strokeStyle = '#afded4'
            c.strokeRect(u - 3, v + 1, 6, 3)
          }
        }
      },
      [0, (sign * PI) / 2, 0],
    )
  }
  for (const y of [-95, 95])
    for (const z of [-63, 63]) {
      cylinder('board', gold, 3.6, 2.3, [-5, y, z], 'x')
      cylinder('board', silver, 2.7, 4.5, [-4.7, y, z], 'x', 8)
      for (const angle of [0, PI / 2])
        box('board', black, [0.35, 0.5, 3.7], [-2.5, y, z], 0, [angle, 0, 0])
    }
  for (let i = 0; i < 170; i++) {
    const y = ((i * 47) % 185) - 91,
      z = ((i * 29) % 122) - 61
    if (y > 50 && z > 30) continue
    const x = i % 4 ? -3.55 : -6.5
    box('board', silver, [0.91, 1.3, 3], [x, y, z])
    box('board', i % 3 ? chip : gold, [1, 1.33, 1.9], [x, y, z])
  }
  function ic(id: Part, w: number, h: number, y: number, z: number) {
    box(id, chip, [3, h, w], [-1.6, y, z], 0.34)
    box(id, black, [0.45, h * 0.83, w * 0.83], [0, y, z], 0.19)
    cylinder(id, silver, 0.75, 0.45, [0.23, y + h * 0.32, z + w * 0.3], 'x')
    for (let k = 0; k < h - 1; k++)
      for (const sign of [1, -1])
        box(id, silver, [1.25, 0.37, 2], [-2.37, y + k + 1 - h / 2, z + (sign * w) / 2])
  }
  move('chip', 13, 0, 0)
  ic('chip', 36, 36, 19, 0)
  ic('chip', 23, 23, -39, 5)
  move('memory', 14, 0, 0)
  for (let i = 0; i < 3; i++) ic('memory', 12, 18, i * 21 - 5, 47)
  move('radio', 18, 0, 0)
  for (const [y, z, w, h] of [
    [60, 6, 67, 29],
    [6, -47, 32, 53],
    [-50, -47, 27, 37],
  ]) {
    box('radio', aluminum, [8, h, w], [0.2, y, z], 0.6)
    box('radio', silver, [1, h - 1, w - 1], [4, y, z], 0.45)
    for (let j = 0; j < 5; j++)
      cylinder('radio', chip, 0.74, 0.45, [4.45, y + h / 2 - 3, z + j * 3 - 6], 'x')
  }
  move('supply', 16, -8, 0)
  for (let i = 0; i < 6; i++) {
    const z = i * 17 - 42
    cylinder('supply', chip, 5, 13, [3, -80, z], 'x')
    cylinder('supply', silver, 4.8, 1, [9.5, -80, z], 'x')
    for (const angle of [PI / 4, -PI / 4])
      box('supply', chip, [0.25, 0.42, 6], [10, -80, z], 0, [angle, 0, 0])
    box('supply', chip, [7, 8, 8], [0, -92, z], 0.64)
  }
  for (const [id, y, z, w, h] of [
    ['cooler', 19, 0, 50, 45],
    ['secondary', -39, 5, 36, 32],
  ] as const) {
    move(id, 62, 0, 0)
    box(id, aluminum, [2.5, h, w], [1.7, y, z], 0.66)
    for (let j = 1; j < w; j += 3.1) box(id, silver, [12, h, 1.05], [8, y, z - w / 2 + j], 0.28)
  }
  for (const sign of [-1, 1]) {
    const id = sign === 1 ? 'ant1' : 'ant2'
    move(id, 12, sign * 24, sign * 45)
    const y = sign * 84,
      z = sign * 40
    box(id, mask, [1.6, 12, 51], [16, y, z], 0.65)
    for (let i = 0; i < 9; i++) {
      box(id, gold, [0.35, 8, 1.52], [17, y, z - 20 + i * 5])
      if (i !== 8) box(id, gold, [0.35, 1.5, 5], [17, y + (i % 2 ? 3.25 : -3.25), z - 17.5 + i * 5])
    }
    const path = new T.CatmullRomCurve3([
      new T.Vector3(16, y, z - 19),
      new T.Vector3(12, y - sign * 12, z - 25),
      new T.Vector3(11, y - sign * 19, -42),
      new T.Vector3(5, sign * 33, -47),
    ])
    add(id, new T.TubeGeometry(path, 44, 0.77, 8), black)
    cylinder(id, gold, 2.1, 2, [5, sign * 33, -47], 'x')
  }
}
