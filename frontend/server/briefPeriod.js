const dayMs = 86_400_000;

export function koreanDate(timestamp) {
  return new Date(timestamp + 9 * 3_600_000).toISOString().slice(0, 10);
}

export function briefPeriod(now = Date.now(), days = 7) {
  const length = [7,14,30].includes(days) ? days : 7;
  return {start: koreanDate(now - (length-1) * dayMs), end: koreanDate(now)};
}

export function newsInPeriod(rows, {start, end}) {
  return rows.filter(row => {
    const time = Date.parse(row.date);
    if (!Number.isFinite(time)) return false;
    const day = koreanDate(time);
    return day >= start && day <= end;
  }).sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
}
