
import { Outlet } from "react-router-dom";

import Navbar from "./Navbar";
import { useUser } from "../context/UserContext";

function Layout() {
  const { error } = useUser();

  return (
    <div className="app-shell">
      <Navbar />

      {error && (
        <div className="error-message" role="alert">
          {error}
        </div>
      )}

      <main className="main-content">
        <Outlet />
      </main>

      <footer className="app-footer">
        FoodRescue Pickup Planner · ADA University
      </footer>
    </div>
  );
}

export default Layout;
