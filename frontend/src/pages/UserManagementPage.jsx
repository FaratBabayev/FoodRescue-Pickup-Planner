
import { useUser } from "../context/UserContext";

function UserManagementPage() {
  const {
    users,
    activeUser,
    activeUserId,
    activeUserDetails,
    selectUser,
    switching,
    error,
  } = useUser();

  const roles =
    activeUserDetails?.roles ||
    activeUser?.roles ||
    [];

  return (
    <section className="page-section">
      <div className="page-heading">
        <p className="eyebrow">M01 · User Management</p>
        <h1>Manage demo users</h1>
        <p>
          Select a demo user to switch between consumer and provider
          functionality.
        </p>
      </div>

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}

      <div className="user-panel">
        <h2>Available users</h2>

        {users.length === 0 ? (
          <p>No users available.</p>
        ) : (
          <div className="user-list">
            {users.map((user) => (
              <div className="user-card" key={user.id}>
                <div>
                  <h3>{user.name || user.fullName || user.id}</h3>
                  <p>{user.id}</p>
                </div>

                <button
                  type="button"
                  disabled={
                    switching || activeUserId === user.id
                  }
                  onClick={() => selectUser(user.id)}
                  className={
                    activeUserId === user.id
                      ? "secondary-button"
                      : "primary-button"
                  }
                >
                  {activeUserId === user.id
                    ? "Active user"
                    : "Select user"}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {activeUser && (
        <div className="user-panel">
          <h2>Selected user details</h2>

          <p>
            <strong>Name:</strong>{" "}
            {activeUser.name || activeUser.fullName || "Unknown"}
          </p>

          <p>
            <strong>ID:</strong> {activeUserId}
          </p>

          <p>
            <strong>Roles:</strong>{" "}
            {Array.isArray(roles) ? roles.join(", ") : "Not available"}
          </p>

          <p className="helper-text">
            Protected API requests will use this user's ID
            in the X-User-Id header.
          </p>
        </div>
      )}
    </section>
  );
}

export default UserManagementPage;
