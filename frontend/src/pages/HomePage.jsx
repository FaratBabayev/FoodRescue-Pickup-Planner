
import { Link } from "react-router-dom";
import { useUser } from "../context/UserContext";

function HomePage() {
  const {
    activeUser,
    activeUserId,
    activeUserDetails,
    loading,
    switching,
    error,
  } = useUser();

  if (loading) {
    return <p className="page-message">Loading users...</p>;
  }

  if (error && !activeUser) {
    return (
      <div className="error-message">
        <h2>Backend connection problem</h2>
        <p>{error}</p>
        <p>Make sure the FoodRescue backend is running on port 3001.</p>
      </div>
    );
  }

  const roles =
    activeUserDetails?.roles ||
    activeUser?.roles ||
    [];

  return (
    <section className="hero">
      <p className="eyebrow">ADA University · Project 2</p>

      <h1>Welcome to FoodRescue</h1>

      <p className="hero-description">
        Discover surplus food packages, reserve them,
        and collect them at convenient pickup times.
      </p>

      <div className="user-summary">
        <h2>Current demo user</h2>

        <p>
          <strong>Name:</strong>{" "}
          {activeUser?.name || activeUser?.fullName || "Unknown"}
        </p>

        <p>
          <strong>User ID:</strong> {activeUserId}
        </p>

        <p>
          <strong>Roles:</strong>{" "}
          {Array.isArray(roles) ? roles.join(", ") : "See user details"}
        </p>

        {switching && <p>Updating active user...</p>}
      </div>

      <Link to="/users" className="primary-button">
        Manage demo users
      </Link>
    </section>
  );
}

export default HomePage;
