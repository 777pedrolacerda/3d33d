import * as T from 'three'
import { material, PI, type Builder } from './geometry'
import type { Part } from './parts'

export function ports({ box, add, cylinder, move, decal }: Builder) {
  const gold = material(0xe9ad44, 0.26, 0.69),
    metal = material(0xc5cad1, 0.3, 0.83)
  const yellow = material(0xffc011, 0.37),
    gray = material(0x92969c)
  const shadow = material(0x09090a),
    plastic = material(0x33363c)
  const annotate = (
    id: Part,
    text: string,
    x: number,
    y: number,
    w = 10,
    vertical = false,
    size = 2.25,
  ) => {
    return decal(
      id,
      [w, 4],
      [x, y, -89.32],
      (c) => {
        c.font = 'bold ' + size + 'px Arial'
        c.fillText(text, w / 2, 2)
      },
      [0, PI, vertical ? PI / 2 : 0],
    )
  }
  annotate('rear', 'LAN', 0, 100)
  annotate('rear', '1 Gbps', -10, 71, 22, true).material.color.setHex(0x101114)
  annotate('rear', '2.5 Gbps', -10, 37, 16, true).material.color.setHex(0x101114)
  function jack(id: Part, y: number, index: number, lan: boolean) {
    const mat = lan ? yellow : gray,
      h = lan ? 16.6 : 13.4
    move(id, 0, 0, -119)
    // Stepped opening for the latch and a deep contact bed.
    const rim = new T.Shape()
    rim.moveTo(-6.7, -h / 2)
    rim.lineTo(8, -h / 2)
    rim.lineTo(8, h / 2)
    rim.lineTo(-6.7, h / 2)
    rim.closePath()
    const cut = new T.Path()
    const half = h / 2 - 1.8
    cut.moveTo(-5.4, -half)
    cut.lineTo(-5.4, half)
    cut.lineTo(4.3, half)
    cut.lineTo(4.3, 3.3)
    cut.lineTo(6.2, 3.3)
    cut.lineTo(6.2, 2)
    cut.lineTo(7.2, 2)
    cut.lineTo(7.2, -2)
    cut.lineTo(6.2, -2)
    cut.lineTo(6.2, -3.3)
    cut.lineTo(4.3, -3.3)
    cut.lineTo(4.3, -half)
    cut.closePath()
    rim.holes.push(cut)
    add(
      id,
      new T.ExtrudeGeometry(rim, {
        depth: 3.2,
        bevelSize: 0.12,
        bevelThickness: 0.12,
        bevelSegments: 2,
      }),
      mat,
      [0, y, -92.65],
    )
    box(id, shadow, [13.6, h - 1.8, 0.35], [0.73, y, -89.54])
    for (const d of [-1, 1]) {
      box(id, plastic, [0.45, h - 4.1, 2.5], [-0.55 + 4.51 * d, y, -90.92])
      if (lan)
        box(
          id,
          d === 1 ? material(0x3a865a) : material(0xb06f1a),
          [1.5, 2.5, 0.65],
          [6.35, y + d * 6.2, -92.72],
          0.2,
        )
    }
    for (let k = 0; k < (lan ? 8 : 4); k++) {
      box(
        id,
        gold,
        [3.7, 0.35, 0.4],
        [-2.7, y + (k - (lan ? 3.5 : 1.5)) * 1.15, -90.58],
        0.1,
        [0, -0.43, 0],
      )
    }
    annotate('rear', String(index), 10.5, y)
  }
  box('rear', material(0xeeeeec), [21, 69, 0.5], [-1, 62.5, -89], 0.2)
  for (let i = 0; i < 4; i++)
    jack((['lan1', 'lan2', 'lan3', 'lan4'] as const)[i], 88 - i * 17, i + 1, true)
  for (const id of ['reset', 'usb', 'power', 'rf'] as const) move(id, 0, 0, -119)
  cylinder('reset', shadow, 2.15, 1, [-2, 22, -89.28])
  cylinder('reset', plastic, 1.45, 1, [-2, 22, -89.4])
  annotate('rear', 'RESET', 5.6, 22)
  box('usb', metal, [15.2, 7.6, 2], [0, 11, -90], 0.38)
  box('usb', shadow, [14, 6, 1], [0, 11, -90.74])
  box('usb', plastic, [11.8, 1.65, 1], [0, 10, -91.1])
  for (let i = 0; i < 4; i++) box('usb', gold, [1.1, 0.36, 0.32], [i * 2.4 - 3.6, 10.84, -91.52])
  annotate('rear', 'USB', -10.5, 11, 8, true, 1.95)
  annotate('rear', 'TEL', 0, 0.4)
  jack('tel1', -8, 1, false)
  jack('tel2', -21.8, 2, false)
  annotate('rear', 'CABLE', 0, -59)
  cylinder('rf', metal, 7.2, 3, [0, -68, -90.5], 'z', 6)
  cylinder('rf', metal, 4.75, 11, [0, -68, -96])
  for (let k = 0; k < 10; k++)
    add('rf', new T.TorusGeometry(4.84, 0.34, 7, 36), metal, [0, -68, -92.6 - k * 0.9])
  cylinder('rf', material(0xe3dfd8), 3.7, 0.5, [0, -68, -101.4])
  cylinder('rf', shadow, 1.5, 0.6, [0, -68, -101.46])
  box('power', shadow, [13.5, 11, 3], [0, -101, -90], 0.65)
  cylinder('power', metal, 4.5, 1.5, [0, -101, -91.5])
  cylinder('power', shadow, 3.75, 1.35, [0, -101, -91.8])
  cylinder('power', gold, 1, 2, [0, -101, -92.1])
  annotate('rear', 'POWER', 0, -110)
}
