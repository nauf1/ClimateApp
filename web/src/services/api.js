const API_BASE_URL = "http://127.0.0.1:8000";

export async function getCities() {
  const response = await fetch(`${API_BASE_URL}/cities`);

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to fetch cities: ${response.status} ${errorText}`);
  }

  return response.json();
}

// For Home page: latest single record
export async function getWeather(city, startDate = "", endDate = "") {
  let url = `${API_BASE_URL}/weather?city=${encodeURIComponent(city)}&limit=1`;

  if (startDate) {
    url += `&start=${startDate}`;
  }

  if (endDate) {
    url += `&end=${endDate}`;
  }

  const response = await fetch(url);

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Weather error: ${response.status} ${errorText}`);
  }

  return response.json();
}

// For Alerts page: all matching daily records
export async function getWeatherAll(city, startDate = "", endDate = "") {
  let url = `${API_BASE_URL}/weather?city=${encodeURIComponent(city)}`;

  if (startDate) {
    url += `&start=${startDate}`;
  }

  if (endDate) {
    url += `&end=${endDate}`;
  }

  const response = await fetch(url);

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Weather-all error: ${response.status} ${errorText}`);
  }

  return response.json();
}

export async function getMonthlyWeather(city, startDate = "", endDate = "") {
  let url = `${API_BASE_URL}/weather-monthly?city=${encodeURIComponent(city)}`;

  if (startDate) {
    url += `&start=${startDate}`;
  }

  if (endDate) {
    url += `&end=${endDate}`;
  }

  const response = await fetch(url);

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Monthly weather error: ${response.status} ${errorText}`);
  }

  return response.json();
}