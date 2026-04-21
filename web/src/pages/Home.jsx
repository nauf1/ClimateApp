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

// Cache for queries
const queryCache = new Map();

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
  const debounceTimerRef = useRef(null);

  // Load cities on mount (cached) - FASTER
  useEffect(() => {
    async function fetchCities() {
      try {
        // INSTANT: Check cache first
        if (queryCache.has("cities")) {
          setCities(queryCache.get("cities"));
          setCitiesLoading(false);
          return;
        }

        setCitiesLoading(true);
        setError("");

        const cityData = await getCities();
        if (cityData && cityData.length > 0) {
          setCities(cityData);
          queryCache.set("cities", cityData);
        } else {
          setCities([]);
          queryCache.set("cities", []);
        }
      } catch (err) {
        console.error("Failed to load cities:", err);
        setError("Failed to load cities");
      } finally {
        setCitiesLoading(false);
      }
    }

    fetchCities();
  }, []);

  // Enable audio on user interaction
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

  // Save filters to app state
  useEffect(() => {
    setAppFilters({ selectedCity, startDate, endDate });
  }, [selectedCity, startDate, endDate]);

  // Sync settings changes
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

  // Fetch weather with debounce & caching - SUPER FAST (shows cache instantly)
  useEffect(() => {
    if (!selectedCity) {
      setWeatherData([]);
      setWeatherLoading(false);
      setError("");
      return;
    }

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    const currentRequestId = ++requestIdRef.current;
    const cacheKey = `weather-${selectedCity}-${startDate}-${endDate}`;

    // INSTANT: Show cached data immediately (NO loading spinner if cached)
    if (queryCache.has(cacheKey)) {
      const cachedData = queryCache.get(cacheKey);
      setWeatherData(cachedData);
      setWeatherLoading(false);
      setError("");
      return;
    }

    // Only show loading if NO cache exists
    setWeatherLoading(true);
    setError("");

    // Debounce: wait 100ms before fetching (reduced from 300ms)
    debounceTimerRef.current = setTimeout(async () => {
      try {
        const data = await getWeather(selectedCity, startDate, endDate);

        // Ignore if user changed filters during fetch
        if (currentRequestId !== requestIdRef.current) return;

        if (!Array.isArray(data) || data.length === 0) {
          setError("No weather data found");
          setWeatherData([]);
          setWeatherLoading(false);
          return;
        }

        setWeatherData(data);
        queryCache.set(cacheKey, data); // Cache for next time
        setWeatherLoading(false);
        setError("");
      } catch (err) {
        if (currentRequestId !== requestIdRef.current) return;
        setWeatherData([]);
        setError(err.message || "Failed to load weather");
        setWeatherLoading(false);
      }
    }, 100); // 100ms debounce for very fast response

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [selectedCity, startDate, endDate]);

  const latest = weatherData.length > 0 ? weatherData[0] : null;

  // Play alert sound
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

  // Trigger notifications and sound alerts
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

      {/* Notification Popup */}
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
        {/* Search & Filters */}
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

        {/* Select City Message */}
        {!selectedCity && !citiesLoading && (
          <section className="card">
            <p className="sub-text">
              Please choose a city to view weather data.
            </p>
          </section>
        )}

        {/* Loading State - ONLY shows if NO cached data */}
        {weatherLoading && selectedCity && !weatherData.length && (
          <section className="card">
            <p style={{ textAlign: "center", color: "#667085" }}>
              Loading weather...
            </p>
          </section>
        )}

        {/* Error State */}
        {error && !weatherLoading && !weatherData.length && (
          <section className="card">
            <p style={{ color: "#dc2626" }}>{error}</p>
          </section>
        )}

        {/* Weather Display - Shows instantly from cache */}
        {latest && selectedCity && (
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