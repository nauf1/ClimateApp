import { BrowserRouter, Routes, Route } from "react-router-dom";

import Home from "./pages/Home";
import Forecast from "./pages/Forecast";
import Alerts from "./pages/Alerts";
import Settings from "./pages/Settings";
import Map from "./pages/Map";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/forecast" element={<Forecast />} />
        <Route path="/alerts" element={<Alerts />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/map" element={<Map />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;