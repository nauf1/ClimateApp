import { useEffect, useState } from "react";
import Header from "../components/Header";
import BottomNav from "../components/BottomNav";
import "../styles/AppLayout.css";
import { getAppSettings, setAppSettings } from "../services/appState";

function Settings() {
  const initialSettings = getAppSettings();

  const [notificationsEnabled, setNotificationsEnabled] = useState(
    initialSettings.notificationsEnabled
  );
  const [soundEnabled, setSoundEnabled] = useState(
    initialSettings.soundEnabled
  );
  const [temperatureUnit, setTemperatureUnit] = useState(
    initialSettings.temperatureUnit
  );

  useEffect(() => {
    setAppSettings({
      notificationsEnabled,
      soundEnabled,
      temperatureUnit,
    });
  }, [notificationsEnabled, soundEnabled, temperatureUnit]);

  return (
    <>
      <Header title="Settings" />

      <main className="page-content">
        <section className="card">
          <h3 className="section-title">Temperature Unit</h3>
          <select
            value={temperatureUnit}
            onChange={(e) => setTemperatureUnit(e.target.value)}
            style={{
              width: "100%",
              padding: "14px",
              borderRadius: "16px",
              border: "1px solid #e5e7eb",
              background: "#f4f7fb",
              fontSize: "15px",
              color: "#172033",
              fontWeight: "600",
            }}
          >
            <option value="Celsius (°C)">Celsius (°C)</option>
            <option value="Fahrenheit (°F)">Fahrenheit (°F)</option>
          </select>
        </section>

        <section className="card">
          <h3 className="section-title">Notifications</h3>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "10px 0 14px",
              borderBottom: "1px solid #eef2f7",
            }}
          >
            <span className="sub-text">Enable notifications</span>
            <label className="switch">
              <input
                type="checkbox"
                checked={notificationsEnabled}
                onChange={() => setNotificationsEnabled(!notificationsEnabled)}
              />
              <span className="slider"></span>
            </label>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              paddingTop: "14px",
            }}
          >
            <span className="sub-text">Enable alert sound</span>
            <label className="switch">
              <input
                type="checkbox"
                checked={soundEnabled}
                onChange={() => setSoundEnabled(!soundEnabled)}
              />
              <span className="slider"></span>
            </label>
          </div>
        </section>

        <section className="card">
          <h3 className="section-title">About</h3>
          <p className="sub-text">
            This mobile climate app is a continuation of our first project. It
            was redesigned to provide a smoother mobile experience with
            bottom navigation, responsive layouts, city search, date filtering,
            weather details, forecast views, and rain alerts. The goal of the
            app is to make climate data easier to explore on mobile screens
            through a clean and simple interface.
          </p>
        </section>
      </main>

      <BottomNav />
    </>
  );
}

export default Settings;