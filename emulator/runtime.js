const fs = require("fs/promises")
const fsSync = require("fs")
const path = require("path")
const vm = require("vm")

const { createCanvas, GlobalFonts } = require("@napi-rs/canvas")
const { buildMockOpenWeather, buildMockOpenMeteo, buildMockDwdAlerts } = require("./mock-weather")

const rootDir = path.resolve(__dirname, "..")
const lucideFontPath = path.join(rootDir, "node_modules", "lucide-static", "font", "lucide.ttf")
// Text font for the emulator: Inter, a free font that is very close to Apple's
// SF Pro (same proportions, similar width). SF Pro itself may not be shipped in a
// public repository. In the HTML preview, Apple devices use the real system font.
const INTER_WEIGHTS = [100, 200, 300, 400, 500, 600, 700, 800, 900]
const interFontPath = (weight) =>
  path.join(
    rootDir,
    "node_modules",
    "@fontsource",
    "inter",
    "files",
    `inter-latin-${weight}-normal.woff`
  )
const lucideCodepointsPath = path.join(
  rootDir,
  "node_modules",
  "lucide-static",
  "font",
  "codepoints.json"
)
let lucideFontRegistered = false
let emulatorTextFontsRegistered = false
let interFontFaceCss = null
let lucideCodepoints = null

const DEFAULT_DRAW_CONTEXT_SCALE = 2

const DEFAULT_WIDGET_SIZES = {
  large: { width: 360, height: 379 },
  medium: { width: 360, height: 170 },
  small: { width: 170, height: 170 },
  extraLarge: { width: 748, height: 356 },
  accessoryCircular: { width: 76, height: 76 },
  accessoryRectangular: { width: 160, height: 72 },
  accessoryInline: { width: 248, height: 26 },
}

// Widget sizes in points per screen size (portrait), from Apple's Human Interface
// Guidelines. Choose one with "device" in emulator.config.json.
// "402x874" (iPhone 16 Pro / 17 Pro / 17) is not in Apple's table; its large size was
// measured from a home screen screenshot, medium and small are scaled from that, and
// the lock screen sizes are taken from the next smaller iPhone (393x852).
// iPads have no lock screen widgets in this table, but the extra large size.
const DEVICE_WIDGET_SIZES = {
  "440x956": iphone([170, 170], [364, 170], [364, 382], [76, 76], [172, 76], [257, 26]),
  "430x932": iphone([170, 170], [364, 170], [364, 382], [76, 76], [172, 76], [257, 26]),
  "428x926": iphone([170, 170], [364, 170], [364, 382], [76, 76], [172, 76], [257, 26]),
  "414x896": iphone([169, 169], [360, 169], [360, 379], [76, 76], [160, 72], [248, 26]),
  "402x874": iphone([164, 164], [350, 164], [350, 366], [72, 72], [160, 72], [234, 26]),
  "393x852": iphone([158, 158], [338, 158], [338, 354], [72, 72], [160, 72], [234, 26]),
  "390x844": iphone([158, 158], [338, 158], [338, 354], [72, 72], [160, 72], [234, 26]),
  "375x812": iphone([155, 155], [329, 155], [329, 345], [72, 72], [157, 72], [225, 26]),
  // iPads
  "1024x1366": ipad(160, 356, 748), // iPad Pro 12.9"
  "1032x1376": ipad(160, 356, 748), // iPad Pro 13" (M4), not in Apple's table, assumed like 12.9"
  "834x1194": ipad(136, 300, 628), // iPad Pro 11"
  "820x1180": ipad(136, 300, 628), // iPad Air, iPad 10th gen.
  "810x1080": ipad(124, 272, 568), // iPad 9th gen.
  "744x1133": ipad(120, 260, 540), // iPad mini
}

function iphone(small, medium, large, circular, rectangular, inline) {
  return {
    small,
    medium,
    large,
    accessoryCircular: circular,
    accessoryRectangular: rectangular,
    accessoryInline: inline,
  }
}

function ipad(small, wide, extraLargeWidth) {
  return {
    small: [small, small],
    medium: [wide, small],
    large: [wide, wide],
    extraLarge: [extraLargeWidth, wide],
  }
}

// Resolves "device" and "widgetSizes" from the config. widgetSizes wins, so single
// values can still be overridden.
function resolveWidgetSizes(options) {
  const preset = DEVICE_WIDGET_SIZES[options.device]
  if (options.device && !preset) {
    console.warn(
      `Unbekanntes Geraet "${options.device}". Bekannt: ${Object.keys(DEVICE_WIDGET_SIZES).join(", ")}`
    )
  }

  const fromPreset = {}
  for (const [family, [width, height]] of Object.entries(preset || {})) {
    fromPreset[family] = { width, height }
  }
  return { ...fromPreset, ...(options.widgetSizes || {}) }
}

// The emulator clock. With "now" in the config (e.g. "2026-12-03T21:30") the widget
// sees that time; the clock keeps running from there.
function createClock(nowOption) {
  const parsed = nowOption ? new Date(nowOption).getTime() : NaN
  const offset = Number.isFinite(parsed) ? parsed - Date.now() : 0
  return { now: () => Date.now() + offset }
}

// A Date class for the script sandbox that follows the emulator clock.
function createSandboxDate(clock) {
  return class EmulatorDate extends Date {
    constructor(...args) {
      if (args.length === 0) {
        super(clock.now())
      } else {
        super(...args)
      }
    }

    static now() {
      return clock.now()
    }
  }
}

// Font mode of the HTML currently being rendered ("auto" or "inter").
let currentFontMode = "auto"

const SYMBOL_GLYPHS = {
  "cloud.bolt.rain.fill": "⛈",
  "cloud.drizzle.fill": "🌦",
  "cloud.rain.fill": "🌧",
  "cloud.sleet.fill": "🌨",
  "cloud.snow.fill": "❄",
  snow: "❄",
  tornado: "🌪",
  "cloud.fog.fill": "🌫",
  "sun.haze.fill": "🌤",
  "moon.stars.fill": "🌙",
  "sun.max.fill": "☀",
  "cloud.moon.fill": "☁",
  "cloud.sun.fill": "⛅",
  "cloud.fill": "☁",
  "sunrise.fill": "🌅",
  "sunset.fill": "🌇",
}

const SYMBOL_ICON_NAMES = {
  "cloud.bolt.rain.fill": "cloud-lightning",
  "cloud.drizzle.fill": "cloud-drizzle",
  "cloud.rain.fill": "cloud-rain",
  "cloud.sleet.fill": "cloud-rain-wind",
  "cloud.snow.fill": "cloud-snow",
  snow: "snowflake",
  tornado: "tornado",
  "cloud.fog.fill": "cloud-fog",
  "sun.haze.fill": "sun-dim",
  "moon.stars.fill": "moon-star",
  "sun.max.fill": "sun",
  "cloud.moon.fill": "cloud-moon",
  "cloud.sun.fill": "cloud-sun",
  "cloud.fill": "cloud",
  "sunrise.fill": "sunrise",
  "sunset.fill": "sunset",
}

function ensureLucideFontRegistered() {
  if (lucideFontRegistered) {
    return
  }

  if (fsSync.existsSync(lucideFontPath)) {
    GlobalFonts.registerFromPath(lucideFontPath, "LucideSymbols")
    lucideFontRegistered = true
  }
}

// Registers one canvas font family per weight ("EmulatorInter400", ...).
function ensureEmulatorTextFontsRegistered() {
  if (emulatorTextFontsRegistered) {
    return
  }

  for (const weight of INTER_WEIGHTS) {
    if (fsSync.existsSync(interFontPath(weight))) {
      GlobalFonts.registerFromPath(interFontPath(weight), `EmulatorInter${weight}`)
    }
  }

  emulatorTextFontsRegistered = true
}

// Nearest available Inter weight for a CSS weight ("600" -> 600).
function interWeight(weight) {
  const value = Number(weight) || 400
  return INTER_WEIGHTS.reduce((best, w) =>
    Math.abs(w - value) < Math.abs(best - value) ? w : best
  )
}

// @font-face rules with Inter embedded as data URIs, so the preview HTML works offline
// and without a server.
function getInterFontFaceCss() {
  if (interFontFaceCss !== null) {
    return interFontFaceCss
  }

  interFontFaceCss = [300, 400, 500, 600, 700]
    .filter((weight) => fsSync.existsSync(interFontPath(weight)))
    .map((weight) => {
      const data = fsSync.readFileSync(interFontPath(weight)).toString("base64")
      return `@font-face { font-family: "Emulator Inter"; font-weight: ${weight}; src: url(data:font/woff;base64,${data}) format("woff"); }`
    })
    .join("\n")
  return interFontFaceCss
}

// CSS font stack for Scriptable's system font in the HTML preview.
// "auto": SF Pro on Apple devices (-apple-system), Inter everywhere else.
// "inter": always Inter, so the preview looks the same on every computer.
function systemFontStack(fontMode) {
  // Single quotes: this ends up inside a style="..." attribute.
  return fontMode === "inter"
    ? `'Emulator Inter', sans-serif`
    : `-apple-system, BlinkMacSystemFont, 'Emulator Inter', sans-serif`
}

function getLucideCodepoints() {
  if (!lucideCodepoints) {
    lucideCodepoints = JSON.parse(fsSync.readFileSync(lucideCodepointsPath, "utf8"))
  }

  return lucideCodepoints
}

function getSymbolGlyph(symbolName) {
  ensureLucideFontRegistered()
  const iconName = SYMBOL_ICON_NAMES[symbolName]
  const codepoint = iconName ? getLucideCodepoints()[iconName] : null

  if (codepoint) {
    return {
      glyph: String.fromCodePoint(codepoint),
      fontFamily: "LucideSymbols",
    }
  }

  return {
    glyph: SYMBOL_GLYPHS[symbolName] || "□",
    fontFamily: null,
  }
}

function fontCss(font, overrideFamily = null) {
  if (!overrideFamily) {
    if (font.name === "system-ui") {
      ensureEmulatorTextFontsRegistered()
      const family = `EmulatorInter${interWeight(font.weight)}`
      return `${font.style} ${font.weight} ${font.size}px ${family}`
    }

    return font.toCss()
  }

  return `${font.style} ${font.weight} ${font.size}px ${overrideFamily}`
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
}

function clampPadding(value) {
  return Number.isFinite(value) ? Math.max(0, value) : 0
}

function widgetSizeForFamily(family, overrides = {}) {
  const normalizedFamily = DEFAULT_WIDGET_SIZES[family] ? family : "large"
  const fallbackSize = DEFAULT_WIDGET_SIZES[normalizedFamily]
  const override = overrides?.[normalizedFamily]

  return {
    width:
      Number.isFinite(override?.width) && override.width > 0 ? override.width : fallbackSize.width,
    height:
      Number.isFinite(override?.height) && override.height > 0
        ? override.height
        : fallbackSize.height,
  }
}

function normalizeHex(hex) {
  const value = String(hex || "000000")
    .trim()
    .replace(/^#/, "")
  return value.length === 3
    ? value
        .split("")
        .map((char) => char + char)
        .join("")
    : value.padEnd(6, "0").slice(0, 6)
}

class Color {
  constructor(hex, alpha = 1) {
    this.hex = normalizeHex(hex)
    this.alpha = alpha
  }

  toRgba() {
    const red = Number.parseInt(this.hex.slice(0, 2), 16)
    const green = Number.parseInt(this.hex.slice(2, 4), 16)
    const blue = Number.parseInt(this.hex.slice(4, 6), 16)
    return `rgba(${red}, ${green}, ${blue}, ${this.alpha})`
  }

  static gray() {
    return new Color("808080", 1)
  }

  static black() {
    return new Color("000000", 1)
  }

  static white() {
    return new Color("ffffff", 1)
  }
}

class Font {
  constructor(name, size, options = {}) {
    this.name = name
    this.size = size
    this.weight = options.weight || "400"
    this.style = options.style || "normal"
  }

  static systemFont(size) {
    return new Font("system-ui", size)
  }

  static ultraLightSystemFont(size) {
    return new Font("system-ui", size, { weight: "200" })
  }

  static lightSystemFont(size) {
    return new Font("system-ui", size, { weight: "300" })
  }

  static regularSystemFont(size) {
    return new Font("system-ui", size, { weight: "400" })
  }

  static mediumSystemFont(size) {
    return new Font("system-ui", size, { weight: "500" })
  }

  static semiboldSystemFont(size) {
    return new Font("system-ui", size, { weight: "600" })
  }

  static boldSystemFont(size) {
    return new Font("system-ui", size, { weight: "700" })
  }

  static heavySystemFont(size) {
    return new Font("system-ui", size, { weight: "800" })
  }

  static blackSystemFont(size) {
    return new Font("system-ui", size, { weight: "900" })
  }

  static italicSystemFont(size) {
    return new Font("system-ui", size, { style: "italic" })
  }

  toCss() {
    return `${this.style} ${this.weight} ${this.size}px ${this.name}`
  }
}

class Size {
  constructor(width = 0, height = 0) {
    this.width = width
    this.height = height
  }
}

class Point {
  constructor(x = 0, y = 0) {
    this.x = x
    this.y = y
  }
}

class Rect {
  constructor(x = 0, y = 0, width = 0, height = 0) {
    this.x = x
    this.y = y
    this.width = width
    this.height = height
  }
}

class Path {
  constructor() {
    this.commands = []
  }

  move(point) {
    this.commands.push({ type: "move", point })
  }

  addLine(point) {
    this.commands.push({ type: "line", point })
  }

  addRoundedRect(rect, radiusX, radiusY) {
    this.commands.push({ type: "roundedRect", rect, radiusX, radiusY })
  }

  addEllipse(rect) {
    this.commands.push({ type: "ellipse", rect })
  }
}

class LinearGradient {
  constructor() {
    this.colors = []
    this.locations = []
  }
}

class DateFormatter {
  constructor() {
    this.locale = undefined
    this.dateFormat = undefined
    this.dateStyle = "medium"
    this.timeStyle = undefined
  }

  useNoDateStyle() {
    this.dateStyle = undefined
  }

  useShortTimeStyle() {
    this.timeStyle = "short"
  }

  string(date) {
    if (this.dateFormat) {
      return formatDatePattern(date, this.dateFormat, this.locale)
    }

    const options = {}

    if (this.dateStyle) {
      options.dateStyle = this.dateStyle
    }

    if (this.timeStyle) {
      options.timeStyle = this.timeStyle
    }

    return new Intl.DateTimeFormat(this.locale || undefined, options).format(date)
  }
}

function formatDatePattern(date, pattern, locale) {
  const lookup = {
    yyyy: () => String(date.getFullYear()),
    MMMM: () => new Intl.DateTimeFormat(locale || undefined, { month: "long" }).format(date),
    MMM: () => new Intl.DateTimeFormat(locale || undefined, { month: "short" }).format(date),
    EEEE: () => new Intl.DateTimeFormat(locale || undefined, { weekday: "long" }).format(date),
    EEE: () => new Intl.DateTimeFormat(locale || undefined, { weekday: "short" }).format(date),
    dd: () => String(date.getDate()).padStart(2, "0"),
    d: () => String(date.getDate()),
    HH: () => String(date.getHours()).padStart(2, "0"),
    H: () => String(date.getHours()),
    mm: () => String(date.getMinutes()).padStart(2, "0"),
  }

  return Object.keys(lookup)
    .sort((left, right) => right.length - left.length)
    .reduce((result, token) => result.replaceAll(token, lookup[token]()), pattern)
}

function applyPathToContext(ctx, path) {
  ctx.beginPath()

  for (const command of path.commands) {
    if (command.type === "move") {
      ctx.moveTo(command.point.x, command.point.y)
      continue
    }

    if (command.type === "line") {
      ctx.lineTo(command.point.x, command.point.y)
      continue
    }

    if (command.type === "roundedRect") {
      const { rect, radiusX, radiusY } = command
      roundRectPath(ctx, rect.x, rect.y, rect.width, rect.height, Math.min(radiusX, radiusY))
      continue
    }

    if (command.type === "ellipse") {
      const { rect } = command
      ctx.ellipse(
        rect.x + rect.width / 2,
        rect.y + rect.height / 2,
        rect.width / 2,
        rect.height / 2,
        0,
        0,
        Math.PI * 2
      )
    }
  }
}

function roundRectPath(ctx, x, y, width, height, radius) {
  const safeRadius = Math.max(0, Math.min(radius, width / 2, height / 2))
  ctx.moveTo(x + safeRadius, y)
  ctx.lineTo(x + width - safeRadius, y)
  ctx.quadraticCurveTo(x + width, y, x + width, y + safeRadius)
  ctx.lineTo(x + width, y + height - safeRadius)
  ctx.quadraticCurveTo(x + width, y + height, x + width - safeRadius, y + height)
  ctx.lineTo(x + safeRadius, y + height)
  ctx.quadraticCurveTo(x, y + height, x, y + height - safeRadius)
  ctx.lineTo(x, y + safeRadius)
  ctx.quadraticCurveTo(x, y, x + safeRadius, y)
}

function createSymbolCanvas(symbolImage, width, height, tintColor = null) {
  const font = symbolImage.font || Font.systemFont(Math.min(width, height) * 0.85)
  const symbol = getSymbolGlyph(symbolImage.symbolName)
  const canvas = createCanvas(width, height)
  const canvasContext = canvas.getContext("2d")

  canvasContext.font = fontCss(font, symbol.fontFamily)
  canvasContext.fillStyle = (tintColor || symbolImage.tintColor || Color.white()).toRgba()
  canvasContext.textAlign = "center"
  canvasContext.textBaseline = "middle"
  canvasContext.fillText(symbol.glyph, width / 2, height / 2)

  return canvas
}

function drawSymbol(ctx, symbolImage, point) {
  const font = symbolImage.font || Font.systemFont(34)
  const size = Math.max(24, Math.round(font.size || 30))
  const canvas = createSymbolCanvas(symbolImage, size, size)
  ctx.drawImage(canvas, point.x, point.y, size, size)
}

function canvasImageToDataUri(canvas) {
  return `data:image/png;base64,${canvas.toBuffer("image/png").toString("base64")}`
}

class DrawContext {
  constructor(screenScale = DEFAULT_DRAW_CONTEXT_SCALE) {
    this.opaque = false
    this.respectScreenScale = true
    this._screenScale =
      Number.isFinite(screenScale) && screenScale > 0 ? screenScale : DEFAULT_DRAW_CONTEXT_SCALE
    this._size = new Size(0, 0)
    this._textColor = Color.white()
    this._fillColor = Color.white()
    this._strokeColor = Color.white()
    this._lineWidth = 1
    this._font = Font.systemFont(14)
    this._textAlignment = "left"
    this._path = null
    this._createCanvas()
  }

  set size(value) {
    this._size = value
    this._createCanvas()
  }

  get size() {
    return this._size
  }

  _createCanvas() {
    const width = Math.max(1, Math.round(this._size.width || 1))
    const height = Math.max(1, Math.round(this._size.height || 1))
    this.canvas = createCanvas(width, height)
    this.ctx = this.canvas.getContext("2d")
    this.ctx.textBaseline = "top"
  }

  setTextAlignedCenter() {
    this._textAlignment = "center"
    this.ctx.textAlign = "center"
  }

  setFont(font) {
    this._font = font
    this.ctx.font = fontCss(font)
  }

  setTextColor(color) {
    this._textColor = color
    this.ctx.fillStyle = color.toRgba()
  }

  setFillColor(color) {
    this._fillColor = color
    this.ctx.fillStyle = color.toRgba()
  }

  setStrokeColor(color) {
    this._strokeColor = color
    this.ctx.strokeStyle = color.toRgba()
  }

  setLineWidth(width) {
    this._lineWidth = width
    this.ctx.lineWidth = width
  }

  addPath(pathValue) {
    this._path = pathValue
  }

  fillPath() {
    if (!this._path) {
      return
    }

    this.ctx.save()
    this.ctx.fillStyle = this._fillColor.toRgba()
    applyPathToContext(this.ctx, this._path)
    this.ctx.fill()
    this.ctx.restore()
  }

  strokePath() {
    if (!this._path) {
      return
    }

    this.ctx.save()
    this.ctx.strokeStyle = this._strokeColor.toRgba()
    this.ctx.lineWidth = this._lineWidth
    applyPathToContext(this.ctx, this._path)
    this.ctx.stroke()
    this.ctx.restore()
  }

  drawText(text, point) {
    this.ctx.save()
    this.ctx.font = fontCss(this._font)
    this.ctx.fillStyle = this._textColor.toRgba()
    this.ctx.textAlign = this._textAlignment
    this.ctx.fillText(text, point.x, point.y)
    this.ctx.restore()
  }

  drawTextInRect(text, rect) {
    this.ctx.save()
    this.ctx.font = fontCss(this._font)
    this.ctx.fillStyle = this._textColor.toRgba()
    this.ctx.textAlign = this._textAlignment

    const textX = this._textAlignment === "center" ? rect.x + rect.width / 2 : rect.x

    this.ctx.fillText(text, textX, rect.y)
    this.ctx.restore()
  }

  drawImageAtPoint(image, point) {
    if (!image) {
      return
    }

    if (image.type === "symbol") {
      drawSymbol(this.ctx, image, point)
      return
    }

    if (image.type === "canvas-image") {
      this.ctx.drawImage(image.canvas, point.x, point.y)
    }
  }

  getImage() {
    const displayWidth = this.respectScreenScale
      ? this.canvas.width / this._screenScale
      : this.canvas.width
    const displayHeight = this.respectScreenScale
      ? this.canvas.height / this._screenScale
      : this.canvas.height

    return {
      type: "canvas-image",
      width: this.canvas.width,
      height: this.canvas.height,
      displayWidth,
      displayHeight,
      canvas: this.canvas,
      dataUri: canvasImageToDataUri(this.canvas),
    }
  }
}

class WidgetText {
  constructor(text) {
    this.type = "text"
    this.text = text
    this.font = Font.systemFont(14)
    this.textColor = Color.white()
    this.textAlignment = "left"
  }

  rightAlignText() {
    this.textAlignment = "right"
  }

  centerAlignText() {
    this.textAlignment = "center"
  }

  leftAlignText() {
    this.textAlignment = "left"
  }

  toJSON() {
    return {
      type: this.type,
      text: this.text,
      font: this.font,
      textColor: this.textColor,
      textAlignment: this.textAlignment,
    }
  }
}

class WidgetImage {
  constructor(image) {
    this.type = "image"
    this.image = image
    this.imageSize = null
    this.tintColor = null
  }

  toJSON() {
    return {
      type: this.type,
      image: serializeImage(this.image),
      imageSize: this.imageSize,
      tintColor: this.tintColor,
    }
  }
}

class WidgetSpacer {
  constructor(length = null) {
    this.type = "spacer"
    this.length = length
  }

  toJSON() {
    return { type: this.type, length: this.length }
  }
}

class WidgetStack {
  constructor(kind = "stack") {
    this.type = kind
    this.children = []
    // Like Scriptable: stacks are horizontal by default, only ListWidget is vertical.
    this.layout = kind === "widget" ? "vertical" : "horizontal"
    this.padding = { top: 0, right: 0, bottom: 0, left: 0 }
    this.spacing = 0
    this.size = new Size(0, 0)
    this.url = null
    this.borderWidth = 0
    this.backgroundColor = null
    this.centerContent = false
    this.contentAlignment = "stretch"
  }

  addStack() {
    const stack = new WidgetStack()
    this.children.push(stack)
    return stack
  }

  addText(text) {
    const item = new WidgetText(text)
    this.children.push(item)
    return item
  }

  addImage(image) {
    const item = new WidgetImage(image)
    this.children.push(item)
    return item
  }

  addSpacer(length = null) {
    const spacer = new WidgetSpacer(length)
    this.children.push(spacer)
    return spacer
  }

  layoutHorizontally() {
    this.layout = "horizontal"
  }

  layoutVertically() {
    this.layout = "vertical"
  }

  setPadding(top, right, bottom, left) {
    this.padding = { top, right, bottom, left }
  }

  centerAlignContent() {
    this.centerContent = true
    this.contentAlignment = "center"
  }

  toJSON() {
    return {
      type: this.type,
      layout: this.layout,
      padding: this.padding,
      spacing: this.spacing,
      size: this.size,
      url: this.url,
      borderWidth: this.borderWidth,
      backgroundColor: this.backgroundColor,
      centerContent: this.centerContent,
      contentAlignment: this.contentAlignment,
      children: this.children.map((child) => child.toJSON()),
    }
  }
}

class ListWidget extends WidgetStack {
  constructor() {
    super("widget")
    this.backgroundColor = null
    this.backgroundGradient = null
    this.backgroundImage = null
    this.refreshAfterDate = null
    // Lock screen: grey circle/rounded rectangle behind the content.
    this.addAccessoryWidgetBackground = false
  }

  async presentLarge() {}

  async presentExtraLarge() {}

  async presentAccessoryCircular() {}

  async presentAccessoryRectangular() {}

  async presentAccessoryInline() {}

  async presentMedium() {}

  async presentSmall() {}

  toJSON() {
    return {
      ...super.toJSON(),
      backgroundColor: this.backgroundColor,
      backgroundGradient: this.backgroundGradient,
      backgroundImage: serializeImage(this.backgroundImage),
      refreshAfterDate: this.refreshAfterDate,
      addAccessoryWidgetBackground: this.addAccessoryWidgetBackground,
    }
  }
}

class SFSymbol {
  constructor(name) {
    this.name = name
    this.font = Font.systemFont(24)
  }

  applyFont(font) {
    this.font = font
  }

  get image() {
    return {
      type: "symbol",
      symbolName: this.name,
      font: this.font,
      tintColor: null,
    }
  }

  static named(name) {
    return new SFSymbol(name)
  }
}

function serializeImage(image) {
  if (!image) {
    return null
  }

  if (image.type === "canvas-image") {
    return {
      type: image.type,
      width: image.width,
      height: image.height,
      displayWidth: image.displayWidth,
      displayHeight: image.displayHeight,
      dataUri: image.dataUri,
    }
  }

  if (image.type === "symbol") {
    return {
      type: image.type,
      symbolName: image.symbolName,
    }
  }

  if (image.type === "file-image") {
    return {
      type: image.type,
      width: image.width,
      height: image.height,
      dataUri: image.dataUri,
    }
  }

  return image
}

class Request {
  constructor(url) {
    this.url = url
  }

  async loadJSON() {
    const { options } = this.runtime
    const nowMs = this.runtime.clock.now()

    if (options.useMockWeather) {
      if (this.url.includes("/data/3.0/onecall")) {
        return buildMockOpenWeather(options, nowMs)
      }
      if (this.url.includes("api.open-meteo.com")) {
        return buildMockOpenMeteo(options, nowMs)
      }
      if (this.url.includes("api.brightsky.dev/alerts")) {
        return buildMockDwdAlerts(options, nowMs)
      }
    }

    const response = await fetch(this.url)
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} fuer ${this.url}`)
    }

    return response.json()
  }

  async load() {
    if (this.url === "https://openweathermap.org") {
      return Buffer.from("ok")
    }

    const response = await fetch(this.url)
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} fuer ${this.url}`)
    }

    return Buffer.from(await response.arrayBuffer())
  }
}

class FileManager {
  constructor(baseDir) {
    this.baseDir = baseDir
  }

  documentsDirectory() {
    return this.baseDir
  }

  joinPath(...parts) {
    return path.join(...parts)
  }

  fileExists(filePath) {
    return require("fs").existsSync(filePath)
  }

  readString(filePath) {
    return require("fs").readFileSync(filePath, "utf8")
  }

  writeString(filePath, value) {
    require("fs").mkdirSync(path.dirname(filePath), { recursive: true })
    require("fs").writeFileSync(filePath, value, "utf8")
  }

  readImage(filePath) {
    const buffer = require("fs").readFileSync(filePath)
    return {
      type: "file-image",
      width: 0,
      height: 0,
      dataUri: `data:image/${path.extname(filePath).slice(1) || "png"};base64,${buffer.toString("base64")}`,
      buffer,
    }
  }

  writeImage(filePath, image) {
    require("fs").mkdirSync(path.dirname(filePath), { recursive: true })

    if (image?.type === "canvas-image") {
      require("fs").writeFileSync(filePath, image.canvas.toBuffer("image/png"))
      return
    }

    if (image?.buffer) {
      require("fs").writeFileSync(filePath, image.buffer)
    }
  }

  modificationDate(filePath) {
    return require("fs").statSync(filePath).mtime
  }

  static local() {
    throw new Error("FileManager.local() muss ueber den Runtime-Kontext gebunden werden.")
  }
}

class Runtime {
  constructor(options) {
    this.options = {
      widgetFamily: options.widgetFamily || "large",
      widgetSizes: options.widgetSizes || {},
      locale: options.locale || "de-DE",
      useMockWeather: options.useMockWeather !== false,
      location: options.location || {
        latitude: 52.52,
        longitude: 13.405,
        locality: "Berlin",
      },
      scriptPath: options.scriptPath,
      showAlerts: Boolean(options.showAlerts),
      keychain: options.keychain || {},
      mockScenario: options.mockScenario || "sunny",
      now: options.now || null,
      font: options.font || "auto",
      device: options.device || null,
      // Simulates a start via "scriptable:///run/...?open=..." (a tap on the widget).
      queryParameters: options.queryParameters || {},
    }
    this.options.widgetSizes = resolveWidgetSizes({
      ...options,
      widgetSizes: this.options.widgetSizes,
    })
    this.clock = createClock(this.options.now)
    this.widget = null
    this.documentsDir = path.join(path.dirname(this.options.scriptPath), ".scriptable-documents")
  }

  async run() {
    await fs.mkdir(this.documentsDir, { recursive: true })
    const source = await fs.readFile(this.options.scriptPath, "utf8")
    const wrappedSource = `(async () => {\n${source}\n})()`
    const sandbox = this.createSandbox()
    const context = vm.createContext(sandbox)
    const script = new vm.Script(wrappedSource, { filename: this.options.scriptPath })
    await script.runInContext(context)
  }

  createSandbox() {
    const runtime = this
    const fileManager = new FileManager(this.documentsDir)

    function importModule(moduleName) {
      const baseDir = path.dirname(runtime.options.scriptPath)
      const normalizedPath = moduleName.endsWith(".js") ? moduleName : `${moduleName}.js`
      const resolvedPath = path.isAbsolute(normalizedPath)
        ? normalizedPath
        : path.resolve(baseDir, normalizedPath)

      delete require.cache[resolvedPath]
      return require(resolvedPath)
    }

    class BoundRequest extends Request {
      constructor(url) {
        super(url)
        this.runtime = runtime
      }
    }

    class BoundFileManager extends FileManager {
      static local() {
        return fileManager
      }
    }

    const Script = {
      setWidget: (widget) => {
        runtime.widget = widget
      },
      complete: () => {},
    }

    const Device = {
      locale: () => runtime.options.locale,
    }

    const Location = {
      current: async () => ({
        latitude: runtime.options.location.latitude,
        longitude: runtime.options.location.longitude,
      }),
      reverseGeocode: async () => [{ locality: runtime.options.location.locality }],
    }

    // In-memory Keychain. With mock weather it already holds a dummy API key,
    // so the widget does not stop with "missing API key".
    const keychainStore = new Map(Object.entries(runtime.options.keychain || {}))
    if (runtime.options.useMockWeather && !keychainStore.has("weatherline-openweather-api-key")) {
      keychainStore.set("weatherline-openweather-api-key", "mock-api-key")
    }
    const Keychain = {
      contains: (key) => keychainStore.has(key),
      get: (key) => {
        if (!keychainStore.has(key)) {
          throw new Error(`Keychain enthaelt keinen Eintrag fuer ${key}`)
        }
        return keychainStore.get(key)
      },
      set: (key, value) => keychainStore.set(key, value),
      remove: (key) => keychainStore.delete(key),
    }

    const Photos = {
      fromLibrary: async () => ({
        type: "canvas-image",
        width: 1,
        height: 1,
        canvas: createCanvas(1, 1),
        dataUri:
          "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9quNQAAAAASUVORK5CYII=",
      }),
    }

    return {
      console,
      fetch,
      Color,
      Font,
      Size,
      Point,
      Rect,
      Path,
      DrawContext: class BoundDrawContext extends DrawContext {
        constructor() {
          super()
        }
      },
      ListWidget,
      LinearGradient,
      DateFormatter,
      Request: BoundRequest,
      Device,
      FileManager: BoundFileManager,
      Keychain,
      Location,
      Photos,
      SFSymbol,
      Script,
      importModule,
      // Stubs for the tap handling: the widget links to "scriptable:///run/..." and
      // the script then opens the weather page with Safari.open().
      URLScheme: {
        forRunningScript: () => "scriptable:///run/Full-Weatherline-Widget",
      },
      Safari: {
        open: (url) => console.log(`Safari.open(${url})`),
        openInApp: async (url) => console.log(`Safari.openInApp(${url})`),
      },
      args: { queryParameters: runtime.options.queryParameters || {}, widgetParameter: null },
      config: {
        // The emulator renders the home screen widget, so runsInWidget is true and
        // the script uses widgetFamily (not its widgetPreview setting).
        runsInWidget: true,
        runsInAccessoryWidget: String(runtime.options.widgetFamily).startsWith("accessory"),
        widgetFamily: runtime.options.widgetFamily,
      },
      Date: createSandboxDate(runtime.clock),
      setTimeout,
      clearTimeout,
      setInterval,
      clearInterval,
    }
  }
}

function gradientCss(gradient) {
  if (!gradient || !gradient.colors?.length) {
    return "none"
  }

  const parts = gradient.colors.map((color, index) => {
    const location = gradient.locations?.[index]
    if (location === undefined) {
      return color.toRgba()
    }

    return `${color.toRgba()} ${Math.round(location * 100)}%`
  })

  return `linear-gradient(180deg, ${parts.join(", ")})`
}

function colorCss(color) {
  return color ? color.toRgba() : "transparent"
}

function imageDataUri(image, imageSize, tintColor) {
  if (!image) {
    return ""
  }

  if (image.type === "canvas-image" || image.type === "file-image") {
    return image.dataUri
  }

  if (image.type === "symbol") {
    const width = Math.max(24, Math.round(imageSize?.width || image.font?.size || 30))
    const height = Math.max(24, Math.round(imageSize?.height || image.font?.size || 30))
    const canvas = createSymbolCanvas(image, width, height, tintColor)
    return canvasImageToDataUri(canvas)
  }

  return ""
}

function isContainerNode(node) {
  return node?.type === "stack" || node?.type === "widget"
}

function isFlexibleMainAxisChild(node, parentLayout) {
  if (!isContainerNode(node)) {
    return false
  }

  if (parentLayout === "horizontal") {
    return !(node.size?.width > 0)
  }

  // Vertical parent: like in SwiftUI, a stack grows in height when a flexible spacer
  // somewhere inside it pushes vertically (e.g. "row, column, space" in a layout).
  return !(node.size?.height > 0) && containsVerticalFlexSpacer(node)
}

function containsVerticalFlexSpacer(node) {
  return node.children.some((child) => {
    if (child.type === "spacer") {
      return child.length == null && node.layout !== "horizontal"
    }
    return isContainerNode(child) && !(child.size?.height > 0) && containsVerticalFlexSpacer(child)
  })
}

function getContentAlignment(node) {
  if (node?.contentAlignment) {
    return node.contentAlignment
  }

  return node?.centerContent ? "center" : "stretch"
}

function renderNode(node, parentLayout = "vertical") {
  if (node.type === "text") {
    const font = node.font || Font.systemFont(14)
    const fontValue =
      font.name === "system-ui"
        ? `${font.style} ${font.weight} ${font.size}px ${systemFontStack(currentFontMode)}`
        : font.toCss()
    return `<div class="widget-text" style="font:${fontValue};color:${node.textColor.toRgba()};text-align:${node.textAlignment};">${escapeHtml(node.text)}</div>`
  }

  if (node.type === "image") {
    const resolvedWidth = node.imageSize?.width || node.image?.displayWidth
    const resolvedHeight = node.imageSize?.height || node.image?.displayHeight
    const width = resolvedWidth ? `width:${resolvedWidth}px;` : "width:auto;"
    const height = resolvedHeight ? `height:${resolvedHeight}px;` : "height:auto;"
    const src = imageDataUri(node.image, node.imageSize, node.tintColor)
    return `<img class="widget-image" alt="" src="${src}" style="${width}${height}max-width:100%;display:block;" />`
  }

  if (node.type === "spacer") {
    if (node.length == null) {
      return `<div class="widget-spacer" style="flex:1 1 auto;"></div>`
    }

    const sizeStyle =
      parentLayout === "horizontal"
        ? `width:${node.length}px;min-width:${node.length}px;`
        : `height:${node.length}px;min-height:${node.length}px;`

    return `<div class="widget-spacer" style="flex:0 0 auto;${sizeStyle}"></div>`
  }

  const isWidget = node.type === "widget"
  const direction = node.layout === "horizontal" ? "row" : "column"
  const flexStyle = isWidget
    ? ""
    : isFlexibleMainAxisChild(node, parentLayout)
      ? "flex:1 1 auto;min-width:0;"
      : "flex:0 0 auto;"
  const sizeStyle = [
    node.size?.width > 0 ? `width:${node.size.width}px;` : "",
    node.size?.height > 0 ? `height:${node.size.height}px;` : "",
  ].join("")
  const padding = node.padding || { top: 0, right: 0, bottom: 0, left: 0 }
  const contentAlignment = getContentAlignment(node)
  const alignItems =
    contentAlignment === "center"
      ? "center"
      : contentAlignment === "right"
        ? "flex-end"
        : contentAlignment === "left"
          ? "flex-start"
          : "stretch"
  const blockStyle = [
    `display:flex`,
    `flex-direction:${direction}`,
    `gap:${node.spacing || 0}px`,
    `padding:${clampPadding(padding.top)}px ${clampPadding(padding.right)}px ${clampPadding(padding.bottom)}px ${clampPadding(padding.left)}px`,
    `align-items:${alignItems}`,
    flexStyle,
    sizeStyle,
    node.backgroundColor ? `background:${colorCss(node.backgroundColor)}` : "",
  ]
    .filter(Boolean)
    .join(";")
  const childrenHtml = node.children.map((child) => renderNode(child, node.layout)).join("")
  const tag = isWidget ? "section" : node.url ? "a" : "div"
  const href = node.url ? ` href="${escapeHtml(node.url)}" target="_blank" rel="noreferrer"` : ""

  return `<${tag} class="widget-block ${isWidget ? "widget-root" : "widget-stack"}"${href} style="${blockStyle}">${childrenHtml}</${tag}>`
}

// Lock screen widgets have no own background. iOS draws them monochrome on the
// wallpaper, optionally on a grey shape (addAccessoryWidgetBackground). The preview
// imitates that with a grey filter and a dashed outline that shows the widget size.
function lockScreenFrameStyle(family, widget) {
  if (!String(family).startsWith("accessory")) {
    return null
  }
  const shape = widget.addAccessoryWidgetBackground ? "rgba(255,255,255,0.18)" : "transparent"
  return {
    background: `background:${shape};`,
    radius:
      family === "accessoryCircular" ? "50%" : family === "accessoryRectangular" ? "12px" : "6px",
    extra:
      "filter: grayscale(1) brightness(1.15); box-shadow: none; border: 1px dashed rgba(255,255,255,0.25);",
    // iOS puts the image and the text of an inline widget into one line.
    css:
      family === "accessoryInline"
        ? ".widget-root { flex-direction: row !important; align-items: center !important; gap: 4px !important; }"
        : "",
  }
}

async function renderWidgetToHtml(widget, options) {
  const familySize = widgetSizeForFamily(options.family, options.widgetSizes)
  currentFontMode = options.font === "inter" ? "inter" : "auto"
  const frameStyle = lockScreenFrameStyle(options.family, widget)
  const background = frameStyle
    ? frameStyle.background
    : widget.backgroundImage
      ? `background-image:url('${imageDataUri(widget.backgroundImage)}');background-size:cover;background-position:center;`
      : widget.backgroundGradient
        ? `background:${gradientCss(widget.backgroundGradient)};`
        : widget.backgroundColor
          ? `background:${colorCss(widget.backgroundColor)};`
          : "background:#0b1320;"

  const widgetHtml = renderNode(widget)

  return `<!doctype html>
<html lang="de">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(options.title)}</title>
  <style>
    ${getInterFontFaceCss()}

    :root {
      color-scheme: dark;
      --page-bg: #10151d;
      --card-shadow: 0 32px 80px rgba(0, 0, 0, 0.35);
      --frame: rgba(255, 255, 255, 0.08);
      --text: #f4f7fb;
    }

    * {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      background:
        radial-gradient(circle at top, rgba(74, 113, 164, 0.28), transparent 38%),
        linear-gradient(180deg, #0a0f17 0%, #111b29 100%);
      color: var(--text);
      font-family: system-ui, sans-serif;
      padding: 32px 16px;
    }

    .preview-shell {
      display: grid;
      gap: 18px;
      justify-items: center;
    }

    .preview-title {
      font-size: 13px;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: rgba(255, 255, 255, 0.62);
    }

    /* Fixed height like on iOS: content that is too tall gets cut off and is visible
       as a problem in the preview instead of silently growing the frame. */
    .widget-frame {
      width: ${familySize.width}px;
      height: ${familySize.height}px;
      border-radius: ${frameStyle ? frameStyle.radius : "30px"}; /* 30px measured on an iPhone home screen */
      padding: 0;
      border: 1px solid var(--frame);
      box-shadow: var(--card-shadow);
      overflow: hidden;
      ${background}
      ${frameStyle ? frameStyle.extra : ""}
    }

    .widget-root {
      width: 100%;
      min-height: ${familySize.height}px;
      text-decoration: none;
    }

    ${frameStyle ? frameStyle.css : ""}

    .widget-stack {
      max-width: 100%;
      min-width: 0;
    }

    /* Like iOS: a single line that is cut with "…" when it does not fit. */
    .widget-text {
      display: block;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      line-height: 1.1;
      min-width: 0;
      max-width: 100%;
    }

    .widget-image {
      object-fit: contain;
    }

    a.widget-stack,
    a.widget-root {
      color: inherit;
      text-decoration: none;
    }
  </style>
</head>
<body>
  <div class="preview-shell">
    <div class="preview-title">Scriptable Preview (${escapeHtml(options.family)})</div>
    <div class="widget-frame">${widgetHtml}</div>
  </div>
</body>
</html>`
}

async function createRuntime(options) {
  return new Runtime(options)
}

module.exports = {
  createRuntime,
  renderWidgetToHtml,
}
