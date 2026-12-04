// Mock weather for the emulator.
//
// Choose a scenario with "mockScenario" in emulator.config.json:
//   "sunny"  mild, mostly clear day with a short shower (default)
//   "rain"   grey drizzle day in December, like a typical Mannheim winter afternoon
//   "snow"   frost and snowfall
//   "storm"  thunderstorm with strong gusts and a DWD warning
//
// All times are relative to the emulator clock ("now" in emulator.config.json),
// so night, dawn and sunset can be previewed too.
//
// The OpenWeather mock is the "master". The Open-Meteo and Bright Sky mocks are
// derived from it, so both data sources show the same weather.

const SCENARIOS = {
  sunny: {
    current: {
      id: 800,
      temp: 12,
      feels_like: 10,
      dew_point: 7,
      humidity: 72,
      pressure: 1014,
      clouds: 38,
      uvi: 2.9,
      wind_speed: 4.2,
      wind_deg: 245,
      wind_gust: 9.1,
    },
    sun: { rise: [6, 45], set: [18, 20] },
    hourlyTemp: (i) => 10 + Math.sin((i / 24) * Math.PI * 2) * 5 + (i > 12 ? -1 : 1),
    hourlyIds: [800, 801, 802, 500, 500, 803, 800, 800, 801, 500, 803, 804],
    hourlyRainMm: (i, id) => (id === 500 ? 0.4 + i * 0.3 : 0),
    hourlyPop: (i) => (i % 5 === 0 ? 0.45 : 0.12),
    // Rain intensity in mm/h for minute m from now.
    minuteRain: (m) => (m >= 25 ? 1.2 : 0),
    dailyMax: [12, 14.9, 15.9, 14.7, 12.2, 8.9, 8.1, 9.7],
    dailyMin: [6, 7.9, 9.9, 7.7, 6.2, 1.9, 2.1, 2.7],
    dailyIds: [802, 500, 500, 803, 800, 800, 801, 500],
    alerts: [],
  },

  rain: {
    current: {
      id: 300,
      temp: 8,
      feels_like: 6,
      dew_point: 7,
      humidity: 92,
      pressure: 1037,
      clouds: 100,
      uvi: 1,
      wind_speed: 1,
      wind_deg: 90,
      wind_gust: 3,
    },
    sun: { rise: [8, 17], set: [16, 25] },
    hourlyTemp: (i) => (i < 6 ? 8 : 7) - (i > 14 ? 1 : 0),
    hourlyIds: [300, 300, 500, 300, 300, 804, 804, 804, 804, 300, 300, 804],
    hourlyRainMm: (i, id) => (id === 300 ? 0.1 : id === 500 ? 0.6 : 0),
    hourlyPop: (i) => (i < 5 ? 0.6 : 0.2),
    minuteRain: (m) => (m < 24 ? 0.6 : 0),
    dailyMax: [8, 9, 9, 6, 5, 3, 3, 4],
    dailyMin: [7, 5, 2, -1, -2, -3, -1, 0],
    dailyIds: [300, 500, 600, 601, 804, 800, 801, 802],
    alerts: [],
  },

  snow: {
    current: {
      id: 601,
      temp: -2,
      feels_like: -6,
      dew_point: -4,
      humidity: 88,
      pressure: 1008,
      clouds: 100,
      uvi: 0,
      wind_speed: 3,
      wind_deg: 20,
      wind_gust: 8,
    },
    sun: { rise: [8, 17], set: [16, 25] },
    hourlyTemp: (i) => -2 - Math.min(i, 12) * 0.3,
    hourlyIds: [601, 601, 600, 600, 804, 804, 600, 601, 804, 800, 800, 801],
    hourlyRainMm: (i, id) => (id === 601 ? 1.2 : id === 600 ? 0.4 : 0),
    hourlyPop: (i) => (i < 4 ? 0.9 : 0.3),
    minuteRain: () => 0.8,
    dailyMax: [-1, 0, 2, 1, -2, -3, 0, 3],
    dailyMin: [-6, -5, -3, -4, -8, -9, -5, -2],
    dailyIds: [601, 600, 804, 600, 800, 800, 801, 802],
    alerts: [
      {
        event_de: "GLÄTTE",
        event_en: "SLIPPERY ROADS",
        severity: "minor",
      },
    ],
  },

  storm: {
    current: {
      id: 211,
      temp: 22,
      feels_like: 23,
      dew_point: 17,
      humidity: 70,
      pressure: 1002,
      clouds: 90,
      uvi: 3,
      wind_speed: 9,
      wind_deg: 225,
      wind_gust: 24,
    },
    sun: { rise: [5, 20], set: [21, 35] },
    hourlyTemp: (i) => 22 - Math.min(i, 4) * 1.5 + (i > 8 ? 1 : 0),
    hourlyIds: [211, 202, 501, 500, 803, 802, 801, 800, 800, 801, 802, 803],
    hourlyRainMm: (i, id) =>
      id === 202 ? 14 : id === 211 ? 6 : id === 501 ? 2.5 : id === 500 ? 0.5 : 0,
    hourlyPop: (i) => (i < 4 ? 0.95 : 0.15),
    minuteRain: (m) => (m >= 10 && m < 50 ? 6 : 0),
    dailyMax: [26, 23, 21, 24, 27, 28, 25, 22],
    dailyMin: [16, 14, 12, 13, 15, 17, 16, 14],
    dailyIds: [211, 501, 803, 800, 800, 802, 211, 500],
    alerts: [
      {
        event_de: "SCHWERES GEWITTER mit ORKANBÖEN",
        event_en: "SEVERE THUNDERSTORM with HURRICANE-FORCE GUSTS",
        severity: "severe",
      },
      {
        event_de: "STARKREGEN",
        event_en: "HEAVY RAIN",
        severity: "moderate",
      },
    ],
  },
}

const DESCRIPTIONS = {
  202: "Gewitter mit Starkregen",
  211: "Gewitter",
  300: "Nieselregen",
  500: "leichter Regen",
  501: "Regen",
  600: "leichter Schneefall",
  601: "Schnee",
  800: "klar",
  801: "leicht bewölkt",
  802: "aufgelockert",
  803: "bewölkt",
  804: "bedeckt",
}

function getScenario(options) {
  return SCENARIOS[options.mockScenario] || SCENARIOS.sunny
}

function at(date, dayOffset, [hours, minutes]) {
  return Math.floor(
    new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate() + dayOffset,
      hours,
      minutes
    ).getTime() / 1000
  )
}

function condition(id) {
  return [{ id, description: DESCRIPTIONS[id] || "" }]
}

// OpenWeather One Call 3.0 shaped mock.
function buildMockOpenWeather(options, nowMs) {
  const scenario = getScenario(options)
  const now = new Date(nowMs)
  const currentHour = new Date(now)
  currentHour.setMinutes(0, 0, 0)

  const hourly = Array.from({ length: 48 }, (_, index) => {
    const id = scenario.hourlyIds[index % scenario.hourlyIds.length]
    const rainMm = scenario.hourlyRainMm(index, id)
    const isSnow = Math.floor(id / 100) === 6
    return {
      dt: Math.floor(currentHour.getTime() / 1000) + index * 3600,
      temp: scenario.hourlyTemp(index),
      pop: scenario.hourlyPop(index),
      rain: rainMm && !isSnow ? { "1h": rainMm } : undefined,
      snow: rainMm && isSnow ? { "1h": rainMm } : undefined,
      weather: condition(id),
    }
  })

  const daily = scenario.dailyMax.map((max, index) => ({
    dt: at(now, index, [12, 0]),
    sunrise: at(now, index, scenario.sun.rise),
    sunset: at(now, index, scenario.sun.set),
    temp: { min: scenario.dailyMin[index], max },
    pop: 0.3,
    weather: condition(scenario.dailyIds[index]),
  }))

  const minuteStart = Math.floor(nowMs / 60000) * 60
  const minutely = Array.from({ length: 61 }, (_, index) => ({
    dt: minuteStart + index * 60,
    precipitation: scenario.minuteRain(index),
  }))

  const { id, ...currentValues } = scenario.current
  const alerts = scenario.alerts.length
    ? scenario.alerts
    : options.showAlerts
      ? [{ event_de: "STURMBÖEN", event_en: "GALE-FORCE GUSTS", severity: "moderate" }]
      : []

  return {
    lat: options.location.latitude,
    lon: options.location.longitude,
    timezone: "Europe/Berlin",
    current: {
      dt: Math.floor(nowMs / 1000),
      sunrise: daily[0].sunrise,
      sunset: daily[0].sunset,
      ...currentValues,
      weather: condition(id),
    },
    minutely,
    hourly,
    daily,
    alerts: alerts.map((alert) => ({
      event: options.locale?.startsWith("de") ? alert.event_de : alert.event_en,
      description: "Mock",
    })),
    // Kept for the Bright Sky mock below.
    _mockAlerts: alerts,
  }
}

// Open-Meteo answers with one array per variable and WMO weather codes.
const OPENWEATHER_TO_WMO = {
  202: 96,
  211: 95,
  300: 51,
  301: 53,
  500: 61,
  501: 63,
  502: 65,
  511: 66,
  600: 71,
  601: 73,
  602: 75,
  741: 45,
  800: 0,
  801: 1,
  802: 2,
  803: 3,
  804: 3,
}

function buildMockOpenMeteo(options, nowMs) {
  const owm = buildMockOpenWeather(options, nowMs)
  const wmo = (entry) => OPENWEATHER_TO_WMO[entry.weather[0].id] ?? 3
  const precipOf = (hour) => (hour.rain || hour.snow || {})["1h"] || 0
  const quarterStart = Math.floor(nowMs / 900000) * 900

  return {
    latitude: owm.lat,
    longitude: owm.lon,
    timezone: owm.timezone,
    current: {
      time: owm.current.dt,
      temperature_2m: owm.current.temp,
      apparent_temperature: owm.current.feels_like,
      relative_humidity_2m: owm.current.humidity,
      dew_point_2m: owm.current.dew_point,
      pressure_msl: owm.current.pressure,
      cloud_cover: owm.current.clouds,
      uv_index: owm.current.uvi,
      wind_speed_10m: owm.current.wind_speed,
      wind_direction_10m: owm.current.wind_deg,
      wind_gusts_10m: owm.current.wind_gust,
      weather_code: wmo(owm.current),
    },
    hourly: {
      time: owm.hourly.map((hour) => hour.dt),
      temperature_2m: owm.hourly.map((hour) => hour.temp),
      precipitation_probability: owm.hourly.map((hour) => Math.round(hour.pop * 100)),
      // Open-Meteo stores the sum of the preceding hour, so shift by one.
      precipitation: owm.hourly.map((hour, index) =>
        index === 0 ? 0 : precipOf(owm.hourly[index - 1])
      ),
      weather_code: owm.hourly.map(wmo),
    },
    daily: {
      time: owm.daily.map((day) => day.dt),
      temperature_2m_max: owm.daily.map((day) => day.temp.max),
      temperature_2m_min: owm.daily.map((day) => day.temp.min),
      weather_code: owm.daily.map(wmo),
      sunrise: owm.daily.map((day) => day.sunrise),
      sunset: owm.daily.map((day) => day.sunset),
    },
    // 15-minute sums in mm for the preceding 15 minutes.
    minutely_15: {
      time: Array.from({ length: 10 }, (_, index) => quarterStart + index * 900),
      precipitation: Array.from({ length: 10 }, (_, index) => {
        const minute = Math.max(0, (index - 1) * 15)
        return Math.round((getScenario(options).minuteRain(minute) / 4) * 10) / 10
      }),
    },
  }
}

function buildMockDwdAlerts(options, nowMs) {
  const owm = buildMockOpenWeather(options, nowMs)
  return {
    alerts: owm._mockAlerts.map((alert) => ({
      status: "actual",
      headline_de: "Amtliche WARNUNG vor " + alert.event_de,
      headline_en: "Official WARNING of " + alert.event_en,
      expires: new Date(nowMs + 6 * 3600 * 1000).toISOString(),
      ...alert,
    })),
  }
}

module.exports = {
  SCENARIOS,
  buildMockOpenWeather,
  buildMockOpenMeteo,
  buildMockDwdAlerts,
}
