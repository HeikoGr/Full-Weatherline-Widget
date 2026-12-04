# Full-Weatherline-Widget

<p align="center">
  <img width="500" alt="Full Weatherline Widget" src="./5964BDCB-2029-4FA1-AE2B-A0CE429662A5.jpeg">
</p>

Full-Weatherline-Widget is a Scriptable weather widget for iPhone and iPad in all widget sizes, including the lock screen. It combines Weatherline-style forecast charts with a dense, readable information panel for current conditions and key daily metrics.

<p align="center">
  <img width="500" alt="Full Weatherline Widget alternate preview" src="./F0D4D313-0456-422F-8D48-D11E46687AB1.png">
</p>

## Highlights

- All widget sizes: small, medium, large, extra large (iPad) and the three lock screen sizes
- Tapping the widget opens a weather page for your location (meteoblue by default)
- Hourly temperature trend chart with precipitation bars
- Daily high and low trend chart
- Short-term rain forecast in the header ("Rain from 14:20", "Dry until 15:45")
- Current conditions with localized weather text
- Sunrise and sunset times
- Rain probability and amount, dew point, humidity, wind with gusts, UV index, pressure, and cloud coverage
- Dynamic time-of-day gradient background
- Optional photo background
- Two data sources: Open-Meteo (default, no API key) or OpenWeather
- Offline fallback using cached weather data, marked with ⚠️ and the time of the last download
- Optional weather alerts (DWD warnings via Bright Sky with Open-Meteo, OpenWeather alerts otherwise)
- Configurable 12-hour or 24-hour time format
- Configurable colors and text styles
- Optional custom tap URL
- Local desktop emulator for previewing changes

## Sizes And Scenarios

All pictures below were rendered with the local emulator (see [Local Emulator](#local-emulator))
from mock weather data, so they are close to, but not exactly, what the iPhone shows.

**Home screen: large, medium and small**

<p align="center">
  <img width="720" alt="Large, medium and small widget" src="./docs/images/sizes-home-screen.png">
</p>

**Lock screen: circular, rectangular and inline (above the clock)**

<p align="center">
  <img width="570" alt="Lock screen widgets" src="./docs/images/sizes-lock-screen.png">
</p>

**iPad: extra large with both charts side by side, here with a thunderstorm warning**

<p align="center">
  <img width="720" alt="Extra large iPad widget" src="./docs/images/size-ipad-extralarge.png">
</p>

**Weather scenarios: drizzle, snow and thunderstorm (medium), and the large widget at night**

<p align="center">
  <img width="720" alt="Mock weather scenarios" src="./docs/images/scenarios.png">
</p>

## Requirements

- Scriptable for iOS
- Nothing else with the default data source Open-Meteo
- Only for the OpenWeather data source: an OpenWeather API key with a "One Call by Call"
  subscription (https://openweathermap.org/appid)

## Scriptable Setup

1. Add Full-Weatherline-Widget.js to Scriptable.
2. Open the script and edit the setup section near the top.
3. Adjust the options you want.
4. Run the script once inside Scriptable (this also asks for location access).
5. If photo background mode is enabled, choose an image when prompted.
6. Add a Scriptable widget in any size to the home screen or lock screen and choose this
   script in the widget settings.

## Configuration

All configuration lives directly inside Full-Weatherline-Widget.js.

### Data Source

```javascript
const weatherProvider = "openmeteo"
```

- `openmeteo`: free, no API key. Uses the DWD ICON model in Germany and has a rain forecast
  in 15-minute steps for the next two hours. Weather warnings come from the German weather
  service DWD via [Bright Sky](https://brightsky.dev) and therefore only exist in Germany.
  Free for non-commercial use.
- `openweather`: OpenWeather One Call 3.0 with worldwide alerts and a minute-by-minute rain
  forecast for the next hour. Needs an API key.

### OpenWeather API Key

```javascript
const apiKey = "YOUR_API_KEY_HERE"
```

Enter the key once and run the script inside Scriptable. The key is then stored in the iOS
Keychain, and you can set the line back to `""`. That way the key never ends up in Git.

### Locale

```javascript
let locale = ""
```

- Use an empty locale string to follow the device language.
- Set locale to values like "en" or "de" to force a language.

Example:

```javascript
let locale = "de"
```

### Tap Action And Location Behavior

```javascript
const tapTarget = "meteoblue"
const lockLocation = false
```

- tapTarget decides what opens when you tap the widget. The weather pages open for the
  location the widget shows:
  - `meteoblue` (default): meteoblue 7-day forecast
  - `windy`: windy.com map with rain radar and wind
  - `weathercom`: weather.com
  - `apple`: Apple's Weather app (`weather://`, not officially documented by Apple)
  - `none`: tapping just opens Scriptable
  - any other text with a scheme such as `https://...` is opened as it is

  Web pages open in two steps: the tap starts the script in Scriptable (via a
  `scriptable:///run/...?open=...` link), and the script opens the page in Safari. A web
  address set directly on the widget only opened Scriptable on the iPhone. So the script
  name in Scriptable must stay the same as when the widget was last refreshed.

- lockLocation `false` (default) asks GPS on every update and falls back to the last known
  location if GPS fails. For this the widget needs location access: iOS Settings → Scriptable →
  Location → "While Using the App or Widgets".
- lockLocation `true` keeps the first successful GPS result. To pick a new place, delete
  `weatherline-location` in Scriptable's documents folder.

Example for a fixed home location with the rain radar on tap:

```javascript
const tapTarget = "windy"
const lockLocation = true
```

### Refresh Interval

```javascript
const refreshIntervalMinutes = 15
```

Asks iOS to refresh the widget after this many minutes. iOS treats this as a wish, not a
guarantee.

### Widget Preview Size

This only affects the preview shown when running the script inside Scriptable. On the home
screen the widget always uses the size you placed it in.

```javascript
const widgetPreview = "large"
```

Supported values:

- small, medium, large
- extraLarge (iPad only)
- accessoryCircular, accessoryRectangular, accessoryInline (lock screen)

### Background Mode

Use the built-in gradient:

```javascript
const imageBackground = false
const forceImageUpdate = false
```

Use a photo background:

```javascript
const imageBackground = true
const forceImageUpdate = true
```

After selecting a new image once, set it back to:

```javascript
const forceImageUpdate = false
```

### Spacing

```javascript
const padding = 0
```

Higher values create more breathing room between elements.

### Forecast Density

```javascript
const hoursToShow = 12
const daysToShow = 4
const roundedGraph = true
const roundedTemp = true
```

Example:

```javascript
const hoursToShow = 8
const daysToShow = 5
```

### Time Format

```javascript
const _12Hours = false
const diagram12Hours = false
```

- \_12Hours controls sunrise, sunset, and metric row times.
- diagram12Hours controls the hourly chart labels.

Example:

```javascript
const _12Hours = true
const diagram12Hours = true
```

### Alerts And Shadows

```javascript
const showAlerts = false
const showShadows = false
```

Example:

```javascript
const showAlerts = true
const showShadows = true
```

### Units

```javascript
const weatherSettings = {
  units: "metric",
}
```

Unit options:

- metric for °C, m/s, hPa, mm
- imperial for °F, mph, inHg, in

### Palette

```javascript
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
```

This palette drives most colors across the widget.

### Text Styling

```javascript
const textFormat = {
  defaultText: { size: 14, color: palette.textPrimary.slice(1), font: "regular" },
  location: { size: 14, color: "", font: "semibold", opacity: 1 },
  desconly: { size: 12, color: "", font: "regular", opacity: 1 },
  databtm: { size: 10, color: palette.textPrimary.slice(1), font: "bold", opacity: 1 },
  databtmtxt: { size: 10, color: palette.textSecondary.slice(1), font: "regular", opacity: 1 },
}
```

System font values include:

- ultralight
- light
- regular
- medium
- semibold
- bold
- heavy
- black
- italic

## Example Setups

### Default Metric Setup

```javascript
const weatherProvider = "openmeteo"
let locale = ""
const lockLocation = false
const widgetPreview = "large"
const imageBackground = false
const hoursToShow = 12
const daysToShow = 4

const weatherSettings = {
  units: "metric",
}
```

### Travel Setup

```javascript
let locale = "en"
const tapTarget = "weathercom"
const lockLocation = false
const widgetPreview = "medium"

const weatherSettings = {
  units: "imperial",
}
```

### Photo Background Setup

```javascript
const imageBackground = true
const forceImageUpdate = true
const showShadows = true
```

Then switch back to:

```javascript
const forceImageUpdate = false
```

## Behavior Notes

- Every refresh downloads fresh data. The last successful download is kept as a cache.
- If a live request fails, the widget falls back to that cache. The update time then shows
  ⚠️ and the time (and date, if not today) of the last successful download.
- If no cache exists either, the widget shows a short error message instead of crashing.
- The last successful location is stored. With lockLocation enabled it is reused forever,
  otherwise only when GPS fails.
- Files in Scriptable's documents folder start with `weatherline-`. Older versions used
  `weather-cal-`, which collided with the Weather Cal widget; those old files can be deleted.
- What each size shows:
  - small: place, temperature, condition, high/low and the rain forecast
  - medium: header and the hourly chart
  - large: everything
  - extraLarge (iPad): everything, with both charts side by side
  - accessoryCircular: symbol and temperature
  - accessoryRectangular: temperature and place, condition with high/low, rain forecast
  - accessoryInline: symbol, temperature and rain forecast in one line above the clock
- iOS draws lock screen widgets in its own monochrome style, so colors and the background
  are not used there.

## Local Emulator

The repository includes a lightweight desktop emulator for previewing the widget while you edit it.

### Standard Workflow

Start the emulator with:

```bash
npm run preview
```

This command now does the full development loop by default:

- renders the widget once
- starts a local preview server
- opens the preview in your browser
- watches widget and emulator files for changes
- rebuilds automatically after edits

The default preview URL is:

```text
http://localhost:4173/
```

### Install Dependencies

```bash
npm install
```

### Output Files

Each rebuild writes:

- emulator-output/widget-preview.html
- emulator-output/widget-tree.json

The PNG screenshot output was removed to keep the emulator setup simpler and more predictable.

### Configuration

Desktop preview behavior is controlled through emulator.config.json.

Useful options include:

- widgetFamily: `small`, `medium`, `large`, `extraLarge`, `accessoryCircular`,
  `accessoryRectangular` or `accessoryInline`
- location.latitude
- location.longitude
- location.locality
- widgetSizes.large
- widgetSizes.medium
- widgetSizes.small
- device: screen size in points, sets the widget sizes (e.g. `"402x874"` for iPhone 16 Pro / 17 Pro,
  `"393x852"`, `"430x932"`, or an iPad such as `"1024x1366"`, `"820x1180"`, `"744x1133"`;
  see `DEVICE_WIDGET_SIZES` in `emulator/runtime.js`). `extraLarge` needs an iPad device.
  `widgetSizes` overrides single values.
- font: `"auto"` uses SF Pro on Apple devices and Inter elsewhere, `"inter"` always uses Inter
- useMockWeather (mock answers for OpenWeather, Open-Meteo and Bright Sky)
- mockScenario: `"sunny"`, `"rain"`, `"snow"` or `"storm"` (see `emulator/mock-weather.js`)
- now: fixed start time such as `"2026-12-03T21:30"` to preview night, dawn or sunset; `null` uses the real time
- showAlerts (adds a mock alert)
- keychain (optional key/value pairs for the Keychain stub)

### How Watching Works

The watch mode rebuilds when these files change:

- Full-Weatherline-Widget.js
- emulator.config.json
- JavaScript files inside emulator/

### How Close Is The Preview?

- Text is cut with "…" when it does not fit, like on iOS.
- The font is Inter, a free font with nearly the same proportions as Apple's SF Pro
  (SF Pro may not be distributed in a public repository). Measured against a real iPhone
  screenshot, label widths differ by about one point. On a Mac the HTML preview uses the
  real system font.
- Weather icons are approximated with Lucide icons instead of SF Symbols.
- Lock screen widgets are shown grey with a dashed outline of their size, roughly like the
  monochrome lock screen style.

### Limitations

- The emulator is intentionally partial.
- It implements only the Scriptable APIs this widget currently needs.
- It is a preview tool, not a full Scriptable replacement.

For a precise API coverage list, see:

- EMULATOR_API_STATUS.md

### One-Off Render

The internal build script is still:

```bash
node emulator/render.js
```

## Development

```bash
npm run lint
npm run lint:fix
npm run format:check
npm run format
```

## Credits

- Original base inspiration from Max Zeryck’s weather widget work
- Additional ideas and contributions by thewaytozion, P Jai Rjlin, and webOSpinn
