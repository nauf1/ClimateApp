import { useEffect, useRef, useState } from "react";
import Header from "../components/Header";
import BottomNav from "../components/BottomNav";
import "../styles/AppLayout.css";
import { getWeatherAll } from "../services/api";
import { getAppFilters, getAppSettings } from "../services/appState";

function Alerts() {
  const filters = getAppFilters();
  const settings = getAppSettings();

  const [selectedCity, setSelectedCity] = useState(filters.selectedCity);
  const [startDate, setStartDate] = useState(filters.startDate);
  const [endDate, setEndDate] = useState(filters.endDate);
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    settings.notificationsEnabled
  );
  const [soundEnabled, setSoundEnabled] = useState(settings.soundEnabled);

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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
    const syncAll = () => {
      const f = getAppFilters();
      const s = getAppSettings();
      setSelectedCity(f.selectedCity);
      setStartDate(f.startDate);
      setEndDate(f.endDate);
      setNotificationsEnabled(s.notificationsEnabled);
      setSoundEnabled(s.soundEnabled);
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
    async function fetchAlertsData() {
      if (!selectedCity) {
        setData([]);
        setLoading(false);
        setError("");
        return;
      }

      try {
        setLoading(true);
        setError("");

        const result = await getWeatherAll(selectedCity, startDate, endDate);

        if (!Array.isArray(result) || result.length === 0) {
          setError("No weather data found for alerts");
          setData([]);
          return;
        }

        setData(result);
      } catch (err) {
        setError(err.message || "Failed to load alerts");
        setData([]);
      } finally {
        setLoading(false);
      }
    }

    fetchAlertsData();
  }, [selectedCity, startDate, endDate]);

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

    const gainNode = audioContext.createGain();
    gainNode.connect(audioContext.destination);

    const pattern = [
      { freq1: 720, freq2: 900, start: 0.0, end: 0.22 },
      { freq1: 720, freq2: 900, start: 0.28, end: 0.5 },
      { freq1: 820, freq2: 980, start: 0.58, end: 0.95 },
    ];

    pattern.forEach((tone) => {
      const osc1 = audioContext.createOscillator();
      const osc2 = audioContext.createOscillator();
      const toneGain = audioContext.createGain();

      osc1.type = "sine";
      osc2.type = "triangle";
      osc1.frequency.setValueAtTime(tone.freq1, now + tone.start);
      osc2.frequency.setValueAtTime(tone.freq2, now + tone.start);

      toneGain.gain.setValueAtTime(0.0001, now + tone.start);
      toneGain.gain.exponentialRampToValueAtTime(0.18, now + tone.start + 0.03);
      toneGain.gain.exponentialRampToValueAtTime(0.0001, now + tone.end);

      osc1.connect(toneGain);
      osc2.connect(toneGain);
      toneGain.connect(gainNode);

      osc1.start(now + tone.start);
      osc2.start(now + tone.start);
      osc1.stop(now + tone.end);
      osc2.stop(now + tone.end);
    });
  }

  const rainyDays = data.filter((item) => Number(item.prcp) > 0);

  useEffect(() => {
    if (rainyDays.length === 0) return;

    const alertKey = `${selectedCity}-${startDate}-${endDate}-${rainyDays.length}-${rainyDays[0]?.date}-${rainyDays[rainyDays.length - 1]?.date}`;
    if (alertedKeyRef.current === alertKey) return;

    alertedKeyRef.current = alertKey;

    if (soundEnabled) {
      playAlertSound();
    }
  }, [selectedCity, startDate, endDate, rainyDays, soundEnabled]);

  return (
    <>
      <Header title="Alerts" />

      <main className="page-content">
        {!selectedCity && (
          <section className="card">
            <p className="sub-text">
              Please choose a city from the Home page first.
            </p>
          </section>
        )}

        {selectedCity && (
          <section className="card">
            <h3 className="section-title">Selected Filters</h3>
            <p className="sub-text">
              <strong>City:</strong> {selectedCity}
            </p>
            <p className="sub-text">
              <strong>Start:</strong> {startDate || "Not selected"}
            </p>
            <p className="sub-text">
              <strong>End:</strong> {endDate || "Not selected"}
            </p>
          </section>
        )}

        {!notificationsEnabled && (
          <section className="card">
            <p className="sub-text">Popup notifications are turned off in Settings.</p>
          </section>
        )}

        {!soundEnabled && (
          <section className="card">
            <p className="sub-text">Alert sound is turned off in Settings.</p>
          </section>
        )}

        {loading && (
          <section className="card">
            <p style={{ textAlign: "center" }}>Loading alerts...</p>
          </section>
        )}

        {error && !loading && (
          <section className="card">
            <p>{error}</p>
          </section>
        )}

        {!loading && !error && selectedCity && rainyDays.length === 0 && (
          <section className="card">
            <h3 className="section-title">No Rainy Days</h3>
            <p className="sub-text">
              No rainy days were found for the selected city and date range.
            </p>
          </section>
        )}

        {!loading && !error && rainyDays.length > 0 && (
          <>
            <section className="card">
              <h3 className="section-title">Rainy Days</h3>
              <p className="sub-text">
                Total rainy days: <strong>{rainyDays.length}</strong>
              </p>
            </section>

            <section className="card">
              {rainyDays.map((item, index) => (
                <div
                  key={index}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "10px 0",
                    borderBottom:
                      index !== rainyDays.length - 1 ? "1px solid #eee" : "none",
                  }}
                >
                  <span>{item.date}</span>
                  <strong>{Number(item.prcp).toFixed(2)}</strong>
                </div>
              ))}
            </section>
          </>
        )}
      </main>

      <BottomNav />
    </>
  );
}

export default Alerts;