import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { ids, inside, parts, type Part } from './parts'

export type XYZ = [number, number, number]
export const PI = Math.PI
export function texture(w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  paint(canvas.getContext('2d')!)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return map
}
export function material(color: number, roughness = 0.46, metalness = 0) {
  return new T.MeshStandardMaterial({ color, roughness, metalness })
}
export type Surface = ReturnType<typeof material>
export function builder() {
  const root = new T.Group()
  root.name = 'Sagemcom F@ST 3896 Claro'
  root.scale.setScalar(0.001) // local units in mm, glTF world in metres
  const groups = {} as Record<Part, T.Group>
  const offset = {} as Record<Part, T.Vector3>
  for (const id of ids) {
    const g = new T.Group()
    g.name = parts[id][0]
    g.userData = { id, description: parts[id][1], illustrative: inside(id) }
    groups[id] = g
    root.add(g)
    offset[id] = new T.Vector3()
  }
  function move(id: Part, ...v: XYZ) {
    offset[id].set(...v)
  }
  function add(
    id: Part,
    geo: T.BufferGeometry,
    mat: Surface,
    pos: XYZ = [0, 0, 0],
    rot: XYZ = [0, 0, 0],
  ) {
    const mesh = new T.Mesh(geo, mat)
    mesh.position.set(...pos)
    mesh.rotation.set(...rot)
    groups[id].add(mesh)
    return mesh
  }
  function box(id: Part, mat: Surface, size: XYZ, pos: XYZ, r = 0, rot?: XYZ) {
    return add(id, r ? new RoundedBoxGeometry(...size, 2, r) : new T.BoxGeometry(...size), mat, pos, rot)
  }
  function cylinder(id: Part, mat: Surface, r: number, h: number, pos: XYZ, axis = 'z', n = 32) {
    return add(
      id,
      new T.CylinderGeometry(r, r, h, n),
      mat,
      pos,
      axis === 'z' ? [PI / 2, 0, 0] : axis === 'x' ? [0, 0, PI / 2] : [0, 0, 0],
    )
  }
  function decal(
    id: Part,
    size: [number, number],
    pos: XYZ,
    paint: (c: CanvasRenderingContext2D) => void,
    rot: XYZ = [0, 0, 0],
  ) {
    const [w, h] = size
    const map = texture(Math.ceil(w * 16), Math.ceil(h * 16), (c) => {
      c.scale(16, 16)
      c.fillStyle = '#fff'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      paint(c)
    })
    const mat = material(0xf7f9ff, 0.58)
    mat.map = map
    mat.alphaTest = 0.32
    return add(id, new T.PlaneGeometry(w, h), mat, pos, rot)
  }
  // Batch static meshes while preserving the individually selectable subassemblies.
  function batch() {
    for (const id of ids) {
      const g = groups[id]
      const bins = new Map<Surface, T.BufferGeometry[]>()
      for (const child of [...g.children]) {
        const mesh = child as T.Mesh<T.BufferGeometry, Surface>
        mesh.updateMatrix()
        const geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry
        geo.applyMatrix4(mesh.matrix)
        const list = bins.get(mesh.material) ?? []
        list.push(geo)
        bins.set(mesh.material, list)
        g.remove(child)
      }
      for (const [mat, geos] of bins) {
        const m = add(id, geos.length > 1 ? mergeGeometries(geos) : geos[0], mat.clone())
        if (!mat.map) m.geometry.deleteAttribute('uv')
        m.name = parts[id][0]
      }
    }
  }
  return { root, groups, offset, move, add, box, cylinder, decal, batch }
}
export type Builder = ReturnType<typeof builder>
