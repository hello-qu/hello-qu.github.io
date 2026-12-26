function pad(value) {
  return String(value).padStart(2, '0')
}

/**
 * Deterministic date parser immune to Safari `Invalid Date` and SSR/browser timezone drift.
 * Bare YAML timestamps (e.g. `2017-10-25 15:19:00`) are authored in China Standard Time (+08:00).
 * js-yaml parses them into UTC Date objects preserving those wall-clock components in UTC getters.
 */
export function parsePostDate(raw) {
  let year = 1970
  let month = 1
  let day = 1
  let hour = 0
  let minute = 0
  let second = 0
  let valid = false

  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    year = raw.getUTCFullYear()
    month = raw.getUTCMonth() + 1
    day = raw.getUTCDate()
    hour = raw.getUTCHours()
    minute = raw.getUTCMinutes()
    second = raw.getUTCSeconds()
    valid = true
  } else if (typeof raw === 'string' && raw.trim()) {
    const trimmed = raw.trim()
    const match = trimmed.match(
      /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s](\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/
    )
    if (match) {
      year = Number(match[1])
      month = Number(match[2])
      day = Number(match[3])
      hour = match[4] ? Number(match[4]) : 0
      minute = match[5] ? Number(match[5]) : 0
      second = match[6] ? Number(match[6]) : 0
      valid = true
    } else {
      const parsed = new Date(trimmed)
      if (!Number.isNaN(parsed.getTime())) {
        year = parsed.getUTCFullYear()
        month = parsed.getUTCMonth() + 1
        day = parsed.getUTCDate()
        hour = parsed.getUTCHours()
        minute = parsed.getUTCMinutes()
        second = parsed.getUTCSeconds()
        valid = true
      }
    }
  }

  const Y = String(year).padStart(4, '0')
  const M = pad(month)
  const D = pad(day)
  const h = pad(hour)
  const m = pad(minute)
  const s = pad(second)

  // Convert authored +08:00 wall-clock time to UTC epoch milliseconds
  const timestamp = valid
    ? Date.UTC(year, month - 1, day, hour - 8, minute, second)
    : 0

  return {
    valid,
    timestamp,
    year: Y,
    monthDay: `${M}-${D}`,
    formatted: `${Y}-${M}-${D}`,
    iso: `${Y}-${M}-${D}T${h}:${m}:${s}+08:00`,
    rfc822: new Date(timestamp).toUTCString()
  }
}
