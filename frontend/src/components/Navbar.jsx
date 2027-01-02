import { NavLink } from "react-router-dom";
import { useUser } from "../context/UserContext";

function Navbar() {
  const {
    users,
    activeUserId,
    selectUser,
    switching,
  } = useUser();

  return (
    <header className="navbar">
      <NavLink to="/" className="brand">
        FoodRescue
      </NavLink>

      <nav className="nav-links">
        <NavLink to="/">Home</NavLink>
        <NavLink to="/discover">Discover</NavLink>
        <NavLink to="/my-listings">My Listings</NavLink>
        <NavLink to="/favourites">Favourites</NavLink>
        <NavLink to="/users">User Management</NavLink>
      </nav>

      <div className="user-switcher">
        <label htmlFor="active-user">Active user</label>

        <select
          id="active-user"
          value={activeUserId}
          disabled={switching}
          onChange={(event) => selectUser(event.target.value)}
        >
          {users.map((user) => (
            <option key={user.id} value={user.id}>
              {user.name || user.fullName || user.id}
            </option>
          ))}
        </select>

        {switching && <span>Switching...</span>}
      </div>
    </header>
  );
}

export default Navbar;