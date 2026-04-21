import { useEffect, useRef, useState } from "react";
import Header from "../components/Header";
import BottomNav from "../components/BottomNav";
import "../styles/AppLayout.css";
import { getWeather, getCities } from "../services/api";
import {
  getAppFilters,
  setAppFilters,
  getAppSettings,
  toDisplayTemp,
  getTempSymbol,
} from "../services/appState";

function Home() {
  const initialFilters = getAppFilters();
  const initialSettings = getAppSettings();

  const [weatherData, setWeatherData] = useState([]);
  const [cities, setCities] = useState([]);
  const [selectedCity, setSelectedCity] = useState(initialFilters.selectedCity);
  const [startDate, setStartDate] = useState(initialFilters.startDate);
  const [endDate, setEndDate] = useState(initialFilters.endDate);

  const [notificationsEnabled, setNotificationsEnabled] = useState(
    initialSettings.notificationsEnabled
  );
  const [soundEnabled, setSoundEnabled] = useState(initialSettings.soundEnabled);
  const [temperatureUnit, setTemperatureUnit] = useState(
    initialSettings.temperatureUnit
  );

  const [citiesLoading, setCitiesLoading] = useState(true);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPopup, setShowPopup] = useState(false);
  const [popupMessage, setPopupMessage] = useState("");

  const requestIdRef = useRef(0);
  const alertedKeyRef = useRef("");
  const userInteractedRef = useRef(false);

  useEffect(() => {
    const enableAudio = () => {
      userInteractedRef.current = true;
      localStorage.setItem("audioEnabled", "true");
    };

    window.addEventListener("click", enableAudio);
    window.addEventListener("keydown", enableAudio);
    window.addEventListener("touchstart", enableAudio);

    if (localStorage.getItem("audioEnabled") === "true") {
      userInteractedRef.current = true;
    }

    return () => {
      window.removeEventListener("click", enableAudio);
      window.removeEventListener("keydown", enableAudio);
      window.removeEventListener("touchstart", enableAudio);
    };
  }, []);

  useEffect(() => {
    async function fetchCities() {
      try {
        setCitiesLoading(true);
        setError("");
        const cityData = await getCities();
        setCities(cityData || []);
      } catch (err) {
        setError("Failed to load cities");
      } finally {
        setCitiesLoading(false);
      }
    }

    fetchCities();
  }, []);

  useEffect(() => {
    setAppFilters({ selectedCity, startDate, endDate });
  }, [selectedCity, startDate, endDate]);

  useEffect(() => {
    const syncSettings = () => {
      const settings = getAppSettings();
      setNotificationsEnabled(settings.notificationsEnabled);
      setSoundEnabled(settings.soundEnabled);
      setTemperatureUnit(settings.temperatureUnit);
    };

    syncSettings();
    window.addEventListener("appSettingsChanged", syncSettings);
    window.addEventListener("storage", syncSettings);

    return () => {
      window.removeEventListener("appSettingsChanged", syncSettings);
      window.removeEventListener("storage", syncSettings);
    };
  }, []);

  useEffect(() => {
    if (!selectedCity) {
      setWeatherData([]);
      setWeatherLoading(false);
      setError("");
      return;
    }

    const currentRequestId = ++requestIdRef.current;

    async function fetchWeather() {
      try {
        setWeatherLoading(true);
        setError("");
        setWeatherData([]);

        const data = await getWeather(selectedCity, startDate, endDate);

        if (currentRequestId !== requestIdRef.current) return;

        if (!Array.isArray(data) || data.length === 0) {
          setError("No weather data found");
          setWeatherData([]);
          return;
        }

        setWeatherData(data);
      } catch (err) {
        if (currentRequestId !== requestIdRef.current) return;
        setWeatherData([]);
        setError(err.message || "Failed to load weather");
      } finally {
        if (currentRequestId === requestIdRef.current) {
          setWeatherLoading(false);
        }
      }
    }

    fetchWeather();
  }, [selectedCity, startDate, endDate]);

  const latest = weatherData.length > 0 ? weatherData[0] : null;

  function playAlertSound() {
    if (!soundEnabled) return;

    if (
      !userInteractedRef.current &&
      localStorage.getItem("audioEnabled") !== "true" &&
      !(navigator.userActivation && navigator.userActivation.hasBeenActive)
    ) {
      return;
    }

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    const audioContext = new AudioContextClass();
    const now = audioContext.currentTime;

    const oscillator1 = audioContext.createOscillator();
    const oscillator2 = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator1.type = "sine";
    oscillator2.type = "triangle";
    oscillator1.frequency.setValueAtTime(700, now);
    oscillator2.frequency.setValueAtTime(880, now);

    gainNode.gain.setValueAtTime(0.0001, now);
    gainNode.gain.exponentialRampToValueAtTime(0.18, now + 0.05);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);

    oscillator1.connect(gainNode);
    oscillator2.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator1.start(now);
    oscillator2.start(now);
    oscillator1.stop(now + 1.2);
    oscillator2.stop(now + 1.2);
  }

  useEffect(() => {
    if (!latest) return;

    const rain = Number(latest.prcp);
    if (Number.isNaN(rain) || rain <= 0) return;

    const alertKey = `${latest.city_name}-${latest.date}-${latest.prcp}`;
    if (alertedKeyRef.current === alertKey) return;
    alertedKeyRef.current = alertKey;

    if (notificationsEnabled) {
      setPopupMessage(
        `Rain detected in ${latest.city_name} on ${latest.date}. Precipitation: ${Number(
          latest.prcp
        ).toFixed(2)}`
      );
      setShowPopup(true);
    }

    if (soundEnabled) {
      playAlertSound();
    }
  }, [latest, notificationsEnabled, soundEnabled]);

  return (
    <>
      <Header title="Climate App" />

      {showPopup && notificationsEnabled && (
        <div
          style={{
            position: "fixed",
            top: "80px",
            left: "50%",
            transform: "translateX(-50%)",
            width: "90%",
            maxWidth: "380px",
            background: "#fff4e5",
            border: "1px solid #f5c26b",
            borderRadius: "16px",
            boxShadow: "0 8px 20px rgba(0,0,0,0.15)",
            padding: "16px",
            zIndex: 2000,
          }}
        >
          <h3 style={{ margin: "0 0 8px 0", color: "#b45309" }}>
            Rain Notification
          </h3>
          <p style={{ margin: 0, color: "#374151" }}>{popupMessage}</p>
          <button
            onClick={() => setShowPopup(false)}
            style={{
              marginTop: "12px",
              width: "100%",
              padding: "10px",
              border: "none",
              borderRadius: "10px",
              background: "#2f80ed",
              color: "white",
              fontWeight: "600",
              cursor: "pointer",
            }}
          >
            Close
          </button>
        </div>
      )}

      <main className="page-content">
        <section className="card">
          <h3 className="section-title">Search & Filters</h3>

          {citiesLoading ? (
            <p className="sub-text">Loading cities...</p>
          ) : (
            <>
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                style={{
                  width: "100%",
                  padding: "12px",
                  marginBottom: "12px",
                  borderRadius: "12px",
                  border: "1px solid #ddd",
                  fontSize: "15px",
                  background: "#f9fafb",
                }}
              >
                <option value="">Select a city</option>
                {cities.map((city, index) => (
                  <option key={index} value={city.city_name}>
                    {city.city_name}, {city.country}
                  </option>
                ))}
              </select>

              <div style={{ display: "flex", gap: "10px" }}>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  style={{
                    flex: 1,
                    padding: "10px",
                    borderRadius: "10px",
                    border: "1px solid #ddd",
                    background: "#f9fafb",
                  }}
                />
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  style={{
                    flex: 1,
                    padding: "10px",
                    borderRadius: "10px",
                    border: "1px solid #ddd",
                    background: "#f9fafb",
                  }}
                />
              </div>
            </>
          )}
        </section>

        {!selectedCity && !citiesLoading && (
          <section className="card">
            <p className="sub-text">Please choose a city to view weather data.</p>
          </section>
        )}

        {weatherLoading && selectedCity && (
          <section className="card">
            <p style={{ textAlign: "center" }}>Loading weather...</p>
          </section>
        )}

        {error && !weatherLoading && (
          <section className="card">
            <p>{error}</p>
          </section>
        )}

        {!weatherLoading && !error && latest && selectedCity && (
          <>
            <section className="weather-main-card">
              <h2 className="weather-city">{latest.city_name}</h2>
              <p className="weather-date">{latest.date}</p>
              <p className="weather-temp">
                {toDisplayTemp(latest.tavg, temperatureUnit)}
                {getTempSymbol(temperatureUnit)}
              </p>
              <p className="weather-condition">Average Temperature</p>
            </section>

            <section className="card">
              <h3 className="section-title">Weather Details</h3>
              <div className="info-grid">
                <div className="info-box">
                  <div className="info-label">Country</div>
                  <div className="info-value">{latest.country}</div>
                </div>
                <div className="info-box">
                  <div className="info-label">Continent</div>
                  <div className="info-value">{latest.continent}</div>
                </div>
                <div className="info-box">
                  <div className="info-label">Rain</div>
                  <div className="info-value">
                    {latest.prcp !== null && latest.prcp !== undefined
                      ? Number(latest.prcp).toFixed(2)
                      : "--"}
                  </div>
                </div>
                <div className="info-box">
                  <div className="info-label">Station ID</div>
                  <div className="info-value">{latest.station_id}</div>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      <BottomNav />
    </>
  );
}

export default Home;