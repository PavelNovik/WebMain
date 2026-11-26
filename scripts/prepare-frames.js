// Нарезает видео на кадры WebP для фона, который «проигрывается» скроллом.
// Два набора: desktop (весь кадр, ширина до DESKTOP_MAX_WIDTH) и mobile (центральная
// вертикальная часть кадра — на вертикальном экране края всё равно не видны).
// Между кадрами сайт делает плавный переход, поэтому несколько десятков кадров достаточно.
// Кадры кладутся в public/frames/<хеш содержимого>/ — новый набор получает новый адрес,
// поэтому долгий кэш (vercel.json) не показывает старые кадры после перенарезки.
// Запуск: npm run frames  [-- путь/к/видео.mp4]
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import ffmpeg from 'ffmpeg-static'

const input = process.argv[2] || 'video-src/apple-tree.mp4'
const FRAMES = 32
const QUALITY = 50
const DESKTOP_MAX_WIDTH = 1440
// Мобильный кадр — вертикальный: сверху небо (размытый чистый уголок неба из того же кадра,
// поэтому цвет меняется вместе с рассветом), ниже уменьшенное видео, под ним полоса травы
// (полоска травы из низа кадра, чередуется с зеркальной копией — без швов). Полоса уходит
// за нижний край экрана (фон чуть больше экрана из-за параллакса), а дерево с землёй видно.
const MOBILE_WIDTH = 600
const MOBILE_HEIGHT = 1200
const MOBILE_TREE = 0.5 // доля высоты мобильного кадра под видео: меньше — дерево мельче
const MOBILE_GROUND = 0.16 // доля высоты под полосу травы: больше — дерево выше на экране
const MOBILE_FEATHER = 90 // px плавного перехода от неба к видео
const outRoot = 'public/frames'
const manifestPath = 'src/generated/frames.json'

const even = (n) => Math.round(n / 2) * 2

// Длительность и размер кадра из вывода ffmpeg
const probe = spawnSync(ffmpeg, ['-hide_banner', '-i', input], { encoding: 'utf8' }).stderr
const dur = probe.match(/Duration: (\d+):(\d+):([\d.]+)/)
const size = probe.match(/Video:.*?(\d{2,5})x(\d{2,5})/)
if (!dur || !size) {
  console.error(`Не удалось прочитать видео: ${input}`)
  process.exit(1)
}
const duration = +dur[1] * 3600 + +dur[2] * 60 + +dur[3]
const width = +size[1]
const height = +size[2]
const fps = `fps=${FRAMES / duration}`

const dWidth = Math.min(width, DESKTOP_MAX_WIDTH)
const dHeight = even((height * dWidth) / width)
const treeH = even(MOBILE_HEIGHT * MOBILE_TREE)
const cropW = Math.min(width, even((MOBILE_WIDTH * height) / treeH)) // центральная часть видео
const sky = [
  `[s]crop=iw*0.1:ih*0.2:0:0`, // левый верхний угол исходника — чистое небо
  `scale=${MOBILE_WIDTH}:${MOBILE_HEIGHT}`,
  `gblur=sigma=40[bg]`,
].join(',')
const tree = [
  `[c]crop=${cropW}:ih:(iw-${cropW})/2:0`,
  `scale=${MOBILE_WIDTH}:${treeH}:flags=lanczos`,
  `format=rgba`,
  `geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='255*min(1,Y/${MOBILE_FEATHER})'[fg]`,
].join(',')
// трава: 4 полоски чистого луга из левого нижнего угла исходника (без корней и теней дерева) —
// оригинал и зеркальная копия по очереди
const grassH = even((MOBILE_HEIGHT * MOBILE_GROUND) / 4)
const groundH = grassH * 4
const ground = [
  `[g]crop=iw*0.35:ih*0.07:0:ih*0.93,scale=${MOBILE_WIDTH}:${grassH}:flags=lanczos,split[ga][gb]`,
  `[ga]vflip,split[f1][f2]`,
  `[gb]split[o1][o2]`,
  `[f1][o1][f2][o2]vstack=inputs=4[ground]`,
].join(';')
const treeY = MOBILE_HEIGHT - groundH - treeH

const sets = {
  desktop: { vf: `${fps},scale=${dWidth}:${dHeight}:flags=lanczos`, width: dWidth, height: dHeight },
  mobile: {
    vf:
      `${fps},split=3[s][c][g];${sky};${tree};${ground};` +
      `[bg][fg]overlay=0:${treeY}[m1];[m1][ground]overlay=0:${MOBILE_HEIGHT - groundH},format=yuv420p`,
    width: MOBILE_WIDTH,
    height: MOBILE_HEIGHT,
  },
}

const tmpRoot = path.join(outRoot, '_tmp')
fs.rmSync(tmpRoot, { recursive: true, force: true })
const hash = createHash('sha256')

let count = Infinity
for (const [name, set] of Object.entries(sets)) {
  const dir = path.join(tmpRoot, name)
  fs.rmSync(dir, { recursive: true, force: true })
  fs.mkdirSync(dir, { recursive: true })
  const r = spawnSync(
    ffmpeg,
    ['-hide_banner', '-loglevel', 'error', '-i', input, '-an', '-vf', set.vf,
      '-c:v', 'libwebp', '-quality', String(QUALITY), '-compression_level', '6',
      path.join(dir, 'f%03d.webp')],
    { stdio: 'inherit' }
  )
  if (r.status !== 0) process.exit(r.status ?? 1)
  const files = fs.readdirSync(dir).sort()
  for (const f of files) hash.update(name + f).update(fs.readFileSync(path.join(dir, f)))
  const bytes = files.reduce((s, f) => s + fs.statSync(path.join(dir, f)).size, 0)
  count = Math.min(count, files.length)
  console.log(`${name}: ${files.length} кадров, ${set.width}×${set.height}, ${(bytes / 1024 / 1024).toFixed(2)} MB`)
}

// Старые наборы удаляем, новый переносим в папку с хешем
const version = hash.digest('hex').slice(0, 10)
for (const entry of fs.readdirSync(outRoot)) {
  if (entry !== '_tmp') fs.rmSync(path.join(outRoot, entry), { recursive: true, force: true })
}
fs.renameSync(tmpRoot, path.join(outRoot, version))

fs.mkdirSync(path.dirname(manifestPath), { recursive: true })
fs.writeFileSync(
  manifestPath,
  JSON.stringify(
    {
      dir: `/frames/${version}`,
      count,
      ext: 'webp',
      desktop: { width: sets.desktop.width, height: sets.desktop.height },
      mobile: { width: sets.mobile.width, height: sets.mobile.height },
    },
    null,
    2
  ) + '\n'
)
console.log(`→ public/frames/${version}/, ${manifestPath}`)
