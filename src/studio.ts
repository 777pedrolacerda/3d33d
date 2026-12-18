import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { builder, PI, texture } from './geometry'
import { shell } from './shell'
import { ports } from './ports'
import { board } from './board'
import { housing, ids, inside, type Part } from './parts'

export type Mode = 'assembled' | 'exploded' | 'transparent'
export const views = {
  Perspectiva: [39, 15],
  Frontal: [0, 0],
  Traseira: [180, 0],
  Direita: [90, 0],
  Esquerda: [-90, 0],
  Superior: [0, 89.98],
  Inferior: [0, -89.98],
}
export type View = keyof typeof views
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const degrees = PI / 180
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const ease = (s: number) => s * s * (3 - 2 * s)
const save = (blob: Blob, name: string) => {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'FAST-3896-' + name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}

function floor(scene: T.Scene) {
  const map = texture(768, 768, (c) => {
    c.translate(384, 384)
    for (const [x, y, r, opacity, w, h] of [
      [-48, -22, 62, 0.19, 175, 337],
      [-19, -7, 32, 0.21, 135, 320],
      [0, 0, 9, 0.44, 127, 320],
      [0, 0, 4, 0.5, 115, 300],
    ]) {
      c.filter = 'blur(' + r + 'px)'
      c.fillStyle = 'rgba(18,29,46,' + opacity + ')'
      c.beginPath()
      c.roundRect(x - w / 2, y - h / 2, w, h, 42)
      c.fill()
    }
  })
  const shadow = new T.Mesh(
    new T.PlaneGeometry(0.41, 0.41),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }),
  )
  shadow.rotation.x = -PI / 2
  scene.add(shadow)
  const grid = new T.Mesh(
    new T.PlaneGeometry(6, 6),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { opacity: { value: 1 } },
      vertexShader: `varying vec2 p;
      void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p; uniform float opacity;
    void main(){
      vec2 st=p/.034;vec2 d=abs(fract(st-.5)-.5)/fwidth(st);
      float line=1.-min(min(d.x,d.y),1.);
      gl_FragColor=vec4(.39,.49,.61,.119*line*(1.-smoothstep(.04,.49,length(p)))*opacity);
    }`,
    }),
  )
  grid.rotation.x = -PI / 2
  grid.renderOrder = -2
  shadow.renderOrder = -1
  scene.add(grid)
  return { shadow, grid }
}

export function studio(canvas: HTMLCanvasElement, onPick: (id?: Part) => void, onOrbit: () => void) {
  // Some integrated GPUs can only allocate a context without multisampling.
  const context = canvas.getContext('webgl2', {alpha:true, antialias:true})
    ?? canvas.getContext('webgl2', {alpha:true, antialias:false})
  if (!context) throw new Error('WebGL 2 indisponível')
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(21, 1, 0.002, 8)
  const controls = new OrbitControls(camera, canvas)
  controls.minDistance = 0.065
  controls.maxDistance = 2.4
  controls.zoomSpeed = 0.84
  controls.autoRotateSpeed = 1.4
  controls.enableDamping = false
  const pmrem = new T.PMREMGenerator(renderer),
    room = new RoomEnvironment()
  scene.environment = pmrem.fromScene(room, 0.035).texture
  scene.environmentIntensity = 0.63
  pmrem.dispose()
  room.dispose()
  function softbox(x: number, y: number, z: number, intensity: number, color: number) {
    const light = new T.DirectionalLight(color, intensity)
    light.position.set(x, y, z)
    scene.add(light)
  }
  softbox(-3, 4, 3, 1.9, 0xfff8f2)
  softbox(3, 2, -4, 1.1, 0xe6efff)
  const key = new T.PointLight(0xfffcf7, 0.21)
  key.position.set(0.157, 0.142, -0.144)
  scene.add(key)
  const rim = new T.PointLight(0xf1f6ff, 0.076)
  rim.position.set(-0.155, 0.105, 0.218)
  scene.add(rim)
  softbox(1, 5, 2, 0.63, 0xffffff)
  const { shadow, grid } = floor(scene)
  const b = builder()
  shell(b)
  ports(b)
  board(b)
  b.batch()
  const { groups, offset, root } = b
  scene.add(root)
  const lens: T.MeshStandardMaterial[] = []
  const glow = texture(128, 128, (c) => {
    const gr = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    gr.addColorStop(0, '#bbffad')
    gr.addColorStop(0.24, 'rgba(85,255,114,.6)')
    gr.addColorStop(1, 'rgba(20,200,70,0)')
    c.fillStyle = gr
    c.fillRect(0, 0, 128, 128)
  })
  const halos: T.Sprite[] = []
  for (const obj of groups.leds.children) {
    const mat = (obj as T.Mesh).material as T.MeshStandardMaterial
    if (mat.name.startsWith('LED-')) {
      const i = Number(mat.name.substring(4))
      lens[i] = mat
      const halo = new T.Sprite(
        new T.SpriteMaterial({
          map: glow,
          depthWrite: false,
          blending: T.AdditiveBlending,
          toneMapped: false,
        }),
      )
      halo.scale.setScalar(0.0074)
      halos[i] = halo
      scene.add(halo)
    }
  }
  let mode: Mode = 'assembled',
    spread = 0,
    chosen: Part | undefined,
    pattern = '',
    dirty = true
  let width = 1,
    height = 1
  const axes = document.querySelectorAll<SVGGElement>('#axes g')
  function drawAxes() {
    const inv = camera.quaternion.clone().invert()
    axes.forEach((g, k) => {
      const p = v().setComponent(k, 1).applyQuaternion(inv)
      g.querySelector('line')!.setAttribute('x2', String(40 + p.x * 28))
      g.querySelector('line')!.setAttribute('y2', String(40 - p.y * 28))
      g.querySelector('text')!.setAttribute('x', String(40 + p.x * 35))
      g.querySelector('text')!.setAttribute('y', String(44 - p.y * 35))
    })
  }
  function render() {
    const alpha = T.MathUtils.smoothstep(camera.position.y, -0.12, -0.026)
    grid.material.uniforms.opacity.value = alpha
    shadow.material.opacity = alpha
    canvas.classList.toggle('detail', camera.position.distanceTo(controls.target) < fit() * 0.76)
    renderer.render(scene, camera)
    drawAxes()
    dirty = false
  }
  function slide(t: number) {
    spread = t
    for (const id of ids) groups[id].position.copy(offset[id]).multiplyScalar(t)
    shadow.position.y = -0.1216 - 0.054 * t
    grid.position.y = shadow.position.y - 0.0002
    halos.forEach((s, i) => s.position.set(0, 0.068 - 0.017 * i, 0.0887 + t * 0.094))
    dirty = true
  }
  function finish() {
    for (const id of ids) {
      const obscures =
        chosen &&
        inside(chosen) &&
        (id === 'right' || (chosen === 'chip' && (id === 'cooler' || id === 'secondary')))
      const glass = !!obscures || (mode === 'transparent' && housing.has(id))
      for (const obj of groups[id].children) {
        const mat = (obj as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>).material
        if (mat.transparent !== glass) mat.needsUpdate = true
        mat.transparent = glass
        mat.opacity = obscures ? 0.06 : glass ? (id === chosen ? 0.42 : 0.155) : 1
        mat.depthWrite = !glass
        if (!mat.name.startsWith('LED-')) mat.emissive.setHex(chosen === id ? 0x093775 : 0)
      }
    }
    dirty = true
  }
  function fit() {
    const mobile = width < 620 && height > 500
    const margin = mobile ? 194 : Math.min(195, height * 0.24)
    const available = Math.max(height * 0.53, height - margin)
    const viewHeight =
      mode === 'exploded'
        ? Math.max((0.448 * height) / available, (0.68 * height) / width)
        : Math.max((0.304 * height) / available, (0.255 * height) / width)
    return viewHeight / (2 * Math.tan(camera.fov * degrees * 0.5))
  }
  let animation: ((now: number) => boolean) | undefined
  function go(view: View, aim = v(), distance = fit(), instant = false) {
    const start = performance.now(),
      from = controls.target.clone(),
      old = spread,
      scale = distance / fit()
    const initial = new T.Spherical().setFromVector3(camera.position.clone().sub(from))
    const [az, el] =
      view === 'Perspectiva' && mode !== 'assembled' ? [mode === 'exploded' ? 46 : 56, 14] : views[view]
    const delta = az * degrees - initial.theta,
      angle = Math.atan2(Math.sin(delta), Math.cos(delta))
    controls.enabled = false
    animation = (now) => {
      const p = reduced || instant ? 1 : ease(T.MathUtils.clamp((now - start) / 720, 0, 1))
      controls.target.lerpVectors(from, aim, p)
      camera.position
        .setFromSphericalCoords(
          T.MathUtils.lerp(initial.radius, fit() * scale, p),
          T.MathUtils.lerp(initial.phi, PI / 2 - el * degrees, p),
          initial.theta + angle * p,
        )
        .add(controls.target)
      slide(T.MathUtils.lerp(old, mode === 'exploded' ? 1 : 0, p))
      if (p === 1) controls.enabled = true
      controls.update()
      return p < 1
    }
    if (!animation(start)) animation = undefined
  }
  function resize() {
    const oldFit = fit()
    width = canvas.clientWidth
    height = canvas.clientHeight
    renderer.setPixelRatio(Math.min(2, Math.sqrt(3500000 / (width * height)), window.devicePixelRatio * (width < 1600 ? 1.38 : 1)))
    renderer.setSize(width, height, false)
    const shift = width < 620 || height < 440 ? 0 : Math.min(40, height * 0.054)
    camera.setViewOffset(width, height, 0, shift, width, height)
    if (!animation)
      camera.position
        .sub(controls.target)
        .multiplyScalar(fit() / oldFit)
        .add(controls.target)
    controls.update()
    dirty = true
  }
  resize()
  go('Perspectiva', v(), fit(), true)
  new ResizeObserver(resize).observe(canvas)
  controls.addEventListener('change', () => {
    dirty = true
  })
  controls.addEventListener('start', onOrbit)
  const ray = new T.Raycaster()
  let origin = new T.Vector2(),
    moved = false
  canvas.addEventListener('pointerdown', (e) => {
    moved = !e.isPrimary || e.button !== 0
    origin.set(e.clientX, e.clientY)
  })
  canvas.addEventListener('pointermove', (e) => {
    if (Math.hypot(e.clientX - origin.x, e.clientY - origin.y) > 5) moved = true
  })
  canvas.addEventListener('pointerup', (e) => {
    if (moved || animation || e.button !== 0) return
    const rect = canvas.getBoundingClientRect()
    ray.setFromCamera(
      new T.Vector2(((e.clientX - rect.x) * 2) / width - 1, 1 - ((e.clientY - rect.y) * 2) / height),
      camera,
    )
    const hits = ray.intersectObject(root, true).map((h) => h.object.parent!.userData.id as Part)
    onPick(mode === 'transparent' ? (hits.find((id) => !housing.has(id)) ?? hits[0]) : hits[0])
  })
  canvas.addEventListener('webglcontextrestored', () => {
    const generator = new T.PMREMGenerator(renderer)
    const environment = new RoomEnvironment()
    scene.environment?.dispose()
    scene.environment = generator.fromScene(environment, 0.035).texture
    generator.dispose()
    environment.dispose()
    dirty = true
    document.querySelector<HTMLDialogElement>('#failure')?.close()
  })
  let last = 0,
    phase = true
  function lights() {
    lens.forEach((l, i) => {
      const on = pattern[i] === '1' || (pattern[i] === '2' && phase)
      l.emissive.setHex(on ? 0x55ff6c : 0)
      l.emissiveIntensity = on ? 2 : 1
      halos[i].visible = on
    })
    dirty = true
  }
  function frame(now: number) {
    if (animation && !animation(now)) animation = undefined
    if (controls.autoRotate && !animation) controls.update(Math.min(0.08, (now - last) / 1000))
    last = now
    const tick = now % 1000 < 500
    if (pattern.includes('2') && phase !== tick) {
      phase = tick
      lights()
    }
    if (dirty) render()
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
  return {
    change(next: Mode) {
      chosen = undefined
      mode = next
      finish()
      go('Perspectiva')
    },
    select(id?: Part, focus = false) {
      chosen = id
      finish()
      if (!id || !focus) return
      const center = new T.Box3().setFromObject(groups[id]).getCenter(v())
      center.addScaledVector(offset[id], 0.001 * ((mode === 'exploded' ? 1 : 0) - spread))
      const side: View =
        inside(id) || id === 'right'
          ? 'Direita'
          : id === 'left'
            ? 'Esquerda'
            : id === 'top' || id === 'wps'
              ? 'Superior'
              : id === 'base'
                ? 'Inferior'
                : id === 'front' || id === 'leds'
                  ? 'Frontal'
                  : 'Traseira'
      const large = housing.has(id) || ['board', 'leds', 'radio'].includes(id)
      go(
        side,
        center,
        fit() * (large ? 0.89 : inside(id) ? 0.54 : 0.33) * (mode === 'exploded' ? 0.71 : 1),
      )
    },
    view: (angle: View) => go(angle),
    light(code: string) {
      pattern = code
      lights()
    },
    rotate(active: boolean) {
      controls.autoRotate = active
    },
    zoom(factor: number) {
      camera.position.sub(controls.target).multiplyScalar(factor).add(controls.target)
      controls.update()
    },
    async png() {
      render()
      const copy = document.createElement('canvas')
      copy.width = canvas.width
      copy.height = canvas.height
      const c = copy.getContext('2d')!,
        r = copy.width
      const bg = c.createRadialGradient(
        r * 0.5,
        copy.height * 0.35,
        0,
        r * 0.5,
        copy.height * 0.35,
        Math.max(r, copy.height) * 0.8,
      )
      bg.addColorStop(0, '#fff')
      bg.addColorStop(1, '#e3e8ef')
      c.fillStyle = bg
      c.fillRect(0, 0, r, copy.height)
      c.drawImage(canvas, 0, 0)
      const blob = await new Promise<Blob | null>(resolve => copy.toBlob(resolve, 'image/png'))
      if (!blob) throw new Error('PNG indisponível')
      save(blob, 'vista.png')
    },
    async glb() {
      const snapshotMode = mode
      const model = root.clone()
      model.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.material = o.material.clone()
          // The fine grain is already in baseColor. Keep the export portable.
          o.material.bumpMap = null
          o.material.bumpScale = 1
          if (!o.material.name.startsWith('LED-')) o.material.emissive.setHex(0)
          const glass = mode === 'transparent' && housing.has(o.parent!.userData.id)
          o.material.transparent = glass
          o.material.opacity = glass ? 0.155 : 1
        }
      })
      const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js')
      const data = (await new GLTFExporter().parseAsync(model, { binary: true })) as ArrayBuffer
      save(new Blob([data], { type: 'model/gltf-binary' }), snapshotMode + '.glb')
    },
  }
}
