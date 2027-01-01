import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import { getUsers, getCurrentUser } from "../api/api";

const UserContext = createContext(null);
export function UserProvider({ children }) {
  const [users, setUsers] = useState([]);
  const [activeUserId, setActiveUserId] = useState("");
  const [activeUserDetails, setActiveUserDetails] = useState(null);

  const [loading, setLoading] = useState(true);
  const [switching, setSwitching] = useState(false);
  const [error, setError] = useState("");

  const selectUser = useCallback(async (userId) => {
    if (!userId) return;

    setSwitching(true);
    setError("");

    try {
      const userDetails = await getCurrentUser(userId);

      setActiveUserId(userId);
      setActiveUserDetails(userDetails);
      localStorage.setItem("food-rescue:active-user", userId);
    } catch (err) {
      setError(err.message);
    } finally {
      setSwitching(false);
    }
  }, []);

  useEffect(() => {
    async function initializeUsers() {
      try {
        setLoading(true);
        setError("");

        const userList = await getUsers();

        if (!Array.isArray(userList)) {
          throw new Error("Unexpected users response from backend.");
        }

        setUsers(userList);

        if (userList.length === 0) {
          throw new Error("No demo users were returned by the backend.");
        }

        const savedUserId = localStorage.getItem("food-rescue:active-user");

      const selectedUser =
        userList.find((user) => user.id === savedUserId) ||
        userList.find((user) => user.id === "usr-021") ||
        userList[0];

      await selectUser(selectedUser.id);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    initializeUsers();
  }, [selectUser]);

  const activeUser = users.find(
    (user) => user.id === activeUserId
  ) || null;

  return (
    <UserContext.Provider
      value={{
        users,
        activeUser,
        activeUserId,
        activeUserDetails,
        loading,
        switching,
        error,
        selectUser,
      }}
    >
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);

  if (!context) {
    throw new Error("useUser must be used inside UserProvider.");
  }

  return context;
}
