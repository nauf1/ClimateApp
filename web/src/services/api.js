const API_BASE_URL = "http://127.0.0.1:8000";
const CACHE_TIME = 5 * 60 * 1000; // 5 minutes

function getCache(key) {
  const cached = localStorage.getItem(key);
  if (!cached) return null;

  try {
    const parsed = JSON.parse(cached);
    const isExpired = Date.now() - parsed.timestamp > CACHE_TIME;

    if (isExpired) {
      localStorage.removeItem(key);
      return null;
    }

    return parsed.data;
  } catch {
    localStorage.removeItem(key);
    return null;
  }
}

function setCache(key, data) {
  localStorage.setItem(
    key,
    JSON.stringify({
      timestamp: Date.now(),
      data,
    })
  );
}

export async function getCities() {
  const cacheKey = "cities_cache";
  const cached = getCache(cacheKey);
  if (cached) return cached;

  const response = await fetch(`${API_BASE_URL}/cities`);

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to fetch cities: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  setCache(cacheKey, data);
  return data;
}

// Home page: latest single record
export async function getWeather(city, startDate = "", endDate = "") {
  const cacheKey = `weather_${city}_${startDate}_${endDate}_latest`;
  const cached = getCache(cacheKey);
  if (cached) return cached;

  let url = `${API_BASE_URL}/weather?city=${encodeURIComponent(city)}&limit=1`;

  if (startDate) url += `&start=${startDate}`;
  if (endDate) url += `&end=${endDate}`;

  const response = await fetch(url);

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Weather error: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  setCache(cacheKey, data);
  return data;
}

// Alerts page: all daily records
export async function getWeatherAll(city, startDate = "", endDate = "") {
  const cacheKey = `weather_${city}_${startDate}_${endDate}_all`;
  const cached = getCache(cacheKey);
  if (cached) return cached;

  let url = `${API_BASE_URL}/weather?city=${encodeURIComponent(city)}`;

  if (startDate) url += `&start=${startDate}`;
  if (endDate) url += `&end=${endDate}`;

  const response = await fetch(url);

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Weather-all error: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  setCache(cacheKey, data);
  return data;
}

// Forecast page: monthly records
export async function getMonthlyWeather(city, startDate = "", endDate = "") {
  const cacheKey = `monthly_${city}_${startDate}_${endDate}`;
  const cached = getCache(cacheKey);
  if (cached) return cached;

  let url = `${API_BASE_URL}/weather-monthly?city=${encodeURIComponent(city)}`;

  if (startDate) url += `&start=${startDate}`;
  if (endDate) url += `&end=${endDate}`;

  const response = await fetch(url);

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Monthly weather error: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  setCache(cacheKey, data);
  return data;
}

export function clearWeatherCache() {
  const keys = Object.keys(localStorage);
  keys.forEach((key) => {
    if (
      key.startsWith("weather_") ||
      key.startsWith("monthly_") ||
      key === "cities_cache"
    ) {
      localStorage.removeItem(key);
    }
  });
}