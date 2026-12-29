const SKY = [[0, 'Clear'], [3, 'Cloudy'], [48, 'Fog'], [67, 'Rain'], [77, 'Snow'], [82, 'Showers'], [86, 'Snow showers'], [99, 'Thunderstorm']];

export async function getWeather({ lat, lng }) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,weather_code&timezone=auto`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Weather unavailable');
  const data = await res.json();
  const code = data.current.weather_code;
  return {
    timezone: data.timezone,
    text: `${Math.round(data.current.temperature_2m)}°C, ${SKY.find(([max]) => code <= max)?.[1] ?? 'Unknown'}`,
  };
}

export const localTime = (timeZone) =>
  new Intl.DateTimeFormat([], { timeZone, weekday: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date());
