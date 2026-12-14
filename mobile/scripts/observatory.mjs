// Render the valley at 3× once. Only Pip and the brass sight move on the device.
// Run with Playwright and its Chromium browser available.
import { Buffer } from 'node:buffer'
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync } from 'node:fs'

const { chromium } = createRequire(import.meta.url)('playwright')
const browser = await chromium.launch({ args: ['--disable-dev-shm-usage'] })
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 600 } })
  const image = await page.evaluate(paint)
  writeFileSync(
    new URL('../assets/images/observatory.webp', import.meta.url),
    Buffer.from(image.split(',')[1], 'base64'),
  )

  // Keep the standalone SVG self-contained, with the same valley as the app.
  const banner = new URL('../../docs/brand/banner.svg', import.meta.url)
  const art = readFileSync(banner, 'utf8').replace(/data:image\/webp;base64,[^"]+/, image)
  writeFileSync(banner, art)
  await page.setContent('<style>body{margin:0}svg{display:block;width:100%}</style>' + art)
  writeFileSync(new URL('../../docs/dapp-store/banner-1200x600.png', import.meta.url), await page.screenshot())
} finally {
  await browser.close()
}

function paint() {
  const canvas = document.createElement('canvas')
  const w = 600,
    h = 540,
    shore = 357,
    scale = 3
  canvas.width = w * scale
  canvas.height = h * scale
  const c = canvas.getContext('2d')
  c.scale(scale, scale)

  function wash(top, bottom, ...colors) {
    const g = c.createLinearGradient(0, top, 0, bottom)
    colors.forEach((color, index) => g.addColorStop(index / (colors.length - 1), color))
    return g
  }
  function rect(x, y, width, height, color) {
    c.fillStyle = color
    c.fillRect(x, y, width, height)
  }
  function shape(d, fill, stroke, width = 1) {
    const p = new Path2D(d)
    if (fill) {
      c.fillStyle = fill
      c.fill(p)
    }
    if (stroke) {
      c.strokeStyle = stroke
      c.lineWidth = width
      c.stroke(p)
    }
  }
  function glow(x, y, rx, ry, color, alpha = 1) {
    c.save()
    c.translate(x, y)
    c.scale(rx, ry)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, color)
    g.addColorStop(0.45, color + '85')
    g.addColorStop(1, color + '00')
    c.globalAlpha = alpha
    rect(-1, -1, 2, 2, g)
    c.restore()
  }
  function glint(x, y, r) {
    glow(x, y, 4 * r, 4 * r, '#ffda9c', 0.32)
    c.save()
    c.translate(x, y)
    c.scale(r, r)
    shape('M0 -1 Q.09 -.08 .76 0 Q.09 .08 0 1.1 Q-.09 .08 -.76 0 Q-.09 -.08 0 -1', '#fff4d4')
    c.restore()
  }

  // Twilight. Keep the light behind Pip broad enough for the shorter crops too.
  rect(0, 0, w, h, wash(0, shore, '#0D0F10', '#1B2236', '#414D74', '#BC8490', '#FFCE8E'))
  glow(134, 209, 295, 132, '#8293c9', 0.23)
  glow(486, 166, 203, 136, '#817db8', 0.3)
  glow(300, 277, 279, 226, '#FFBD86', 0.54)
  glow(300, 239, 180, 173, '#FFE2AA', 0.48)
  glow(300, 334, 265, 84, '#FFE8B0', 0.95)
  // Long, diffused cloud banks and a handful of guide stars.
  glow(53, 224, 134, 8, '#FFD4AE', 0.32)
  glow(540, 191, 104, 6, '#FFC5A9', 0.33)
  glow(432, 234, 167, 5, '#FFE3B8', 0.32)
  for (const star of [
    [94, 140, 5],
    [155, 198, 3],
    [193, 99, 3],
    [476, 118, 5],
    [515, 181, 3],
    [449, 202, 2],
  ])
    glint(...star)
  for (const [x, y] of [
    [132, 158],
    [162, 123],
    [101, 201],
    [241, 74],
    [398, 119],
    [497, 138],
    [547, 172],
    [438, 158],
    [362, 87],
  ]) {
    glow(x, y, 1.7, 1.7, '#ffedce', 0.85)
  }

  // Each range recedes into the warm mist at its base. Only the near banks
  // and the observatory stay in sharp focus.
  c.filter = 'blur(' + 1.7 * scale + 'px)'
  shape(
    'M-8 223 Q23 238 50 265 Q61 275 83 253 Q106 227 122 244 C166 292 165 264 205 299 Q250 337 305 340 Q360 337 401 289 Q418 273 429 283 Q442 292 466 262 Q489 230 498 242 Q511 259 527 239 Q552 205 563 216 Q584 237 608 238 V370 H-8Z',
    wash(212, shore, '#787090', '#C78C8A', '#FFCF95'),
  )
  shape(
    'M420 305 Q458 272 476 251 Q491 232 497 242 Q487 238 481 255 Q474 276 420 305 M492 282 Q516 256 536 229 Q555 207 562 215 Q554 213 546 233 Q536 262 492 282',
    '#FFD09D59',
  )
  c.filter = 'blur(' + 0.9 * scale + 'px)'
  shape(
    'M-8 247 C70 309 78 251 126 287 Q148 306 176 304 Q203 305 224 325 Q251 348 320 350 Q356 334 394 323 Q417 316 444 297 Q466 282 485 279 C531 274 550 244 576 256 Q587 261 608 255 V369 H-8Z',
    wash(246, shore, '#49466B', '#876482', '#E69782'),
  )
  glow(300, 334, 273, 56, '#FFCE90', 0.89)
  shape(
    'M-8 275 Q52 304 104 305 Q150 305 188 333 Q211 349 282 358 L337 358 Q399 342 414 331 C441 311 459 324 500 296 Q531 273 558 284 Q578 290 608 271 V370 H-8Z',
    wash(275, shore, '#282D4A', '#564263', '#B16A6D'),
  )
  c.filter = 'none'
  glow(300, 351, 213, 34, '#FFB078', 0.88)
  glow(300, 355, 99, 19, '#FFF2BD')

  // A small copper dome, its telescope and four warm gallery windows.
  const ink = '#16192B'
  shape('M49 300V271 C50 233 104 233 105 271 V300Z', wash(242, 278, '#644458', '#30273F', ink), '#E7BC94', 1.35)
  shape('M65 270 Q65 246 77 243 Q91 246 91 270', null, '#C78672', 1.3)
  shape('M80 243 Q99 249 99 270 H87 Q87 251 77 243Z', ink)
  shape('M82 257 L116 233 L121 241 L90 262Z M113 234 L120 229 L127 240 L120 244Z', ink, '#E4B386', 1.1)
  rect(44, 268, 66, 31, ink)
  rect(44, 268, 66, 2, '#D89B72')
  rect(40, 284, 74, 2, '#AC725D')
  for (const x of [54, 68, 82, 96]) {
    rect(x, 274, 5, 7, '#FFD994')
    glow(x + 2, 277, 12, 11, '#FF9C44', 0.39)
  }
  glow(79, 277, 45, 14, '#FFAB5C', 0.21)
  function pines(color, points) {
    for (const [x, y, height] of points) {
      c.save()
      c.translate(x, y)
      c.scale(height, height)
      shape(
        'M0 -1 Q-.028 -.755 -.107 -.54 L-.066 -.555 Q-.106 -.35 -.175 -.19 L-.11 -.21 L-.165 0 H.165 L.11 -.21 L.175 -.19 Q.106 -.35 .066 -.555 L.107 -.54 Q.028 -.755 0 -1',
        color,
      )
      c.restore()
    }
  }
  pines(ink, [
    [145, 319, 21],
    [155, 325, 32],
    [170, 332, 17],
    [446, 344, 25],
    [459, 340, 37],
    [471, 337, 21],
    [521, 319, 24],
    [535, 317, 37],
    [549, 313, 28],
  ])
  shape(
    'M0 281 Q27 293 68 292 L107 292 C136 293 143 320 172 327 Q195 332 201 343 Q210 352 254 357 H361 C388 354 404 343 421 343 Q459 342 502 321 C527 309 564 312 600 285 V358 H0Z',
    ink,
  )
  glow(300, 352, 164, 54, '#FFB573', 0.38)

  // A still lake with a soft column of light and long tapering reflections.
  rect(0, shore, w, h - shore, wash(shore, h, '#292038', '#24243E', '#141D30', '#0D0F10'))
  glow(300, 356, 192, 117, '#D88077', 0.74)
  glow(300, 356, 103, 124, '#FFB169', 0.72)
  glow(300, 356, 48, 122, '#FFD796', 0.78)
  glow(300, 357, 97, 6, '#FFEFAC')
  for (const [x, y, width, alpha] of [
    [300, 363, 58, 1],
    [296, 371, 29, 1],
    [317, 379, 54, 0.84],
    [279, 387, 45, 0.62],
    [306, 397, 29, 0.78],
    [298, 410, 60, 0.49],
    [328, 422, 26, 0.43],
    [277, 431, 36, 0.3],
    [237, 378, 20, 0.32],
    [393, 371, 40, 0.28],
    [158, 387, 29, 0.17],
    [467, 399, 46, 0.12],
  ]) {
    glow(x, y, width, 1.9, '#FFF0B9', alpha)
  }
  glow(78, 367, 19, 10, '#FF9A51', 0.2)
  glow(79, 365, 11, 2, '#FFBD75', 0.4)
  glint(308, 384, 3.7)
  const near = '#0F1420'
  pines(near, [
    [36, 389, 82],
    [54, 402, 59],
    [69, 403, 31],
    [535, 401, 39],
    [556, 391, 73],
    [574, 381, 91],
  ])
  shape('M0 338 C58 417 107 391 189 436 Q259 485 300 482 C379 474 413 426 476 416 Q552 405 600 340 V540 H0Z', near)
  rect(0, 0, w, 120, wash(0, 120, '#0D0F10', '#0D0F1000'))
  rect(0, 389, w, h - 389, wash(389, 515, '#0D0F1000', '#0D0F10'))
  return canvas.toDataURL('image/webp', 0.98)
}
