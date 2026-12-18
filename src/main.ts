import '@fontsource-variable/inter/wght.css'
import './style.css'
import {
  createIcons,
  CircleHelp,
  Camera,
  Download,
  Box,
  ChevronDown,
  Maximize,
  PanelRightOpen,
  PanelRightClose,
  Plus,
  Minus,
  Scan,
  Rotate3d,
  Layers,
  Blend,
  Mouse,
  Move,
  MousePointer2,
  Info,
  Cpu,
  Activity,
  X,
  Focus,
  ChevronRight,
  Cable,
  CircuitBoard,
} from 'lucide'
import { studio, views, type Mode, type View } from './studio'
import { ids, indicators, profiles, parts, inside, type Part } from './parts'
const el = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!
const view = el<HTMLSelectElement>('#view'),
  profile = el<HTMLSelectElement>('#profile')
const ledNames = ['Apagado', 'Aceso', 'Piscando']
const main = el('main'),
  panel = el('#components'),
  selection = el('#selection')
const mobile = matchMedia('(max-width: 800px)')
let mode: Mode = 'assembled',
  enabled = true,
  spin = false,
  selected: Part | undefined
for (const name of Object.keys(views)) view.add(new Option(name, name))
for (const name of Object.keys(profiles)) profile.add(new Option(name, name))
el('#leds').innerHTML = indicators.map((name) => '<div><b></b>' + name + '<span></span></div>').join('')
el('#list').innerHTML = ids
  .map((id) => {
    const head =
      id === 'front'
        ? 'Estrutura'
        : id === 'lan1'
          ? 'Conexões e controles'
          : id === 'board'
            ? 'Interior ilustrativo'
            : ''
    return (
      (head ? '<h3>' + head + '</h3>' : '') +
      '<button data-id="' +
      id +
      '"><i data-lucide="' +
      (inside(id) ? 'circuit-board' : ids.indexOf(id) >= 8 ? 'cable' : 'box') +
      '"></i>' +
      parts[id][0] +
      '<i data-lucide="chevron-right"></i></button>'
    )
  })
  .join('')
createIcons({
  icons: {
    CircleHelp,
    Camera,
    Download,
    Box,
    ChevronDown,
    Maximize,
    PanelRightOpen,
    PanelRightClose,
    Plus,
    Minus,
    Scan,
    Rotate3d,
    Layers,
    Blend,
    Mouse,
    Move,
    MousePointer2,
    Info,
    Cpu,
    Activity,
    X,
    Focus,
    ChevronRight,
    Cable,
    CircuitBoard,
  },
})
function notice(message: string) {
  const n = el('#notice')
  n.textContent = message
  n.hidden = false
  clearTimeout(timer)
  timer = window.setTimeout(() => (n.hidden = true), 2800)
}
let timer = 0
function init() {
  const app = studio(
    el<HTMLCanvasElement>('#scene'),
    (id) => choose(id),
    () => angle('Livre'),
  )
  function angle(name: string) {
    el('#angle').textContent = name
    view.value = name
  }
  function rotate(active: boolean) {
    spin = active
    app.rotate(active)
    el('#spin').setAttribute('aria-pressed', String(active))
    if (active) angle('Livre')
  }
  function sidebar(show: boolean) {
    main.classList.toggle('collapsed', !show)
    main.classList.toggle('opened', show && mobile.matches)
  }
  mobile.addEventListener('change', () => main.classList.remove('opened'))
  function tab(components: boolean) {
    panel.hidden = !components
    el('#details').hidden = components
    el('#info').setAttribute('aria-pressed', String(!components))
    el('#tree').setAttribute('aria-pressed', String(components))
    if (!components) choose()
  }
  function change(next: Mode) {
    rotate(false)
    mode = next
    angle('Perspectiva')
    document
      .querySelectorAll<HTMLElement>('[data-mode]')
      .forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.mode === mode)))
    choose()
    app.change(next)
    el('#illustration').hidden = mode === 'assembled'
  }
  function choose(id?: Part, focus = false) {
    if (id && focus && inside(id) && mode === 'assembled') change('transparent')
    selected = id
    app.select(id, focus)
    selection.hidden = !id
    document
      .querySelectorAll<HTMLElement>('[data-id]')
      .forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.id === id)))
    if (!id) return
    rotate(false)
    if (focus) angle('Detalhe')
    sidebar(true)
    tab(true)
    el('#selection h2').textContent = parts[id][0]
    el('#selection p').textContent = (inside(id) ? 'Representação ilustrativa. ' : '') + parts[id][1]
    panel.scrollTop = 0
  }
  function simulate() {
    const code = enabled ? profiles[profile.value as keyof typeof profiles] : '000000000'
    app.light(code)
    profile.disabled = !enabled
    el('#switch').setAttribute('aria-checked', String(enabled))
    document.querySelectorAll<HTMLElement>('#leds div').forEach((row, i) => {
      row.dataset.state = code[i]
      row.querySelector('span')!.textContent = ledNames[+code[i]]
    })
  }
  el('#info').onclick = () => tab(false)
  el('#tree').onclick = () => tab(true)
  el('#hide').onclick = () => sidebar(false)
  el('#show').onclick = () => sidebar(true)
  el('#switch').onclick = () => {
    enabled = !enabled
    simulate()
  }
  profile.onchange = simulate
  simulate()
  el('#plus').onclick = () => app.zoom(0.82)
  el('#minus').onclick = () => app.zoom(1 / 0.82)
  el('#home').onclick = () => change(mode)
  el('#spin').onclick = () => rotate(!spin)
  el('#clear').onclick = () => {
    choose()
    app.view('Perspectiva')
    angle('Perspectiva')
  }
  el('#focus').onclick = () => {
    choose(selected, true)
    if (mobile.matches) sidebar(false)
  }
  el('#list').onclick = (e) => {
    const btn = (e.target as Element).closest('button')
    if (btn) choose(btn.dataset.id as Part, true)
  }
  document
    .querySelectorAll<HTMLButtonElement>('[data-mode]')
    .forEach((btn) => (btn.onclick = () => change(btn.dataset.mode as Mode)))
  view.onchange = () => {
    rotate(false)
    angle(view.value)
    app.view(view.value as View)
  }
  const guide = el<HTMLDialogElement>('#guide')
  el('#help').onclick = () => guide.showModal()
  el('#close').onclick = () => guide.close()
  el('#full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else if (document.fullscreenEnabled) await document.documentElement.requestFullscreen()
      else document.body.classList.toggle('compact')
    } catch {
      notice('Tela cheia indisponível neste navegador')
    }
  }
  el('#png').onclick = async () => {
    try {
      await app.png()
      notice('Captura PNG gerada')
    } catch {
      notice('Não foi possível capturar a imagem. Tente novamente.')
    }
  }
  const glb = el<HTMLButtonElement>('#glb')
  glb.onclick = async () => {
    glb.disabled = true
    notice('Preparando arquivo GLB…')
    try {
      await app.glb()
      notice('Modelo GLB exportado')
    } catch (error) {
      console.error(error)
      notice('Falha ao exportar o modelo')
    } finally {
      glb.disabled = false
    }
  }
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !guide.open) {
      choose()
      if (mobile.matches) sidebar(false)
    }
  })
}
const failure = el<HTMLDialogElement>('#failure')
el('#retry').onclick = () => location.reload()
function showFailure(message: string) {
  el('#loading').hidden = true
  el('#reason').textContent = message
  if (!failure.open) failure.showModal()
}
el('#scene').addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  showFailure('A conexão com o processador gráfico foi interrompida. Feche outras abas com gráficos 3D e tente novamente.')
})
try {
  init()
  requestAnimationFrame(() => { el('#loading').hidden = true })
} catch (error) {
  console.error(error)
  showFailure('Abra o arquivo no Chrome ou Edge atualizado com WebGL 2. Em Configurações, procure “aceleração gráfica”, ative a opção e reinicie o navegador.')
}
