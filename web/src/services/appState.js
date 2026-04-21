export function getAppFilters() {
  return {
    selectedCity: localStorage.getItem("selectedCity") || "",
    startDate: localStorage.getItem("startDate") || "",
    endDate: localStorage.getItem("endDate") || "",
  };
}

export function setAppFilters({ selectedCity, startDate, endDate }) {
  localStorage.setItem("selectedCity", selectedCity ?? "");
  localStorage.setItem("startDate", startDate ?? "");
  localStorage.setItem("endDate", endDate ?? "");
  window.dispatchEvent(new Event("appFiltersChanged"));
}

export function getAppSettings() {
  return {
    notificationsEnabled: localStorage.getItem("notificationsEnabled") !== "false",
    soundEnabled: localStorage.getItem("soundEnabled") !== "false",
    temperatureUnit: localStorage.getItem("temperatureUnit") || "Celsius (°C)",
  };
}

export function setAppSettings({
  notificationsEnabled,
  soundEnabled,
  temperatureUnit,
}) {
  localStorage.setItem("notificationsEnabled", String(notificationsEnabled));
  localStorage.setItem("soundEnabled", String(soundEnabled));
  localStorage.setItem("temperatureUnit", temperatureUnit || "Celsius (°C)");
  window.dispatchEvent(new Event("appSettingsChanged"));
}

export function toDisplayTemp(value, unit) {
  if (value === null || value === undefined || value === "") return "--";

  const celsius = Number(value);
  if (Number.isNaN(celsius)) return "--";

  if (unit === "Fahrenheit (°F)") {
    return ((celsius * 9) / 5 + 32).toFixed(2);
  }

  return celsius.toFixed(2);
}

export function getTempSymbol(unit) {
  return unit === "Fahrenheit (°F)" ? "°F" : "°C";
}