// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: pink; icon-glyph: sun;
//

// by italoboy and tnx to Max Zeryck for the original code

// Special tnx to thewaytozion for creating this idea.
// Special tnx to P Jai Rjlin for assisting.

/// <reference path="./node_modules/@types/scriptable-ios/index.d.ts" />

/*
 * SETUP
 * Edit this section to change API key, units, colors, and behavior.
 * ================================================================
 */

// Weather data source.
// "openmeteo"   Free, no API key needed. Uses the DWD ICON model in Germany and has a
//               rain forecast in 15-minute steps. Weather warnings come from the DWD
//               via Bright Sky (Germany only). Free for non-commercial use.
// "openweather" OpenWeather One Call 3.0. Needs the API key below and a "One Call by Call"
//               subscription (1,000 calls per day are free). Warnings worldwide.
const weatherProvider = "openmeteo"

// OpenWeather API key (only for weatherProvider "openweather").
// Get one at https://openweathermap.org/appid
// Enter it here once and run the script inside the Scriptable app: the key is then
// stored in the iOS Keychain and you can clear this line again ("").
// That way your key never ends up in Git when you push this file.
const apiKey = ""

// Language code for weather descriptions and date labels.
// Leave blank ("") to use the device's language automatically.
// Examples: "en", "de"
let locale = ""

// What opens when you tap the widget. The forecast pages open for your current location.
// "meteoblue"  meteoblue 7-day forecast (default; good for Germany, several weather models)
// "windy"      windy.com map with rain radar and wind
// "weathercom" weather.com
// "apple"      Apple's Weather app (via the weather:// link, which Apple does not document)
// "none"       tapping just opens Scriptable
// Any other text starting with https:// (or another scheme://) is opened as it is.
const tapTarget = "meteoblue"

// false = location is refreshed on every widget update (default). If GPS fails,
//         the last known location is used.
// true  = GPS is only read once, then that location is kept until the file
//         "weatherline-location" in Scriptable's documents is deleted.
const lockLocation = false

// Preview size when running the script directly in the Scriptable app.
// Has no effect on the actual widget, which always uses the size it was placed in.
// Values: "small" | "medium" | "large" | "extraLarge" (iPad)
//         "accessoryCircular" | "accessoryRectangular" | "accessoryInline" (lock screen)
const widgetPreview = "large"

// true  = use a photo from your library as the widget background.
// false = use the built-in time-of-day gradient.
const imageBackground = false

// Set to true once to trigger a new photo selection, then set back to false.
// The photo picker only works when the script runs inside the Scriptable app.
const forceImageUpdate = false

// Ask iOS to refresh the widget after this many minutes.
// iOS treats it as a wish, not a guarantee, but without it updates can be rarer.
const refreshIntervalMinutes = 15

// Give up on a weather request after this many seconds and use the cached data instead.
// iOS only grants a widget a short time to run. Scriptable's own limit is 60 seconds,
// so a hanging server could get the widget stopped before the cache fallback kicks in.
const requestTimeoutSeconds = 10

// Padding (in points) added around each widget item.
const padding = 0

// Number of hours shown in the hourly chart.
const hoursToShow = 8

// Number of days shown in the daily chart.
const daysToShow = 4

// Round temperature values to whole numbers in the chart line.
const roundedGraph = true

// Round displayed temperature numbers throughout the widget.
const roundedTemp = true

// true = 12-hour clock (AM/PM) in sunrise/sunset labels and data rows.
const _12Hours = false

// true = 12-hour clock for hour labels inside the hourly diagram.
const diagram12Hours = false

// Show active weather alerts at the bottom of the widget.
const showAlerts = true

// Enable drop shadows on text and chart lines for a more dimensional look.
const showShadows = false

const weatherSettings = {
  // "metric"   -> C, m/s, hPa
  // "imperial" -> F, mph, inHg
  units: "metric",
}

// Save the last raw weather response to Scriptable documents for debugging.
// Only switch this on while hunting a problem: it writes a file on every refresh.
const saveWeatherApiResponse = false

// Base palette for the entire widget.
const palette = {
  textPrimary: "#F8FAFC",
  textSecondary: "#DCE3EA",
  textMuted: "#C7D0D9",
  line: "#E2E8F0",
  night: "#B7C2CC",
  accent: "#FFC857",
  rain: "#7DD3FC",
  warning: "#FFE08A",
}

// Fonts: use a system weight such as "light", "regular", or "bold".
// Colors: 6-digit hex without the leading #. Leave blank to inherit defaultText.
const textFormat = {
  defaultText: { size: 14, color: palette.textPrimary.slice(1), font: "regular" },

  location: { size: 15, color: "", font: "semibold", opacity: 1 },
  desconly: { size: 12, color: "", font: "regular", opacity: 1 },
  HiLotemp: { size: 13, color: "", font: "medium", opacity: 1 },
  databtm: { size: 11, color: palette.textPrimary.slice(1), font: "bold", opacity: 1 },
  databtmtxt: { size: 11, color: palette.textSecondary.slice(1), font: "regular", opacity: 1 },
  // 9 pt regular in textSecondary: 8 pt light in textMuted was hard to read on a light sky.
  updatetxt: { size: 9, color: palette.textSecondary.slice(1), font: "regular", opacity: 1 },
  updatewarning: { size: 9, color: palette.warning.slice(1), font: "bold", opacity: 1 },
  alertstxt: { size: 10, color: palette.accent.slice(1), font: "bold", opacity: 1 },
  // Small widget.
  smallLocation: { size: 13, color: "", font: "semibold", opacity: 1 },
  smallTemp: { size: 38, color: "", font: "light", opacity: 1 },
  smallInfo: { size: 12, color: palette.textSecondary.slice(1), font: "regular", opacity: 1 },
  // Lock screen widgets. iOS tints them itself, so only size and weight matter here.
  lockTitle: { size: 13, color: "FFFFFF", font: "semibold", opacity: 1 },
  lockText: { size: 12, color: "FFFFFF", font: "regular", opacity: 1 },
  lockTemp: { size: 16, color: "FFFFFF", font: "semibold", opacity: 1 },
  nowcastRain: { size: 12, color: palette.rain.slice(1), font: "semibold", opacity: 1 },
  nowcastDry: { size: 12, color: palette.textSecondary.slice(1), font: "regular", opacity: 1 },
}

// Rain intensity (mm per hour) from which the short-term forecast counts as "raining".
const nowcastRainThreshold = 0.1

// Accent colors built from the palette hex values.
const accentColor = new Color(palette.accent, 1)
const nightColor = new Color(palette.night, 1)
const linecolor = new Color(palette.line, 1)
const rainColor = new Color(palette.rain, 1)
const rainBarColor = new Color(palette.rain, 0.9)

// Shadow overlays — opacity is 0 when showShadows is false.
const shadowOpacity = showShadows ? 1 : 0
const shadow1 = new Color("#111111", 0.4 * shadowOpacity)
const shadow2 = new Color("#111111", 0.2 * shadowOpacity)
const shadow3 = new Color("#111111", 0.1 * shadowOpacity)

const diagramSettings = {
  canvas: {
    width: 665,
    height: 246,
  },
  // Y positions inside the chart canvas. Compared with the original layout everything
  // moved up by 14 units (less empty space above the charts), which pays for the
  // larger header and table fonts.
  shared: {
    fromLeft: 50,
    topRuleY: 6,
    bottomRuleY: 241,
    graphLineY: 162,
    graphShadowLowY: 163,
    graphHighlightY: 161,
    verticalBottomY: 201,
    verticalHeightOffset: 40,
    iconY: 141,
    labelY: 206,
    heightDiff: 80,
  },
  hourly: {
    verticalXOffset: 2,
    iconXOffset: 33,
    labelXOffset: 25,
    labelWidth: 50,
    labelHeight: 21,
    // Precipitation bars at the bottom of the hourly chart.
    rainBar: {
      maxHeight: 60,
      // Slim bars: wide pale boxes looked like rendering errors.
      maxWidth: 12,
      // Amount (mm per hour) that fills the full bar height. More is capped.
      fullScaleMm: 8,
    },
    currentTemp: {
      fontSize: 40,
      xOffset: 12,
      y: 98,
      width: 100,
      height: 42,
    },
    forecastTemp: {
      fontSize: 20,
      xOffset: 32,
      y: 116,
      width: 50,
      height: 21,
    },
  },
  daily: {
    verticalXOffset: 2,
    iconXOffset: 33,
    textXOffset: 32,
    labelXOffset: 25,
    labelWidth: 55,
    labelHeight: 21,
    tempFontSize: 20,
    tempWidth: 50,
    tempHeight: 21,
    maxTempY: 116,
    minTempY: 181,
  },
}

// Created fresh for every chart in createDiagramStack().
let drawContext = null

/*
 * LAYOUT
 * Decide what items to show on the widget.
 * ========================================
 */

// Every block starts with "row," followed by one or more "column," entries.
// "row(17)" / "column(80)" give the row a fixed height or the column a fixed width.
// "left", "center" or "right" set the alignment for all following items in the column.
// "space" adds a flexible spacer, "space(10)" a fixed one.
// "gap" adds flexible horizontal space between two columns of a row.
// Make sure to always put a comma after each item.

// Layout for the large widget.
// prettier-ignore
const itemsLarge = [
  row(19),
    column,      left,   currentLoc,
    column,      center,     space,
    column,      right,  maxmintemp,

  row(15),
    column,        left,   desconly,
    column,        center,     space,
    column,        right,  nowcast,

  row(122),
    column,   center,   drawdiagram,

  row(122),
    column,   center,   drawdiagramdaily,

  row,
    column(80),  left,  feelsliketxt,
    column(80),  right, feelslike,
    column(10),
    column(80),  left,  sunriseonlytxt,
    column(80),  right, sunriseonly,

  row,
    column(80),  left,  raintxt,
    column(80),  right, rain,
    column(10),
    column(80),  left,  sunsetonlytxt,
    column(80),  right, sunsetonly,

  row,
    column(80),  left,  dewpointtxt,
    column(80),  right, dewpoint,
    column(10),
    column(80),  left,  windtxt,
    column(80),  right, wind,

  row,
    column(80),  left,  humiditytxt,
    column(80),  right, humidity,
    column(10),
    column(80),  left,  UVIndextxt,
    column(80),  right, UVIndex,

  row,
    column(80), left,  pressuretxt,
    column(80), right, pressure,
    column(10),
    column(80), left,  cloudstxt,
    column(80), right, clouds,

  // The warning gets the wider column; "Update: 14:36" needs much less room.
  // The outer 8 pt columns keep both texts out of the rounded bottom corners.
  row,
    column(8),
    column(170), left,  alerts,
    column(6),
    column(108), right, updatedtime,
    column(8),

  row,
    column,
    space,
]

// Layout for the medium widget: header plus the hourly chart.
// (This used to be derived from the large layout with items.splice(23, 80).
// Index 23 was the hourly chart itself, so the medium widget ended up empty.)
// prettier-ignore
const itemsMedium = [
  row(19),
    column,      left,   currentLoc,
    column,      center,     space,
    column,      right,  maxmintemp,

  row(15),
    column,        left,   desconly,
    column,        center,     space,
    column,        right,  nowcast,

  // Shorter chart: the medium widget is only about 164 pt high. The canvas is cut
  // below the hour labels (see getDiagramCanvasHeight), so the chart keeps its width.
  row(114),
    column,   center,   drawdiagram,
]

// Layout for the extra large widget (iPad only): both charts side by side, and the
// values in three groups per row. The iPad widget is wide but only about 300 pt high.
// prettier-ignore
const itemsExtraLarge = [
  row(19),
    column,      left,   currentLoc,
    column,      center,     space,
    column,      right,  maxmintemp,

  row(15),
    column,        left,   desconly,
    column,        center,     space,
    column,        right,  nowcast,

  // The chart image is 665 x 246 px. In half of the iPad width (about 358 pt) it is
  // about 132 pt high, so the row needs that much room or the table runs into it.
  row(132),
    column,   center,   drawdiagram,
    column(12),
    column,   center,   drawdiagramdaily,

  // Flexible space: the charts stay at the top, the table moves to the bottom.
  row,
    column,
    space,

  row,
    column(80),  left,  feelsliketxt,
    column(80),  right, feelslike,
    gap,
    column(80),  left,  raintxt,
    column(80),  right, rain,
    gap,
    column(80),  left,  dewpointtxt,
    column(95),  right, dewpoint,

  row,
    column(80),  left,  humiditytxt,
    column(80),  right, humidity,
    gap,
    column(80),  left,  pressuretxt,
    column(80),  right, pressure,
    gap,
    column(80),  left,  windtxt,
    column(95),  right, wind,

  row,
    column(80),  left,  UVIndextxt,
    column(80),  right, UVIndex,
    gap,
    column(80),  left,  cloudstxt,
    column(80),  right, clouds,
    gap,
    column(80),  left,  sunriseonlytxt,
    column(95),  right, sunriseonly,

  row,
    column(80),  left,  sunsetonlytxt,
    column(80),  right, sunsetonly,
    gap,
    column(170), left,  alerts,
    gap,
    column(175), right, updatedtime,
]

// Small and lock screen widgets are built directly in code (see buildSmallWidget and
// buildLockScreenWidget), because they show only a few values.
const layouts = {
  large: itemsLarge,
  medium: itemsMedium,
  extraLarge: itemsExtraLarge,
}

const lockScreenFamilies = ["accessoryCircular", "accessoryRectangular", "accessoryInline"]

const i18n = {
  de: {
    labels: {
      max: "Max:",
      min: "Min:",
      update: "Update:",
      // Short forms: the long words do not fit into the 80 pt label column on the iPhone.
      sunset: "Untergang",
      sunrise: "Aufgang",
      feelsLike: "gefühlt",
      rain: "Regen",
      dewPoint: "Taupunkt",
      humidity: "Luftfeuchte",
      pressure: "Druck",
      wind: "Wind",
      uvIndex: "UV-Index",
      clouds: "Wolken",
      windGusts: "Wind (Böen)",
    },
    nowcast: {
      rainFrom: "Regen ab",
      rainUntil: "Regen bis",
      rainOngoing: "Regen hält an",
      snowFrom: "Schnee ab",
      snowUntil: "Schnee bis",
      snowOngoing: "Schnee hält an",
      dryUntil: "Trocken bis",
    },
    diagram: {
      now: "Jetzt",
      today: "Heute",
      weekdays: ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"],
    },
    errors: {
      title: "Wetter-Widget",
      unsupportedWidgetSize: "Widget-Größe wird nicht unterstützt",
      noOfflineCache: "Kein Cache gespeichert und offline",
      noLocation: "Standort konnte nicht ermittelt werden",
      missingApiKey:
        "Kein OpenWeather-API-Key: bitte oben im Script eintragen und einmal in Scriptable ausführen",
      missingSolarData: "Wetterdaten enthalten keine Sonnenauf- und Untergangsdaten",
      invalidWeatherData: "Der Wetterdienst hat unvollständige Daten geliefert",
      weatherApiError: "Fehler beim Wetterdienst",
    },
    conditions: {
      clearSky: "Klarer Himmel",
      fewClouds: "Leicht bewölkt",
      scatteredClouds: "Aufgelockerte Bewölkung",
      brokenClouds: "Stark bewölkt",
      overcastClouds: "bedeckt",
      thunderstorm: "Gewitter",
      drizzle: "Nieselregen",
      rain: "Regen",
      freezingRain: "gefrierender Regen",
      snow: "Schnee",
      sleet: "Schneeregen",
      atmosphere: "Dunst",
      mist: "Nebel",
      smoke: "Rauch",
      haze: "Dunst",
      fog: "Nebel",
      dust: "Staubig",
      ash: "Vulkanasche",
      squalls: "Böen",
      tornado: "Tornado",
      cloudy: "Wolkig",
    },
    windDirections: [
      "N",
      "NNO",
      "NO",
      "ONO",
      "O",
      "OSO",
      "SO",
      "SSO",
      "S",
      "SSW",
      "SW",
      "WSW",
      "W",
      "WNW",
      "NW",
      "NNW",
    ],
  },
  en: {
    labels: {
      max: "Max:",
      min: "Min:",
      update: "Update:",
      sunset: "Sunset",
      sunrise: "Sunrise",
      feelsLike: "Feels Like",
      rain: "Rain",
      dewPoint: "Dew Point",
      humidity: "Humidity",
      pressure: "Pressure",
      wind: "Wind",
      uvIndex: "UV-Index",
      clouds: "Clouds",
      windGusts: "Wind (gusts)",
    },
    nowcast: {
      rainFrom: "Rain from",
      rainUntil: "Rain until",
      rainOngoing: "Rain continues",
      snowFrom: "Snow from",
      snowUntil: "Snow until",
      snowOngoing: "Snow continues",
      dryUntil: "Dry until",
    },
    diagram: {
      now: "Now",
      today: "Today",
      weekdays: ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"],
    },
    errors: {
      title: "Weather widget",
      unsupportedWidgetSize: "Widget size not supported",
      noOfflineCache: "No cache saved but you are offline",
      noLocation: "Could not determine your location",
      missingApiKey:
        "No OpenWeather API key: enter it at the top of the script and run it once in Scriptable",
      missingSolarData: "Weather data does not contain sunrise/sunset information",
      invalidWeatherData: "The weather service returned incomplete data",
      weatherApiError: "Weather service error",
    },
    conditions: {
      clearSky: "Clear sky",
      fewClouds: "Few clouds",
      scatteredClouds: "Scattered clouds",
      brokenClouds: "Broken clouds",
      overcastClouds: "Overcast clouds",
      thunderstorm: "Thunderstorm",
      drizzle: "Drizzle",
      rain: "Rain",
      freezingRain: "Freezing rain",
      snow: "Snow",
      sleet: "Sleet",
      atmosphere: "Haze",
      mist: "Mist",
      smoke: "Smoke",
      haze: "Haze",
      fog: "Fog",
      dust: "Dust",
      ash: "Volcanic ash",
      squalls: "Squalls",
      tornado: "Tornado",
      cloudy: "Cloudy",
    },
    windDirections: [
      "N",
      "NNE",
      "NE",
      "ENE",
      "E",
      "ESE",
      "SE",
      "SSE",
      "S",
      "SSW",
      "SW",
      "WSW",
      "W",
      "WNW",
      "NW",
      "NNW",
    ],
  },
}

/*
 * WIDGET CODE
 * Be more careful editing this section.
 * =====================================
 */

// Make sure we have a locale value.
if (locale == "" || locale == null) {
  locale = Device.locale()
}

const languageCode = getLanguageCode(locale)
const strings = i18n[languageCode] || i18n.en

// Which widget size are we rendering?
// On the home screen iOS tells us via config.widgetFamily. Inside the Scriptable app
// (config.runsInWidget is false) we use the widgetPreview setting instead.
// Before, widgetPreview was also checked on the home screen, so "medium" as preview
// turned a large home screen widget into the medium layout.
const widgetFamily = config.runsInWidget ? config.widgetFamily : widgetPreview

// File names in Scriptable's local documents folder.
// They used to start with "weather-cal-", which is the same prefix Max Zeryck's
// "Weather Cal" widget uses. With both installed, they overwrote each other's files.
const filePrefix = "weatherline-"

// Mutable runtime flag: tracks whether the current rendering context is night-time.
// Updated by isNight() and temporarily overridden by drawConditionSymbol().
let night = true

// Lazy-loaded data caches — populated on first access by their respective setup functions.
let locationData, solarData, weatherData

// Create global constants.
const currentDate = new Date()
const files = FileManager.local()

// Layout state used by row(), column() and the alignment helpers.
let widget = null
let currentRow = {}
let currentColumn = {}
let currentAlignment = alignLeft

/*
 * MAIN
 * Build the widget. If anything fails (no network and no cache, no location, ...)
 * we show a small error widget instead of Scriptable's red error screen.
 * ============================================================================
 */

// A tap on the widget starts this script with "?open=<weather page>" (see getWidgetLink).
// Then we only open the page in Safari and build no widget.
const pageToOpen = args.queryParameters ? args.queryParameters.open : null

if (pageToOpen) {
  Safari.open(pageToOpen)
} else {
  let finalWidget
  try {
    finalWidget = await buildWidget()
  } catch (error) {
    console.error(error)
    finalWidget = buildErrorWidget(error)
  }

  Script.setWidget(finalWidget)

  // Only show the preview when running inside the app, not on the home screen.
  if (!config.runsInWidget) {
    // "accessoryCircular" -> presentAccessoryCircular(), "large" -> presentLarge(), ...
    const presentMethod = "present" + widgetFamily.charAt(0).toUpperCase() + widgetFamily.slice(1)
    if (typeof finalWidget[presentMethod] === "function") {
      await finalWidget[presentMethod]()
    } else {
      await finalWidget.presentLarge()
    }
  }
}
Script.complete()

async function buildWidget() {
  widget = new ListWidget()
  widget.refreshAfterDate = getNextRefreshDate()

  // One tap target for the whole widget. Small and lock screen widgets only support
  // this one anyway; before, only the header texts of the large widget had a link.
  await ensureLocationData()
  const tapUrl = getTapUrl()
  if (tapUrl) {
    widget.url = getWidgetLink(tapUrl)
  }

  if (widgetFamily === "small") {
    await buildSmallWidget(widget)
    await applyBackground(widget)
    return widget
  }

  if (lockScreenFamilies.includes(widgetFamily)) {
    // No background: iOS draws lock screen widgets in its own style.
    await buildLockScreenWidget(widget, widgetFamily)
    return widget
  }

  const items = layouts[widgetFamily]
  if (!items) {
    throw t("errors.unsupportedWidgetSize")
  }

  // Top/bottom padding keeps the first and last line away from the rounded corners
  // (the bottom used to be -3, which pushed "Update: ..." into the corner).
  // The iPad widget has room to spare, so it keeps more distance from the corners.
  if (widgetFamily === "extraLarge") {
    widget.setPadding(8, 14, 10, 14)
  } else {
    widget.setPadding(5, 10, 6, 10)
  }
  widget.spacing = -1.2

  // Each layout entry is a function. Calling it adds the next row, column or item.
  for (const item of items) {
    await item(currentColumn)
  }

  await applyBackground(widget)
  return widget
}

// Small widget: place, current temperature with icon, condition, high/low, nowcast.
async function buildSmallWidget(target) {
  await ensureWeatherAndSolarData()
  target.setPadding(12, 14, 12, 12)

  const current = weatherData.current
  const today = weatherData.daily[0]

  // First line: place on the left, weather icon on the right.
  const top = target.addStack()
  top.layoutHorizontally()
  top.centerAlignContent()
  const place = provideText(locationData.locality, top, textFormat.smallLocation)
  place.lineLimit = 1
  top.addSpacer()
  addConditionIcon(top, current.weather[0].id, isNight(currentDate), 22)

  target.addSpacer(2)
  provideText(Math.round(current.temp) + "°", target, textFormat.smallTemp)
  target.addSpacer()

  const description = provideText(
    getLocalizedConditionDescription(current.weather[0].id, current.weather[0].description),
    target,
    textFormat.smallInfo
  )
  description.lineLimit = 1

  provideText(formatHighLow(today), target, textFormat.smallInfo)

  const nowcastInfo = buildNowcast()
  if (nowcastInfo.text) {
    const line = provideText(
      nowcastInfo.text,
      target,
      nowcastInfo.raining ? textFormat.nowcastRain : textFormat.nowcastDry
    )
    line.lineLimit = 1
    line.minimumScaleFactor = 0.8
  }
}

// Lock screen widgets (iOS 16+). iOS renders them monochrome in the lock screen style.
//   accessoryCircular     icon and temperature
//   accessoryRectangular  place and temperature, condition with high/low, nowcast
//   accessoryInline       one line above the clock: icon and "9° · Trocken bis 17:00"
async function buildLockScreenWidget(target, family) {
  await ensureWeatherAndSolarData()
  const current = weatherData.current
  const conditionId = current.weather[0].id
  const temperature = Math.round(current.temp) + "°"
  const nowcastInfo = buildNowcast()

  if (family === "accessoryInline") {
    // Inline widgets show at most one image and one text.
    addConditionIcon(target, conditionId, isNight(currentDate), 14)
    const parts = [temperature]
    parts.push(
      nowcastInfo.text ||
        getLocalizedConditionDescription(conditionId, current.weather[0].description)
    )
    provideText(parts.join(" · "), target, textFormat.lockText)
    return
  }

  if (family === "accessoryCircular") {
    target.addAccessoryWidgetBackground = true
    target.setPadding(4, 4, 4, 4)
    target.addSpacer()
    const iconRow = target.addStack()
    iconRow.addSpacer()
    addConditionIcon(iconRow, conditionId, isNight(currentDate), 20)
    iconRow.addSpacer()
    const tempRow = target.addStack()
    tempRow.addSpacer()
    provideText(temperature, tempRow, textFormat.lockTemp)
    tempRow.addSpacer()
    target.addSpacer()
    return
  }

  // accessoryRectangular
  target.setPadding(0, 0, 0, 0)
  const top = target.addStack()
  top.layoutHorizontally()
  top.centerAlignContent()
  addConditionIcon(top, conditionId, isNight(currentDate), 15)
  top.addSpacer(4)
  const title = provideText(temperature + " " + locationData.locality, top, textFormat.lockTitle)
  title.lineLimit = 1

  const condition = provideText(
    getLocalizedConditionDescription(conditionId, current.weather[0].description) +
      " · " +
      formatHighLow(weatherData.daily[0]),
    target,
    textFormat.lockText
  )
  condition.lineLimit = 1

  if (nowcastInfo.text) {
    const line = provideText(nowcastInfo.text, target, textFormat.lockText)
    line.lineLimit = 1
  }
  target.addSpacer()
}

// Adds the SF Symbol for a weather condition as a white widget image.
function addConditionIcon(container, conditionId, isNightTime, size) {
  const previousNight = night
  night = isNightTime
  const image = container.addImage(symbolForCondition(conditionId))
  night = previousNight
  image.imageSize = new Size(size, size)
  image.tintColor = Color.white()
  return image
}

// "↑ 9°  ↓ 7°"
function formatHighLow(day) {
  return "↑ " + Math.round(day.temp.max) + "°  ↓ " + Math.round(day.temp.min) + "°"
}

// The link the widget itself gets.
// A web address set directly as widget.url only opened Scriptable on the iPhone, the
// page itself never appeared. So the widget links to this script instead
// ("scriptable:///run/<name>?open=<page>"). Scriptable handles its own links reliably,
// starts the script, and the script opens the page with Safari.open() (see MAIN).
// Other app links (e.g. "weather://") are set directly, Safari.open is only for websites.
function getWidgetLink(pageUrl) {
  if (!/^https?:\/\//i.test(pageUrl)) {
    return pageUrl
  }
  return URLScheme.forRunningScript() + "?open=" + encodeURIComponent(pageUrl)
}

// URL for a tap on the widget, see the tapTarget setting.
function getTapUrl() {
  if (tapTarget === "none" || !tapTarget) {
    return null
  }

  // A complete URL (or app link) is used as it is.
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(tapTarget)) {
    return tapTarget
  }

  const lat = Number(locationData.latitude)
  const lon = Number(locationData.longitude)

  switch (tapTarget) {
    case "windy":
      return "https://www.windy.com/?" + lat.toFixed(3) + "," + lon.toFixed(3) + ",10"
    case "weathercom":
      return "https://weather.com/weather/today/l/" + lat.toFixed(3) + "," + lon.toFixed(3)
    case "apple":
      return "weather://"
    default: {
      // meteoblue writes positions like "49.488N8.466E".
      const position =
        Math.abs(lat).toFixed(3) +
        (lat >= 0 ? "N" : "S") +
        Math.abs(lon).toFixed(3) +
        (lon >= 0 ? "E" : "W")
      return "https://www.meteoblue.com/weather/week/" + position
    }
  }
}

// A minimal widget that explains what went wrong.
function buildErrorWidget(error) {
  const errorWidget = new ListWidget()
  errorWidget.setPadding(14, 14, 14, 14)
  errorWidget.refreshAfterDate = getNextRefreshDate()

  const gradient = new LinearGradient()
  gradient.colors = [new Color("142C52"), new Color("1B416F")]
  gradient.locations = [0, 1]
  errorWidget.backgroundGradient = gradient

  const title = errorWidget.addText("⚠️ " + t("errors.title"))
  title.font = Font.semiboldSystemFont(14)
  title.textColor = new Color(palette.warning)

  errorWidget.addSpacer(6)

  const message = errorWidget.addText(String(error && error.message ? error.message : error))
  message.font = Font.regularSystemFont(12)
  message.textColor = new Color(palette.textPrimary)

  errorWidget.addSpacer()
  return errorWidget
}

function getNextRefreshDate() {
  return new Date(Date.now() + refreshIntervalMinutes * 60 * 1000)
}

/*
 * BACKGROUND DISPLAY
 * ==================
 */

async function applyBackground(target) {
  if (imageBackground) {
    const path = files.joinPath(files.documentsDirectory(), filePrefix + "background-image")
    const exists = files.fileExists(path)

    // The photo picker needs the app UI, so on the home screen we never ask for a new image.
    const canPickImage = forceImageUpdate && !config.runsInWidget

    if (canPickImage) {
      const img = await Photos.fromLibrary()
      target.backgroundImage = img
      files.writeImage(path, img)
    } else if (exists) {
      target.backgroundImage = files.readImage(path)
    } else {
      target.backgroundColor = Color.gray()
    }
    return
  }

  const gradient = new LinearGradient()
  const gradientSettings = await setupGradient()
  gradient.colors = gradientSettings.color()
  gradient.locations = gradientSettings.position()
  target.backgroundGradient = gradient
}

/*
 * LAYOUT FUNCTIONS
 * These functions manage spacing and alignment.
 *
 * row, column and space work in two ways:
 *  - "row(17)" in the layout is called with a number and returns a builder function.
 *  - "row" without brackets is the builder itself and is called with the current column.
 * =============================================
 */

// Makes a new row on the widget.
function row(input = null) {
  function makeRow() {
    currentRow = widget.addStack()
    currentRow.layoutHorizontally()
    currentRow.setPadding(0, 0, 0, 0)
    currentColumn.spacing = 0

    // If a height was given, give the row a fixed height.
    if (input > 0) {
      currentRow.size = new Size(0, input)
    }
  }

  if (!input || typeof input == "number") {
    return makeRow
  }
  makeRow()
}

// Makes a new column on the widget.
function column(input = null) {
  function makeColumn() {
    currentColumn = currentRow.addStack()
    currentColumn.layoutVertically()
    currentColumn.setPadding(0, 0, 0, 0)
    currentColumn.spacing = 0

    // If a width was given, give the column a fixed width.
    if (input > 0) {
      currentColumn.size = new Size(input, 0)
    }
  }

  if (!input || typeof input == "number") {
    return makeColumn
  }
  makeColumn()
}

// Create an aligned stack to add content to.
function align(column) {
  // Add the containing stack to the column.
  let alignmentStack = column.addStack()
  alignmentStack.layoutHorizontally()

  // Get the correct stack from the alignment function.
  let returnStack = currentAlignment(alignmentStack)
  returnStack.layoutVertically()

  if (currentAlignment === alignRight) {
    returnStack.contentAlignment = "right"
  } else if (currentAlignment === alignCenter) {
    returnStack.contentAlignment = "center"
  }

  return returnStack
}

// Create a right-aligned stack.
function alignRight(alignmentStack) {
  alignmentStack.addSpacer()
  let returnStack = alignmentStack.addStack()
  return returnStack
}

// Create a left-aligned stack.
function alignLeft(alignmentStack) {
  let returnStack = alignmentStack.addStack()
  alignmentStack.addSpacer()
  return returnStack
}

// Create a center-aligned stack.
function alignCenter(alignmentStack) {
  alignmentStack.addSpacer()
  let returnStack = alignmentStack.addStack()
  alignmentStack.addSpacer()
  return returnStack
}

// This function adds a space, with an optional amount.
function space(input = null) {
  function spacer(column) {
    // If the input is null or zero, add a flexible spacer.
    if (!input || input == 0) {
      column.addSpacer()
    } else {
      column.addSpacer(input)
    }
  }

  if (!input || typeof input == "number") {
    return spacer
  }
  input.addSpacer()
}

// Flexible horizontal space between two columns of a row. ("space" adds its spacer
// to the current column, which is a vertical stack, so it would stretch vertically.)
function gap() {
  currentRow.addSpacer()
}

// Change the current alignment to right.
function right() {
  currentAlignment = alignRight
}

// Change the current alignment to left.
function left() {
  currentAlignment = alignLeft
}

// Change the current alignment to center.
function center() {
  currentAlignment = alignCenter
}

/*
 * SETUP FUNCTIONS
 * These functions prepare data needed for items.
 * ==============================================
 */

// Set up the gradient for the widget background.
async function setupGradient() {
  await ensureSolarData()

  let gradient = {
    dawn: {
      color() {
        return [new Color("142C52"), new Color("1B416F"), new Color("62668B")]
      },
      position() {
        return [0, 0.5, 1]
      },
    },

    sunrise: {
      color() {
        return [new Color("274875"), new Color("766f8d"), new Color("f0b35e")]
      },
      position() {
        return [0, 0.8, 1.5]
      },
    },

    midday: {
      color() {
        return [new Color("3a8cc1"), new Color("90c0df")]
      },
      position() {
        return [0, 1]
      },
    },

    noon: {
      color() {
        return [new Color("b2d0e1"), new Color("80B5DB"), new Color("3a8cc1")]
      },
      position() {
        return [-0.2, 0.2, 1.5]
      },
    },

    sunset: {
      color() {
        return [new Color("32327A"), new Color("662E55"), new Color("7C2F43")]
      },
      position() {
        return [0.1, 0.9, 1.2]
      },
    },

    twilight: {
      color() {
        return [new Color("021033"), new Color("16296b"), new Color("414791")]
      },
      position() {
        return [0, 0.5, 1]
      },
    },

    night: {
      color() {
        return [new Color("16296b"), new Color("021033"), new Color("021033"), new Color("113245")]
      },
      position() {
        return [-0.5, 0.2, 0.5, 1]
      },
    },
  }

  const sunrise = solarData.sunrise
  const sunset = solarData.sunset

  // Use sunrise or sunset if we're within 15 minutes of it.
  if (closeTo(sunrise) <= 15) {
    return gradient.sunrise
  }
  if (closeTo(sunset) <= 15) {
    return gradient.sunset
  }

  // In the surrounding 45-minute window, use dawn/twilight.
  if (closeTo(sunrise) <= 45 && currentDate.getTime() < sunrise) {
    return gradient.dawn
  }
  if (closeTo(sunset) <= 45 && currentDate.getTime() > sunset) {
    return gradient.twilight
  }

  // Otherwise, if it's night, return night.
  if (isNight(currentDate)) {
    return gradient.night
  }

  // If it's around noon, the sun is high in the sky.
  if (currentDate.getHours() == 12) {
    return gradient.noon
  }

  // Otherwise, return the "typical" theme.
  return gradient.midday
}

// Set up the locationData object.
async function setupLocation() {
  const locationPath = files.joinPath(files.documentsDirectory(), filePrefix + "location")
  const hasCachedLocation = files.fileExists(locationPath)

  // Ask iOS for the location when it is unlocked or when nothing is cached yet.
  if (!lockLocation || !hasCachedLocation) {
    try {
      const location = await Location.current()
      let locality = ""

      // Reverse geocoding can fail on its own (e.g. rate limits); the coordinates are still fine.
      try {
        const geocode = await Location.reverseGeocode(location.latitude, location.longitude, locale)
        locality = (geocode && geocode[0] && geocode[0].locality) || ""
      } catch (e) {
        console.log("Reverse geocoding failed: " + e)
      }

      locationData = {
        latitude: location.latitude,
        longitude: location.longitude,
        locality,
      }
      files.writeString(locationPath, [location.latitude, location.longitude, locality].join("|"))
      return
    } catch (e) {
      console.log("Location.current() failed: " + e)
      // Fall through and try the cached location below.
    }
  }

  // Locked location, or GPS failed: use the cached location if there is one.
  if (!files.fileExists(locationPath)) {
    // Previously this case silently continued and sent lat=undefined to the API.
    throw t("errors.noLocation")
  }

  const [latitude, longitude, locality] = files.readString(locationPath).split("|")
  locationData = {
    latitude: parseFloat(latitude),
    longitude: parseFloat(longitude),
    locality: locality || "",
  }
}

// Set up the solarData object.
async function setupSolarData() {
  await ensureWeatherData()

  if (!weatherData.current || !weatherData.daily || weatherData.daily.length < 2) {
    throw t("errors.missingSolarData")
  }

  // daily[0] is today. With fresh data it holds the same times as current.sunrise/sunset;
  // with an old cache it is still today, because dropPastForecast() removed past days.
  solarData = {
    sunrise: epochToDate(weatherData.daily[0].sunrise).getTime(),
    sunset: epochToDate(weatherData.daily[0].sunset).getTime(),
    tomorrow: epochToDate(weatherData.daily[1].sunrise).getTime(),
  }
}

function hasValidWeatherData(data) {
  data = normalizeWeatherData(data)

  return !!(
    data &&
    data.current &&
    Array.isArray(data.hourly) &&
    data.hourly.length > 0 &&
    Array.isArray(data.daily) &&
    data.daily.length > 1
  )
}

// Accepts both a plain weather object and the debug snapshot format ({ payload: ... }).
function normalizeWeatherData(data) {
  if (
    data &&
    typeof data === "object" &&
    !data.current &&
    data.payload &&
    typeof data.payload === "object"
  ) {
    return data.payload
  }

  return data
}

function getWeatherDataError(data, requestError) {
  // OpenWeather reports errors as { message }, Open-Meteo as { error: true, reason }.
  const apiMessage = data && typeof data === "object" && (data.message || data.reason)
  if (apiMessage) {
    return t("errors.weatherApiError") + ": " + apiMessage
  }

  // Our own errors are thrown as plain, already translated texts (e.g. "missing API key").
  // Show them as they are. Before, they ended up as "no cache and offline" further down.
  if (typeof requestError === "string") {
    return requestError
  }

  if (requestError && requestError.message) {
    return t("errors.weatherApiError") + ": " + requestError.message
  }

  if (requestError) {
    return t("errors.noOfflineCache")
  }

  return t("errors.invalidWeatherData")
}

function saveWeatherResponseSnapshot(data, source) {
  if (!saveWeatherApiResponse || !data) {
    return
  }

  const debugPath = files.joinPath(files.documentsDirectory(), filePrefix + "api-response.json")
  const snapshot = {
    savedAt: new Date().toISOString(),
    source,
    valid: hasValidWeatherData(data),
    payload: data,
  }

  try {
    files.writeString(debugPath, JSON.stringify(snapshot, null, 2))
  } catch (e) {
    console.log("Could not write weather debug file: " + e)
  }
}

// Download a URL as JSON, with our own time limit (see requestTimeoutSeconds).
async function loadJson(url) {
  const request = new Request(url)
  request.timeoutInterval = requestTimeoutSeconds
  return await request.loadJSON()
}

// Returns the OpenWeather API key.
// A key in the setup section is copied to the iOS Keychain; afterwards the
// setup line can stay empty and the key is read from the Keychain.
function getOpenWeatherApiKey() {
  const keychainKey = "weatherline-openweather-api-key"

  if (apiKey) {
    Keychain.set(keychainKey, apiKey)
    return apiKey
  }

  if (Keychain.contains(keychainKey)) {
    return Keychain.get(keychainKey)
  }

  throw t("errors.missingApiKey")
}

// Fetch the OpenWeather One Call response and convert it to the widget's data model.
async function fetchOpenWeather() {
  const key = getOpenWeatherApiKey()

  // "minutely" (rain per minute for the next hour) is now used for the rain nowcast.
  let exclude = ""
  if (!showAlerts) exclude = "alerts"

  const weatherReq =
    "https://api.openweathermap.org/data/3.0/onecall?lat=" +
    locationData.latitude +
    "&lon=" +
    locationData.longitude +
    "&exclude=" +
    exclude +
    "&units=" +
    weatherSettings.units +
    "&lang=" +
    languageCode +
    "&appid=" +
    key

  const raw = normalizeWeatherData(await loadJson(weatherReq))
  saveWeatherResponseSnapshot(raw, "openweather")
  return convertOpenWeather(raw)
}

// The widget's data model is the One Call format plus a few extra fields:
//   hourly[i].precip  precipitation of that hour in mm (rain + snow)
//   nowcast           { stepMinutes, points: [{ dt, mmPerHour }] } short-term rain forecast
// Converting here keeps all drawing code independent from the data source.
function convertOpenWeather(raw) {
  if (!hasValidWeatherData(raw)) {
    return raw
  }

  for (const hour of raw.hourly) {
    const rainMm = (hour.rain && hour.rain["1h"]) || 0
    const snowMm = (hour.snow && hour.snow["1h"]) || 0
    hour.precip = rainMm + snowMm
  }

  if (Array.isArray(raw.minutely) && raw.minutely.length > 0) {
    raw.nowcast = {
      stepMinutes: 1,
      points: raw.minutely.map((minute) => ({
        dt: minute.dt,
        mmPerHour: minute.precipitation || 0,
      })),
    }
  }
  delete raw.minutely

  return raw
}

/*
 * OPEN-METEO
 * Open-Meteo returns columns (one array per variable) instead of one object per hour.
 * convertOpenMeteo() turns that into the same model the OpenWeather code produces,
 * so everything below (charts, rows, nowcast) works with both sources.
 */

async function fetchOpenMeteo() {
  const imperial = weatherSettings.units === "imperial"
  const params = {
    latitude: locationData.latitude,
    longitude: locationData.longitude,
    current: [
      "temperature_2m",
      "apparent_temperature",
      "relative_humidity_2m",
      "dew_point_2m",
      "pressure_msl",
      "cloud_cover",
      "uv_index",
      "wind_speed_10m",
      "wind_direction_10m",
      "wind_gusts_10m",
      "weather_code",
    ].join(","),
    hourly: "temperature_2m,precipitation_probability,precipitation,weather_code",
    daily: "temperature_2m_max,temperature_2m_min,weather_code,sunrise,sunset",
    minutely_15: "precipitation",
    // Counted from the current hour / current 15-minute step, not from midnight.
    forecast_hours: 48,
    forecast_minutely_15: 9,
    forecast_days: 8,
    timezone: "auto",
    timeformat: "unixtime",
    temperature_unit: imperial ? "fahrenheit" : "celsius",
    wind_speed_unit: imperial ? "mph" : "ms",
  }

  const query = Object.keys(params)
    .map((key) => key + "=" + encodeURIComponent(params[key]))
    .join("&")

  // Start the warnings request first and let it run while the forecast downloads.
  // Both requests then wait side by side instead of one after the other.
  // fetchDwdAlerts() catches its own errors, so this promise never fails.
  const alertsPromise = showAlerts ? fetchDwdAlerts() : Promise.resolve([])

  const raw = await loadJson("https://api.open-meteo.com/v1/forecast?" + query)
  saveWeatherResponseSnapshot(raw, "openmeteo")

  const data = convertOpenMeteo(raw)
  if (hasValidWeatherData(data) && showAlerts) {
    data.alerts = await alertsPromise
  }
  return data
}

function convertOpenMeteo(raw) {
  if (!raw || raw.error || !raw.current || !raw.hourly || !raw.daily) {
    return raw
  }

  const toEpoch = (value) =>
    typeof value === "number" ? value : Math.floor(new Date(value).getTime() / 1000)
  const condition = (code) => [{ id: wmoToOpenWeatherId(code), description: "" }]

  const d = raw.daily
  const daily = d.time.map((dt, i) => ({
    dt,
    sunrise: toEpoch(d.sunrise[i]),
    sunset: toEpoch(d.sunset[i]),
    temp: { min: d.temperature_2m_min[i], max: d.temperature_2m_max[i] },
    weather: condition(d.weather_code[i]),
  }))

  // Open-Meteo's precipitation is the sum of the *preceding* hour (or 15 minutes),
  // and the probability refers to that preceding hour as well.
  // For "rain in the hour starting at dt" we therefore take the next value of both.
  // (The last entry has no next value and keeps its own.)
  const h = raw.hourly
  const nextOrOwn = (values, i) => values[i + 1] ?? values[i] ?? 0
  const hourly = h.time.map((dt, i) => ({
    dt,
    temp: h.temperature_2m[i],
    pop: nextOrOwn(h.precipitation_probability, i) / 100,
    precip: nextOrOwn(h.precipitation, i),
    weather: condition(h.weather_code[i]),
  }))

  const c = raw.current
  const current = {
    dt: c.time,
    temp: c.temperature_2m,
    feels_like: c.apparent_temperature,
    humidity: c.relative_humidity_2m,
    dew_point: c.dew_point_2m,
    pressure: c.pressure_msl,
    clouds: c.cloud_cover,
    uvi: c.uv_index,
    wind_speed: c.wind_speed_10m,
    wind_deg: c.wind_direction_10m,
    wind_gust: c.wind_gusts_10m,
    sunrise: daily[0] && daily[0].sunrise,
    sunset: daily[0] && daily[0].sunset,
    weather: condition(c.weather_code),
  }

  // 15-minute sums in mm -> intensity in mm per hour (x 4), like OpenWeather's minute data.
  let nowcastData
  const m = raw.minutely_15
  if (m && Array.isArray(m.time) && m.time.length > 1) {
    nowcastData = {
      stepMinutes: 15,
      points: m.time.slice(0, -1).map((dt, i) => ({
        dt,
        mmPerHour: (m.precipitation[i + 1] ?? 0) * 4,
      })),
    }
  }

  return {
    lat: raw.latitude,
    lon: raw.longitude,
    timezone: raw.timezone,
    current,
    hourly,
    daily,
    nowcast: nowcastData,
  }
}

// Open-Meteo uses WMO weather codes, OpenWeather its own ids. Icons, colors and texts
// in this widget are based on the OpenWeather ids, so we translate.
// https://open-meteo.com/en/docs (section "WMO Weather interpretation codes")
function wmoToOpenWeatherId(code) {
  const map = {
    0: 800, // clear sky
    1: 801, // mainly clear
    2: 802, // partly cloudy
    3: 804, // overcast
    45: 741, // fog
    48: 741, // depositing rime fog
    51: 300, // light drizzle
    53: 301, // drizzle
    55: 302, // dense drizzle
    56: 511, // light freezing drizzle
    57: 511, // dense freezing drizzle
    61: 500, // slight rain
    63: 501, // moderate rain
    65: 502, // heavy rain
    66: 511, // light freezing rain
    67: 511, // heavy freezing rain
    71: 600, // slight snow
    73: 601, // moderate snow
    75: 602, // heavy snow
    77: 600, // snow grains
    80: 520, // slight rain showers
    81: 521, // rain showers
    82: 522, // violent rain showers
    85: 620, // slight snow showers
    86: 621, // heavy snow showers
    95: 211, // thunderstorm
    96: 202, // thunderstorm with slight hail
    99: 202, // thunderstorm with heavy hail
  }
  return map[code] ?? 804
}

// Official DWD weather warnings via Bright Sky (https://brightsky.dev).
// Only covers Germany; elsewhere the list is simply empty.
// A failure here must never break the widget, so errors just mean "no warnings".
async function fetchDwdAlerts() {
  try {
    const url =
      "https://api.brightsky.dev/alerts?lat=" +
      locationData.latitude +
      "&lon=" +
      locationData.longitude
    const response = await loadJson(url)
    const nowMs = Date.now()

    // The widget only names the first warning, so put the most severe one first.
    // Unknown severities count as the lowest level.
    const severityRank = { minor: 1, moderate: 2, severe: 3, extreme: 4 }
    const rank = (alert) => severityRank[alert.severity] || 0

    return (response.alerts || [])
      .filter((alert) => alert.status !== "test")
      .filter((alert) => !alert.expires || new Date(alert.expires).getTime() > nowMs)
      .sort((a, b) => rank(b) - rank(a))
      .map((alert) => {
        const event =
          languageCode === "de"
            ? alert.event_de || alert.headline_de
            : alert.event_en || alert.headline_en
        return { event: toTitleCase(event || ""), severity: alert.severity }
      })
  } catch (e) {
    console.log("Could not load DWD warnings: " + e)
    return []
  }
}

// DWD writes the important words in capitals and the small ones in lower case
// ("SCHWERES GEWITTER mit ORKANBÖEN"). We only soften the capital words, so the
// result reads "Schweres Gewitter mit Orkanböen" (before: "... Mit Orkanböen").
function toTitleCase(text) {
  return text
    .split(" ")
    .map((word) =>
      word.length > 1 && word === word.toUpperCase()
        ? word.charAt(0) + word.slice(1).toLowerCase()
        : word
    )
    .join(" ")
}

// Read the last successful response from the cache file, or null.
function readCachedWeather(cachePath) {
  if (!files.fileExists(cachePath)) {
    return null
  }

  try {
    const cached = normalizeWeatherData(JSON.parse(files.readString(cachePath)))
    if (!hasValidWeatherData(cached)) {
      return null
    }

    // A cache written with other units would show wrong numbers, so ignore it.
    if (cached.units && cached.units !== weatherSettings.units) {
      return null
    }

    // Older cache files have no fetchedAt; the file date is the next best thing.
    if (!cached.fetchedAt) {
      cached.fetchedAt = files.modificationDate(cachePath).getTime()
    }
    return cached
  } catch (e) {
    console.log("Could not read weather cache: " + e)
    return null
  }
}

// Set up the weatherData object.
//
// Flow:
// 1. Always try the API (iOS refreshes widgets only every ~15 minutes anyway,
//    so the old 60-second cache practically never hit).
// 2. On success: remember when the data was fetched and save it as cache.
// 3. On failure: use the cache, keep its original fetchedAt and mark it as stale.
//    Before, the fallback stamped old data with the current time, so stale data
//    looked fresh.
async function setupWeather() {
  await ensureLocationData()

  const cachePath = files.joinPath(files.documentsDirectory(), filePrefix + "cache.json")
  let freshData = null
  let requestError = null

  try {
    freshData =
      weatherProvider === "openweather" ? await fetchOpenWeather() : await fetchOpenMeteo()
  } catch (e) {
    requestError = e
  }

  if (hasValidWeatherData(freshData)) {
    freshData.fetchedAt = Date.now()
    freshData.units = weatherSettings.units
    files.writeString(cachePath, JSON.stringify(freshData))

    weatherData = freshData
    weatherData.fromCache = false
    return
  }

  const cached = readCachedWeather(cachePath)
  if (cached) {
    dropPastForecast(cached)
    weatherData = cached
    weatherData.fromCache = true
    return
  }

  throw getWeatherDataError(freshData, requestError)
}

// Cached data gets older with every failed refresh. Hours and days that are already
// over would still be drawn, with the oldest hour labelled "Now". So we drop them,
// as long as enough entries remain for the charts (at least two each).
function dropPastForecast(data) {
  const nowSeconds = currentDate.getTime() / 1000

  const upcomingHours = data.hourly.filter((hour) => hour.dt + 3600 > nowSeconds)
  if (upcomingHours.length >= 2) {
    data.hourly = upcomingHours
  }

  const startOfToday =
    new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate()).getTime() /
    1000
  const upcomingDays = data.daily.filter((day) => day.dt >= startOfToday)
  if (upcomingDays.length >= 2) {
    data.daily = upcomingDays
  }

  // After more than an hour the "current" values no longer describe the present.
  // The hourly chart then starts with the forecast of this hour instead of "Now".
  data.currentOutdated = currentDate.getTime() - data.fetchedAt > 60 * 60 * 1000
}

async function ensureLocationData() {
  if (!locationData) {
    await setupLocation()
  }
}

async function ensureWeatherData() {
  if (!weatherData) {
    await setupWeather()
  }
}

async function ensureSolarData() {
  if (!solarData) {
    await setupSolarData()
  }
}

async function ensureWeatherAndSolarData() {
  await ensureWeatherData()
  await ensureSolarData()
}

/*
 * WIDGET ITEMS
 * These functions display items on the widget.
 * ============================================
 */

async function drawdiagram(column) {
  await ensureWeatherAndSolarData()
  const hourlyDiagram = buildHourlyDiagramModel()
  renderHourlyDiagram(column, hourlyDiagram)
}

async function drawdiagramdaily(column) {
  await ensureWeatherAndSolarData()
  const dailyDiagram = buildDailyDiagramModel()
  renderDailyDiagram(column, dailyDiagram)
}

// Current location name.
async function currentLoc(column) {
  return renderTextItem(column, {
    ensure: ensureLocationData,
    text: () => locationData.locality,
    format: textFormat.location,
    paddingValues: [0, 0, 0, 0],
    layoutHorizontally: true,
  })
}

// Current weather condition description (e.g. "Broken clouds").
async function desconly(column) {
  return renderTextItem(column, {
    ensure: ensureWeatherAndSolarData,
    text: () => {
      const currentCondition = weatherData.current.weather[0]
      return getLocalizedConditionDescription(currentCondition.id, currentCondition.description)
    },
    format: textFormat.desconly,
    paddingValues: [0, 0, 0, 0],
  })
}

// Today's high temperature.
async function maxtemp(column) {
  return renderTextItem(column, {
    ensure: ensureWeatherData,
    text: () => t("labels.max") + " " + Math.round(weatherData.daily[0].temp.max).toString() + "°",
    format: textFormat.HiLotemp,
  })
}

// Today's high and low in one line: "↑ 8°  ↓ 7°"
async function maxmintemp(column) {
  return renderTextItem(column, {
    ensure: ensureWeatherData,
    text: () => formatHighLow(weatherData.daily[0]),
    format: textFormat.HiLotemp,
  })
}

// Today's low temperature.
async function mintemp(column) {
  return renderTextItem(column, {
    ensure: ensureWeatherData,
    text: () => t("labels.min") + " " + Math.round(weatherData.daily[0].temp.min).toString() + "°",
    format: textFormat.HiLotemp,
  })
}

// Time of today's sunset.
async function sunsetonly(column) {
  return renderTextItem(column, {
    ensure: ensureSolarData,
    text: () => formatWidgetTime(new Date(solarData.sunset)),
    format: textFormat.databtm,
    borderWidth: 0,
  })
}

// Time of today's sunrise.
async function sunriseonly(column) {
  return renderTextItem(column, {
    ensure: ensureSolarData,
    text: () => formatWidgetTime(new Date(solarData.sunrise)),
    format: textFormat.databtm,
  })
}

// "Feels like" apparent temperature.
async function feelslike(column) {
  return renderTextItem(column, {
    ensure: ensureWeatherData,
    text: () => Math.round(weatherData.current.feels_like).toString() + "°",
    format: textFormat.databtm,
    borderWidth: 0,
    rightAlign: true,
  })
}

// Rain probability for the current hour, plus the amount when rain is expected.
// Example: "45% 1,2 mm"
async function rain(column) {
  return renderTextItem(column, {
    ensure: ensureWeatherData,
    text: () => {
      const hour = weatherData.hourly[0]
      const probability = Math.round(100 * (hour.pop || 0)).toString() + "%"
      const amount = hour.precip >= 0.1 ? " " + formatPrecipitation(hour.precip) : ""
      return probability + amount
    },
    format: textFormat.databtm,
    rightAlign: true,
  })
}

// Short-term rain forecast for the header, e.g. "Regen ab 14:20" or "Trocken bis 15:45".
// Handy before a bike ride: OpenWeather gives one value per minute for the next hour,
// Open-Meteo one value per 15 minutes for the next two hours.
async function nowcast(column) {
  return renderTextItem(column, {
    ensure: ensureWeatherData,
    text: () => buildNowcast().text,
    format: () => (buildNowcast().raining ? textFormat.nowcastRain : textFormat.nowcastDry),
    paddingValues: [0, 0, 0, 0],
  })
}

// Current dew point temperature.
async function dewpoint(column) {
  return renderTextItem(column, {
    ensure: ensureWeatherData,
    text: () => Math.round(weatherData.current.dew_point).toString() + "°",
    format: textFormat.databtm,
    rightAlign: true,
  })
}

// Current relative humidity.
async function humidity(column) {
  return renderTextItem(column, {
    ensure: ensureWeatherData,
    text: () => Math.round(weatherData.current.humidity).toString() + "%",
    format: textFormat.databtm,
    rightAlign: true,
  })
}

// Current atmospheric pressure (hPa or inHg depending on units setting).
async function pressure(column) {
  return renderTextItem(column, {
    ensure: ensureWeatherData,
    text: () => formatPressureValue(),
    format: textFormat.databtm,
    rightAlign: true,
  })
}

// Current wind speed and compass direction.
async function wind(column) {
  return renderTextItem(column, {
    ensure: ensureWeatherData,
    text: () => formatWindValue(),
    format: textFormat.databtm,
  })
}

// Current UV Index, rounded (the API returns values like 3.47).
async function UVIndex(column) {
  return renderTextItem(column, {
    ensure: ensureWeatherData,
    text: () => Math.round(weatherData.current.uvi || 0).toString(),
    format: textFormat.databtm,
  })
}

// Current cloud coverage percentage.
async function clouds(column) {
  return renderTextItem(column, {
    ensure: ensureWeatherData,
    text: () => Math.round(weatherData.current.clouds).toString() + "%",
    format: textFormat.databtm,
  })
}

// Time of the last successful weather download.
// When the API failed and we fall back to the cache, it is shown with ⚠️ in the
// warning color, so you can see the data is old. (This replaces the old offline()
// item, which made an extra request to openweathermap.org on every refresh.)
async function updatedtime(column) {
  return renderTextItem(column, {
    ensure: ensureWeatherData,
    text: () => {
      const prefix = weatherData.fromCache ? "⚠️ " : ""
      return prefix + t("labels.update") + " " + formatUpdateTime(new Date(weatherData.fetchedAt))
    },
    format: () => (weatherData.fromCache ? textFormat.updatewarning : textFormat.updatetxt),
    paddingValues: [0, padding, 0, 0],
  })
}

async function alerts(column) {
  if (showAlerts) {
    await ensureWeatherData()

    const alertStack = align(column)
    alertStack.setPadding(0, 0, 0, padding)

    if (weatherData.alerts && weatherData.alerts.length > 0) {
      // Short form, so the warning itself has room: "⚠️ Sturmböen +1"
      // (before: "⚠️Sturmböen & 1 weitere Warnung").
      let alertText = "⚠️ " + weatherData.alerts[0].event
      if (weatherData.alerts.length > 1) {
        alertText += " +" + (weatherData.alerts.length - 1)
      }

      provideText(alertText, alertStack, textFormat.alertstxt)
    }
  }
}

// "Sunset" label.
async function sunsetonlytxt(column) {
  return renderInfoLabel(column, "labels.sunset", { borderWidth: 0 })
}

// "Sunrise" label.
async function sunriseonlytxt(column) {
  return renderInfoLabel(column, "labels.sunrise")
}

// "Feels like" label.
async function feelsliketxt(column) {
  return renderInfoLabel(column, "labels.feelsLike", { borderWidth: 0 })
}

// "Rain" label.
async function raintxt(column) {
  return renderInfoLabel(column, "labels.rain")
}

// "Dew point" label.
async function dewpointtxt(column) {
  return renderInfoLabel(column, "labels.dewPoint")
}

// "Humidity" label.
async function humiditytxt(column) {
  return renderInfoLabel(column, "labels.humidity")
}

// "Pressure" label.
async function pressuretxt(column) {
  return renderInfoLabel(column, "labels.pressure")
}

// "Wind (gusts)" label.
async function windtxt(column) {
  return renderInfoLabel(column, "labels.windGusts")
}

// "UV Index" label.
async function UVIndextxt(column) {
  return renderInfoLabel(column, "labels.uvIndex")
}

// "Clouds" label.
async function cloudstxt(column) {
  return renderInfoLabel(column, "labels.clouds")
}

/*
 * HELPER FUNCTIONS
 * These functions perform duties for other functions.
 * ===================================================
 */

// Returns true when dateInput is before sunrise or after sunset.
// Also updates the global `night` flag used by symbolForCondition().
function isNight(dateInput) {
  const timeValue = dateInput.getTime()
  night = timeValue < solarData.sunrise || timeValue > solarData.sunset
  return night
}

// Returns the number of minutes between now and the provided date.
function closeTo(time) {
  return Math.abs(currentDate.getTime() - time) / 60000
}

function createItemStack(column, options = {}) {
  const stack = align(column)
  const paddingValues = options.paddingValues || [padding, 0, 0, 0]

  stack.setPadding(...paddingValues)

  if (options.layoutHorizontally) {
    stack.layoutHorizontally()
  }

  if (options.centerAlignContent) {
    stack.centerAlignContent()
  }

  if (options.borderWidth != null) {
    stack.borderWidth = options.borderWidth
  }

  return stack
}

// Renders one text item. text and format may be values or functions;
// functions are evaluated after the data has been loaded via options.ensure.
async function renderTextItem(column, options) {
  if (options.ensure) {
    await options.ensure()
  }

  const stack = createItemStack(column, options)
  const textValue = typeof options.text === "function" ? options.text() : options.text
  const format = typeof options.format === "function" ? options.format() : options.format
  const textItem = provideText(textValue, stack, format)

  if (options.rightAlign || currentAlignment === alignRight) {
    textItem.rightAlignText()
  } else if (currentAlignment === alignCenter) {
    textItem.centerAlignText()
  }

  return textItem
}

async function renderInfoLabel(column, textKey, options = {}) {
  return renderTextItem(column, {
    text: () => t(textKey),
    format: textFormat.databtmtxt,
    ...options,
  })
}

function getLanguageCode(localeValue) {
  const normalizedLocale = (localeValue || "en").toLowerCase()

  if (normalizedLocale.startsWith("de")) {
    return "de"
  }

  return "en"
}

function getTranslationValue(dictionary, path) {
  return path.split(".").reduce((value, key) => (value ? value[key] : undefined), dictionary)
}

function t(path) {
  return getTranslationValue(strings, path) ?? getTranslationValue(i18n.en, path) ?? path
}

function getConditionDescriptionKey(condition) {
  if (condition === 800) return "clearSky"
  if (condition === 801) return "fewClouds"
  if (condition === 802) return "scatteredClouds"
  if (condition === 803) return "brokenClouds"
  if (condition === 804) return "overcastClouds"
  if (condition === 511) return "freezingRain"

  if ([611, 612, 613, 615, 616].includes(condition)) {
    return "sleet"
  }

  if (condition === 701) return "mist"
  if (condition === 711) return "smoke"
  if (condition === 721) return "haze"
  if (condition === 741) return "fog"
  if ([731, 751, 761].includes(condition)) return "dust"
  if (condition === 762) return "ash"
  if (condition === 771) return "squalls"
  if (condition === 781) return "tornado"

  switch (Math.floor(condition / 100)) {
    case 2:
      return "thunderstorm"
    case 3:
      return "drizzle"
    case 5:
      return "rain"
    case 6:
      return "snow"
    case 7:
      return "atmosphere"
    case 8:
      return "cloudy"
    default:
      return null
  }
}

function getLocalizedConditionDescription(condition, fallbackDescription = "") {
  const key = getConditionDescriptionKey(condition)

  if (!key) {
    return fallbackDescription
  }

  const translationPath = "conditions." + key
  const translation = t(translationPath)

  return translation === translationPath ? fallbackDescription : translation
}

function formatWidgetTime(date) {
  if (_12Hours) {
    let df = new DateFormatter()
    df.locale = "en"
    df.useNoDateStyle()
    df.useShortTimeStyle()
    return df.string(date)
  }

  // Zero-pad minutes so e.g. 9:05 is shown correctly instead of "9:5".
  const mm = String(date.getMinutes()).padStart(2, "0")
  return date.getHours() + ":" + mm
}

// Like formatWidgetTime, but adds the date when the data is not from today
// (e.g. "02.12. 18:40"), so an old cache is easy to spot.
function formatUpdateTime(date) {
  const time = formatWidgetTime(date)
  if (isSameDay(date, currentDate)) {
    return time
  }

  const dd = String(date.getDate()).padStart(2, "0")
  const mo = String(date.getMonth() + 1).padStart(2, "0")
  return languageCode === "de" ? dd + "." + mo + ". " + time : mo + "/" + dd + " " + time
}

function formatPressureValue() {
  let unit = " hPa"
  let currentPressure = weatherData.current.pressure

  if (weatherSettings.units === "imperial") {
    currentPressure = (currentPressure / 33.8638).toFixed(2)
    unit = " inHg"
  } else {
    currentPressure = Math.round(currentPressure)
  }

  return currentPressure.toString() + unit
}

// Wind speed with gusts in brackets, e.g. "4 (9) m/s WSW".
// For cycling the gusts are often more relevant than the average speed.
function formatWindValue() {
  const unit = weatherSettings.units === "imperial" ? " mph" : " m/s"
  const average = Math.round(weatherData.current.wind_speed)
  const gust = Math.round(weatherData.current.wind_gust || 0)
  const gustText = gust > average ? " (" + gust + ")" : ""
  const speed = average.toString() + gustText + unit

  // Without a direction we show only the speed (before: "4 m/s undefined").
  const direction = getWindDirection(weatherData.current.wind_deg)
  return direction ? speed + " " + direction : speed
}

// Precipitation is stored in mm. Imperial users get inches.
function formatPrecipitation(mm) {
  if (weatherSettings.units === "imperial") {
    return (mm / 25.4).toFixed(2) + " in"
  }

  const value = mm < 10 ? mm.toFixed(1) : Math.round(mm).toString()
  return (languageCode === "de" ? value.replace(".", ",") : value) + " mm"
}

// "snow" or "rain" for the precipitation at a given time. The nowcast data only has an
// amount, so we look at the weather condition of the hour it falls into
// (OpenWeather ids 6xx = snow; 511 freezing rain stays "rain").
function precipKindAt(epoch) {
  const hour =
    weatherData.hourly.find((entry) => epoch >= entry.dt && epoch < entry.dt + 3600) ||
    weatherData.current
  const id = hour && hour.weather && hour.weather[0] ? hour.weather[0].id : 0
  return Math.floor(id / 100) === 6 ? "snow" : "rain"
}

// Turns the nowcast points into one short sentence.
// Returns { text, raining }. Points that already lie in the past are ignored, so an
// old cache does not show an outdated rain warning.
function buildNowcast() {
  const result = { text: "", raining: false }
  const nowcastData = weatherData.nowcast
  if (!nowcastData || !Array.isArray(nowcastData.points)) {
    return result
  }

  const stepSeconds = (nowcastData.stepMinutes || 1) * 60
  const nowSeconds = currentDate.getTime() / 1000
  const points = nowcastData.points.filter((point) => point.dt + stepSeconds > nowSeconds)
  if (points.length === 0) {
    return result
  }

  const isWet = (point) => point.mmPerHour >= nowcastRainThreshold
  const timeOf = (epoch) => formatWidgetTime(epochToDate(Math.max(epoch, nowSeconds)))

  // Raining right now: when does it stop?
  if (isWet(points[0])) {
    const firstDry = points.find((point) => !isWet(point))
    result.raining = true
    result.text = firstDry
      ? t("nowcast." + precipKindAt(points[0].dt) + "Until") + " " + timeOf(firstDry.dt)
      : t("nowcast." + precipKindAt(points[0].dt) + "Ongoing")
    return result
  }

  // Dry now: does rain start within the forecast window?
  const firstWet = points.find(isWet)
  if (firstWet) {
    result.raining = true
    result.text = t("nowcast." + precipKindAt(firstWet.dt) + "From") + " " + timeOf(firstWet.dt)
    return result
  }

  // Dry for the whole window.
  const windowEnd = points[points.length - 1].dt + stepSeconds
  result.text = t("nowcast.dryUntil") + " " + timeOf(windowEnd)
  return result
}

function getWindDirection(degrees) {
  if (typeof degrees !== "number" || isNaN(degrees)) {
    return ""
  }

  const directions = strings.windDirections
  const normalizedDegrees = ((degrees % 360) + 360) % 360
  const directionIndex = Math.round(normalizedDegrees / 22.5) % directions.length
  return directions[directionIndex]
}

// Provide a font based on the input.
function provideFont(fontName, fontSize) {
  const fontGenerator = {
    ultralight: function () {
      return Font.ultraLightSystemFont(fontSize)
    },
    light: function () {
      return Font.lightSystemFont(fontSize)
    },
    regular: function () {
      return Font.regularSystemFont(fontSize)
    },
    medium: function () {
      return Font.mediumSystemFont(fontSize)
    },
    semibold: function () {
      return Font.semiboldSystemFont(fontSize)
    },
    bold: function () {
      return Font.boldSystemFont(fontSize)
    },
    heavy: function () {
      return Font.heavySystemFont(fontSize)
    },
    black: function () {
      return Font.blackSystemFont(fontSize)
    },
    italic: function () {
      return Font.italicSystemFont(fontSize)
    },
  }

  const systemFont = fontGenerator[fontName]
  if (systemFont) {
    return systemFont()
  }
  return new Font(fontName, fontSize)
}

// Add formatted text to a container.
function provideText(string, container, format) {
  const textItem = container.addText(string)
  const textFont = format.font || textFormat.defaultText.font
  const textSize = format.size || textFormat.defaultText.size
  const textColor = format.color || textFormat.defaultText.color

  textItem.font = provideFont(textFont, textSize)
  textItem.textColor = new Color(textColor, format.opacity ?? 1)
  return textItem
}

function getDiagramStep(segmentCount) {
  if (segmentCount <= 0) {
    return 0
  }

  return (diagramSettings.canvas.width - diagramSettings.shared.fromLeft * 2) / segmentCount
}

function getAvailableSegmentCount(requestedSegments, dataPoints) {
  return Math.max(0, Math.min(requestedSegments, dataPoints - 2))
}

function buildHourlyDiagramModel() {
  const fromLeft = diagramSettings.shared.fromLeft
  const heightDiff = diagramSettings.shared.heightDiff
  const segmentCount = getAvailableSegmentCount(hoursToShow, weatherData.hourly.length)
  const spacing = getDiagramStep(segmentCount)

  // The first point ("Now") shows the current temperature, not hourly[0].temp.
  // So the scale must be computed from exactly the values we draw, otherwise
  // the line can run out of the chart when both values differ.
  // With an old cache (currentOutdated) there is no "Now": every point is a forecast hour.
  const showsCurrent = (i) => i == 0 && !weatherData.currentOutdated
  const temps = []
  for (let i = 0; i <= segmentCount; i++) {
    const value = showsCurrent(i) ? weatherData.current.temp : weatherData.hourly[i].temp
    temps.push(shouldRound(roundedGraph, value))
  }
  const min = Math.min(...temps)
  const max = Math.max(...temps)
  const diff = max - min

  const points = []
  for (let i = 0; i <= segmentCount; i++) {
    const hourData = weatherData.hourly[i]
    const currentTemp = showsCurrent(i) ? weatherData.current.temp : hourData.temp
    const delta = diff > 0 ? (temps[i] - min) / diff : 0.5
    const nextDelta = i < segmentCount && diff > 0 ? (temps[i + 1] - min) / diff : 0.5
    const dayData = findDailyDataForEpoch(hourData.dt)
    const isNightMode = hourData.dt > dayData.sunset || hourData.dt < dayData.sunrise
    const condition = showsCurrent(i) ? weatherData.current.weather[0].id : hourData.weather[0].id
    const graphBaseX = spacing * i + fromLeft
    const contentBaseX = graphBaseX - fromLeft
    const tempLayout = showsCurrent(i)
      ? diagramSettings.hourly.currentTemp
      : diagramSettings.hourly.forecastTemp

    points.push({
      condition,
      conditionDigit: Math.floor(condition / 100),
      contentBaseX,
      delta,
      graphBaseX,
      hourLabel: showsCurrent(i) ? t("diagram.now") : formatDiagramHour(hourData.dt),
      isNightMode,
      precip: hourData.precip || 0,
      nextDelta: i < segmentCount ? nextDelta : null,
      tempFontSize: tempLayout.fontSize,
      tempHeight: tempLayout.height,
      tempLabel: shouldRound(roundedTemp, currentTemp) + "°",
      tempWidth: tempLayout.width,
      tempX: contentBaseX + tempLayout.xOffset,
      tempY: tempLayout.y - heightDiff * delta,
      verticalX: graphBaseX + diagramSettings.hourly.verticalXOffset,
    })
  }

  return { fromLeft, heightDiff, points, spacing }
}

function renderHourlyDiagram(column, model) {
  const diagramStack = createDiagramStack(column)

  drawLine(
    0,
    diagramSettings.shared.topRuleY,
    diagramSettings.canvas.width,
    diagramSettings.shared.topRuleY,
    1,
    linecolor
  )

  for (const point of model.points) {
    if (point.nextDelta != null) {
      drawTemperatureSegment(
        point.graphBaseX,
        point.graphBaseX + model.spacing,
        point.delta,
        point.nextDelta,
        model.heightDiff,
        point.isNightMode ? nightColor : accentColor
      )
    }

    drawLine(
      point.verticalX,
      diagramSettings.shared.verticalBottomY,
      point.verticalX,
      diagramSettings.shared.verticalBottomY -
        model.heightDiff * point.delta -
        diagramSettings.shared.verticalHeightOffset,
      2,
      linecolor
    )

    drawShadowedTextC(
      point.tempLabel,
      point.tempFontSize,
      point.tempX,
      point.tempY,
      point.tempWidth,
      point.tempHeight,
      getConditionColor(point.conditionDigit, point.isNightMode ? linecolor : accentColor)
    )

    drawConditionSymbol(
      point.condition,
      point.contentBaseX + diagramSettings.hourly.iconXOffset,
      diagramSettings.shared.iconY - model.heightDiff * point.delta,
      point.isNightMode
    )

    drawShadowedTextC(
      point.hourLabel,
      18,
      point.contentBaseX + diagramSettings.hourly.labelXOffset,
      diagramSettings.shared.labelY,
      diagramSettings.hourly.labelWidth,
      diagramSettings.hourly.labelHeight,
      point.isNightMode ? linecolor : accentColor
    )
  }

  // Rain bars last, so the thin hour line does not cut through them.
  for (const point of model.points) {
    drawRainBar(point.verticalX, point.precip, model.spacing)
  }

  if (hasBottomRule()) {
    drawLine(
      0,
      diagramSettings.shared.bottomRuleY,
      diagramSettings.canvas.width,
      diagramSettings.shared.bottomRuleY,
      1,
      linecolor
    )
  }
  diagramStack.addImage(drawContext.getImage())
}

function buildDailyDiagramModel() {
  const fromLeft = diagramSettings.shared.fromLeft
  const heightDiff = diagramSettings.shared.heightDiff
  const segmentCount = getAvailableSegmentCount(daysToShow, weatherData.daily.length)
  const spacing = getDiagramStep(segmentCount)
  let min, max
  for (let i = 0; i <= segmentCount; i++) {
    const maxTemp = shouldRound(roundedGraph, weatherData.daily[i].temp.max)
    const minTemp = shouldRound(roundedGraph, weatherData.daily[i].temp.min)
    min = maxTemp < min || min == undefined ? maxTemp : min
    max = maxTemp > max || max == undefined ? maxTemp : max
    min = minTemp < min || min == undefined ? minTemp : min
    max = minTemp > max || max == undefined ? minTemp : max
  }

  const diff = max - min
  const weekday = strings.diagram.weekdays

  const maxPoints = []
  for (let i = 0; i <= segmentCount; i++) {
    const dayData = weatherData.daily[i]
    const temp = shouldRound(roundedGraph, dayData.temp.max)
    const nextTemp = shouldRound(roundedGraph, weatherData.daily[i + 1].temp.max)
    const delta = diff > 0 ? (temp - min) / diff : 0.5
    const nextDelta = diff > 0 ? (nextTemp - min) / diff : 0.5
    const condition =
      i == 0 && !weatherData.currentOutdated
        ? weatherData.current.weather[0].id
        : dayData.weather[0].id
    const graphBaseX = spacing * i + fromLeft
    const contentBaseX = graphBaseX - fromLeft

    maxPoints.push({
      condition,
      conditionDigit: Math.floor(condition / 100),
      contentBaseX,
      dayLabel: i == 0 ? t("diagram.today") : weekday[epochToDate(dayData.dt).getDay()],
      delta,
      graphBaseX,
      nextDelta: i < segmentCount ? nextDelta : null,
      tempLabel: shouldRound(roundedTemp, dayData.temp.max) + "°",
    })
  }

  const minPoints = []
  for (let i = 0; i < segmentCount; i++) {
    const dayData = weatherData.daily[i]
    const temp = shouldRound(roundedGraph, dayData.temp.min)
    const nextTemp = shouldRound(roundedGraph, weatherData.daily[i + 1].temp.min)
    const delta = diff > 0 ? (temp - min) / diff : 0.5
    const nextDelta = diff > 0 ? (nextTemp - min) / diff : 0.5
    const condition =
      i == 0 && !weatherData.currentOutdated
        ? weatherData.current.weather[0].id
        : dayData.weather[0].id
    const graphBaseX = spacing * i + fromLeft + spacing / 2
    const contentBaseX = graphBaseX - fromLeft

    minPoints.push({
      condition,
      conditionDigit: Math.floor(condition / 100),
      contentBaseX,
      delta,
      graphBaseX,
      nextDelta: i < segmentCount - 1 ? nextDelta : null,
      tempLabel: shouldRound(roundedTemp, dayData.temp.min) + "°",
    })
  }

  return { heightDiff, maxPoints, minPoints, spacing }
}

function renderDailyDiagram(column, model) {
  const diagramStack = createDiagramStack(column)

  for (const point of model.maxPoints) {
    if (point.nextDelta != null) {
      drawTemperatureSegment(
        point.graphBaseX,
        point.graphBaseX + model.spacing,
        point.delta,
        point.nextDelta,
        model.heightDiff,
        accentColor
      )
    }

    drawLine(
      point.graphBaseX + diagramSettings.daily.verticalXOffset,
      diagramSettings.shared.verticalBottomY,
      point.graphBaseX + diagramSettings.daily.verticalXOffset,
      diagramSettings.shared.verticalBottomY -
        model.heightDiff * point.delta -
        diagramSettings.shared.verticalHeightOffset,
      2,
      linecolor
    )

    drawShadowedTextC(
      point.tempLabel,
      diagramSettings.daily.tempFontSize,
      point.contentBaseX + diagramSettings.daily.textXOffset,
      diagramSettings.daily.maxTempY - model.heightDiff * point.delta,
      diagramSettings.daily.tempWidth,
      diagramSettings.daily.tempHeight,
      getConditionColor(point.conditionDigit, accentColor)
    )

    drawConditionSymbol(
      point.condition,
      point.contentBaseX + diagramSettings.daily.iconXOffset,
      diagramSettings.shared.iconY - model.heightDiff * point.delta,
      false
    )

    drawShadowedTextC(
      point.dayLabel,
      18,
      point.contentBaseX + diagramSettings.daily.labelXOffset,
      diagramSettings.shared.labelY,
      diagramSettings.daily.labelWidth,
      diagramSettings.daily.labelHeight,
      Color.white()
    )
  }

  for (const point of model.minPoints) {
    if (point.nextDelta != null) {
      drawTemperatureSegment(
        point.graphBaseX,
        point.graphBaseX + model.spacing,
        point.delta,
        point.nextDelta,
        model.heightDiff,
        nightColor
      )
    }

    drawShadowedTextC(
      point.tempLabel,
      diagramSettings.daily.tempFontSize,
      point.contentBaseX + diagramSettings.daily.textXOffset,
      diagramSettings.daily.minTempY - model.heightDiff * point.delta,
      diagramSettings.daily.tempWidth,
      diagramSettings.daily.tempHeight,
      getConditionColor(point.conditionDigit, linecolor)
    )

    drawConditionSymbol(
      point.condition,
      point.contentBaseX + diagramSettings.daily.iconXOffset,
      diagramSettings.shared.iconY - model.heightDiff * point.delta,
      true
    )
  }

  if (hasBottomRule()) {
    drawLine(
      0,
      diagramSettings.shared.bottomRuleY,
      diagramSettings.canvas.width,
      diagramSettings.shared.bottomRuleY,
      1,
      linecolor
    )
  }
  diagramStack.addImage(drawContext.getImage())
}

/*
 * DRAWING FUNCTIONS
 * These functions draw onto a canvas.
 * ===================================
 */

// In the medium widget the canvas ends right below the hour labels and the bottom
// line is left out. Otherwise the chart is too tall and the line runs into the
// rounded bottom corners.
function getDiagramCanvasHeight() {
  return widgetFamily === "medium" ? 230 : diagramSettings.canvas.height
}

function hasBottomRule() {
  return diagramSettings.shared.bottomRuleY < getDiagramCanvasHeight()
}

function createDiagramContext() {
  let context = new DrawContext()
  context.size = new Size(diagramSettings.canvas.width, getDiagramCanvasHeight())
  context.opaque = false
  context.setTextAlignedCenter()
  return context
}

function createDiagramStack(column) {
  resetDiagramContext()

  let diagramStack = column.addStack()
  diagramStack.layoutHorizontally()
  diagramStack.setPadding(0, 0, 0, 0)
  diagramStack.borderWidth = 0

  return diagramStack
}

function resetDiagramContext() {
  drawContext = createDiagramContext()
}

function drawTemperatureSegment(x1, x2, delta1, delta2, heightDiff, color) {
  drawLine(
    x1,
    diagramSettings.shared.graphLineY - heightDiff * delta1,
    x2,
    diagramSettings.shared.graphLineY - heightDiff * delta2,
    4,
    shadow1
  )
  drawLine(
    x1,
    diagramSettings.shared.graphShadowLowY - heightDiff * delta1,
    x2,
    diagramSettings.shared.graphShadowLowY - heightDiff * delta2,
    4,
    shadow2
  )
  drawLine(
    x1,
    diagramSettings.shared.graphHighlightY - heightDiff * delta1,
    x2,
    diagramSettings.shared.graphHighlightY - heightDiff * delta2,
    4,
    color
  )
}

// A translucent bar for the precipitation of one hour, standing on the bottom of the
// vertical hour line. A square-root scale keeps light rain visible next to heavy rain.
function drawRainBar(centerX, precipMm, spacing) {
  if (!precipMm || precipMm < 0.1) {
    return
  }

  const settings = diagramSettings.hourly.rainBar
  const ratio = Math.sqrt(Math.min(precipMm, settings.fullScaleMm) / settings.fullScaleMm)
  const height = Math.max(4, ratio * settings.maxHeight)
  const width = Math.min(settings.maxWidth, spacing * 0.5)
  const bottom = diagramSettings.shared.verticalBottomY

  const path = new Path()
  path.addRoundedRect(new Rect(centerX - width / 2, bottom - height, width, height), 3, 3)
  drawContext.addPath(path)
  drawContext.setFillColor(rainBarColor)
  drawContext.fillPath()
}

function drawShadowedTextC(text, fontSize, x, y, w, h, color) {
  drawTextC(text, fontSize, x + 1, y + 1, w, h, shadow1)
  drawTextC(text, fontSize, x + 2, y + 2, w, h, shadow2)
  drawTextC(text, fontSize, x + 3, y + 3, w, h, shadow3)
  drawTextC(text, fontSize, x, y, w, h, color)
}

function getConditionColor(conditionDigit, defaultColor) {
  if (conditionDigit === 2 || conditionDigit === 3 || conditionDigit === 5) {
    return rainColor
  }

  if (conditionDigit === 6) {
    return Color.white()
  }

  return defaultColor
}

function drawConditionSymbol(condition, x, y, isNightMode) {
  const previousNight = night
  night = isNightMode
  drawImage(symbolForCondition(condition), x, y)
  night = previousNight
}

function findDailyDataForEpoch(epoch) {
  for (const day of weatherData.daily) {
    if (isSameDay(epochToDate(day.dt), epochToDate(epoch))) {
      return day
    }
  }

  return weatherData.daily[0]
}

function formatDiagramHour(epoch) {
  let hour = epochToDate(epoch).getHours()

  if (diagram12Hours) {
    hour = hour > 12 ? hour - 12 : hour == 0 ? "12a" : hour == 12 ? "12p" : hour
  }

  if (typeof hour === "number" && hour <= 9) {
    return "0" + hour
  }

  return hour.toString()
}

function epochToDate(epoch) {
  return new Date(epoch * 1000)
}

function drawImage(image, x, y) {
  drawContext.drawImageAtPoint(image, new Point(x, y))
}

function drawTextC(text, fontSize, x, y, w, h, color = Color.black()) {
  drawContext.setFont(Font.boldSystemFont(fontSize))
  drawContext.setTextColor(color)
  drawContext.drawTextInRect(new String(text).toString(), new Rect(x, y, w, h))
}

function drawLine(x1, y1, x2, y2, width, color) {
  const path = new Path()
  path.move(new Point(x1, y1))
  path.addLine(new Point(x2, y2))
  drawContext.addPath(path)
  drawContext.setStrokeColor(color)
  drawContext.setLineWidth(width)
  drawContext.strokePath()
}

function shouldRound(should, value) {
  return should ? Math.round(value) : value
}

// This function returns an SFSymbol image for a weather condition.
function symbolForCondition(cond) {
  // Define our symbol equivalencies.
  let symbols = {
    // Thunderstorm
    2: function () {
      return "cloud.bolt.rain.fill"
    },

    // Drizzle
    3: function () {
      return "cloud.drizzle.fill"
    },

    // Rain
    5: function () {
      return cond == 511 ? "cloud.sleet.fill" : "cloud.rain.fill"
    },

    // Snow
    6: function () {
      return cond >= 611 && cond <= 613 ? "cloud.snow.fill" : "snow"
    },

    // Atmosphere
    7: function () {
      if (cond == 781) {
        return "tornado"
      }
      if (cond == 701 || cond == 741) {
        return "cloud.fog.fill"
      }
      return night ? "cloud.fog.fill" : "sun.haze.fill"
    },

    // Clear and clouds
    8: function () {
      if (cond == 800) {
        return night ? "moon.stars.fill" : "sun.max.fill"
      }
      // 801 = few clouds, 802 = scattered, 803 = broken: sun or moon is still visible.
      // (801 used to fall through to the plain cloud, so "mainly clear" looked overcast.)
      if (cond >= 801 && cond <= 803) {
        return night ? "cloud.moon.fill" : "cloud.sun.fill"
      }
      return "cloud.fill"
    },
  }

  // Find out the first digit.
  let conditionDigit = Math.floor(cond / 100)

  // Get the symbol (unknown codes fall back to a plain cloud).
  const symbolName = symbols[conditionDigit] ? symbols[conditionDigit]() : "cloud.fill"
  let sfs = SFSymbol.named(symbolName)
  sfs.applyFont(Font.systemFont(34))
  return sfs.image
}

// Returns true when both Date objects fall on the same calendar day.
function isSameDay(date1, date2) {
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  )
}
