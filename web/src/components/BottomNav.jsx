import { Link, useLocation } from "react-router-dom";
import { House, CloudSun, Bell, Settings, MapPinned } from "lucide-react";
import "../styles/BottomNav.css";

function BottomNav() {
  const location = useLocation();

  const navItems = [
    { path: "/", label: "Home", icon: House },
    { path: "/forecast", label: "Forecast", icon: CloudSun },
    { path: "/alerts", label: "Alerts", icon: Bell },
    { path: "/map", label: "Map", icon: MapPinned },
    { path: "/settings", label: "Settings", icon: Settings },
  ];

  return (
    <nav className="bottom-nav">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = location.pathname === item.path;

        return (
          <Link
            key={item.path}
            to={item.path}
            className={`nav-item ${isActive ? "active" : ""}`}
          >
            <Icon size={18} strokeWidth={2.2} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export default BottomNav;