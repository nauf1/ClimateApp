import { useEffect, useState } from "react";
import Header from "../components/Header";
import BottomNav from "../components/BottomNav";
import "../styles/AppLayout.css";
import { getMonthlyWeather } from "../services/api";
import {
  getAppFilters,
  getAppSettings,
  toDisplayTemp,
  getTempSymbol,
} from "../services/appState";

function Forecast() {
  const filters = getAppFilters();
  const settings = getAppSettings();

  const [data, setData] = useState([]);
  const [selectedCity, setSelectedCity] = useState(filters.selectedCity);
  const [startDate, setStartDate] = useState(filters.startDate);
  const [endDate, setEndDate] = useState(filters.endDate);
  const [temperatureUnit, setTemperatureUnit] = useState(
    settings.temperatureUnit
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const syncAll = () => {
      const f = getAppFilters();
      const s = getAppSettings();
      setSelectedCity(f.selectedCity);
      setStartDate(f.startDate);
      setEndDate(f.endDate);
      setTemperatureUnit(s.temperatureUnit);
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
    async function fetchData() {
      if (!selectedCity) {
        setData([]);
        setLoading(false);
        setError("");
        return;
      }

      try {
        setLoading(true);
        setError("");

        const result = await getMonthlyWeather(selectedCity, startDate, endDate);

        if (!Array.isArray(result) || result.length === 0) {
          setError("No forecast data found");
          setData([]);
          return;
        }

        setData(result);
      } catch (err) {
        setError(err.message || "Failed to load forecast");
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [selectedCity, startDate, endDate]);

  return (
    <>
      <Header title="Forecast" />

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

        {loading && (
          <section className="card">
            <p style={{ textAlign: "center" }}>Loading forecast...</p>
          </section>
        )}

        {error && !loading && (
          <section className="card">
            <p>{error}</p>
          </section>
        )}

        {!loading && !error && data.length > 0 && (
          <section className="card">
            <h3 className="section-title">Monthly Forecast</h3>

            {data.map((item, index) => (
              <div
                key={index}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "10px 0",
                  borderBottom:
                    index !== data.length - 1 ? "1px solid #eee" : "none",
                }}
              >
                <span>{item.month}</span>
                <strong>
                  {toDisplayTemp(item.tavg, temperatureUnit)}
                  {getTempSymbol(temperatureUnit)}
                </strong>
              </div>
            ))}
          </section>
        )}
      </main>

      <BottomNav />
    </>
  );
}

export default Forecast;