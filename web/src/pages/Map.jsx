import { useEffect, useState } from "react";
import Header from "../components/Header";
import BottomNav from "../components/BottomNav";
import "../styles/AppLayout.css";
import { getWeather } from "../services/api";
import {
  getAppFilters,
  getAppSettings,
  toDisplayTemp,
  getTempSymbol,
} from "../services/appState";

function Map() {
  const filters = getAppFilters();
  const settings = getAppSettings();

  const [selectedCity, setSelectedCity] = useState(filters.selectedCity);
  const [startDate, setStartDate] = useState(filters.startDate);
  const [endDate, setEndDate] = useState(filters.endDate);
  const [temperatureUnit, setTemperatureUnit] = useState(
    settings.temperatureUnit
  );
  const [weatherData, setWeatherData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function getDayPeriod() {
    const hour = new Date().getHours();

    if (hour >= 5 && hour < 12)
      return { label: "Morning", icon: "🌅" };
    if (hour >= 12 && hour < 17)
      return { label: "Afternoon", icon: "☀️" };
    if (hour >= 17 && hour < 21)
      return { label: "Evening", icon: "🌇" };

    return { label: "Night", icon: "🌙" };
  }

  useEffect(() => {
    const syncAll = () => {
      const updatedFilters = getAppFilters();
      const updatedSettings = getAppSettings();

      setSelectedCity(updatedFilters.selectedCity);
      setStartDate(updatedFilters.startDate);
      setEndDate(updatedFilters.endDate);
      setTemperatureUnit(updatedSettings.temperatureUnit);
    };

    syncAll();

    window.addEventListener("appFiltersChanged", syncAll);
    window.addEventListener("appSettingsChanged", syncAll);
    window.addEventListener("storage", syncAll);

    return () => {
      window.removeEventListener("appFiltersChanged", syncAll);
      window.removeEventListener("appSettingsChanged", syncAll);
      window.removeEventListener("storage", syncAll);
    };
  }, []);

  useEffect(() => {
    async function fetchWeather() {
      if (!selectedCity) {
        setWeatherData([]);
        setLoading(false);
        setError("");
        return;
      }

      try {
        setLoading(true);
        setError("");

        const result = await getWeather(selectedCity, startDate, endDate);

        if (!Array.isArray(result) || result.length === 0) {
          setError("No weather data found for this city.");
          setWeatherData([]);
          return;
        }

        setWeatherData(result);
      } catch (err) {
        setError(err.message || "Failed to load map weather.");
        setWeatherData([]);
      } finally {
        setLoading(false);
      }
    }

    fetchWeather();
  }, [selectedCity, startDate, endDate]);

  const latest = weatherData.length > 0 ? weatherData[0] : null;
  const period = getDayPeriod();

  const mapUrl = selectedCity
    ? `https://www.google.com/maps?q=${encodeURIComponent(
        selectedCity
      )}&output=embed`
    : "";

  return (
    <>
      <Header title="Weather Map" />

      <main className="page-content">
        {!selectedCity && (
          <section className="card">
            <h3 className="section-title">No City Selected</h3>
            <p className="sub-text">
              Please choose a city from the Home page first.
            </p>
          </section>
        )}

        {loading && (
          <section className="card">
            <p style={{ textAlign: "center" }}>Updating weather...</p>
          </section>
        )}

        {error && (
          <section className="card">
            <p>{error}</p>
          </section>
        )}

        {latest && !error && (
          <>
            {/* CLEAN WHITE HERO */}
            <section className="map-weather-hero">
              <div className="map-hero-city">{selectedCity}</div>

              <div className="map-weather-circle">
                <div className="map-circle-temp">
                  {toDisplayTemp(latest.tavg, temperatureUnit)}
                  {getTempSymbol(temperatureUnit)}
                </div>

                <div className="map-circle-weather">
                  {Number(latest.prcp) > 0 ? "🌧️" : period.icon}
                </div>

                <div className="map-circle-text">
                  {Number(latest.prcp) > 0
                    ? "Rainy Weather"
                    : period.label}
                </div>

                <div className="map-circle-text">{latest.date}</div>

                <div className="map-detail-pill">
                  <span>💧 {Number(latest.prcp).toFixed(2)}</span>
                  <span>
                    🌡️ {toDisplayTemp(latest.tavg, temperatureUnit)}
                    {getTempSymbol(temperatureUnit)}
                  </span>
                  <span>{period.icon}</span>
                </div>
              </div>
            </section>

            {/* MAP */}
            <section className="card">
              <h3 className="section-title">Weather Map</h3>
              <iframe
                title="Selected City Map"
                src={mapUrl}
                style={{
                  width: "100%",
                  height: "300px",
                  border: "0",
                  borderRadius: "20px",
                  marginTop: "12px",
                }}
              ></iframe>
            </section>
          </>
        )}
      </main>

      <BottomNav />
    </>
  );
}

export default Map;