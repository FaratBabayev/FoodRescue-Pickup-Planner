
import { BrowserRouter, Routes, Route } from "react-router-dom";

import { UserProvider } from "./context/UserContext";
import Layout from "./components/Layout";

import HomePage from "./pages/HomePage";
import UserManagementPage from "./pages/UserManagementPage";
import NotFoundPage from "./pages/NotFoundPage";
import DiscoveryPage from "./pages/DiscoveryPage";
import ListingDetailsPage from "./pages/ListingDetailsPage";

function App() {
  return (
    <BrowserRouter>
      <UserProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/users" element={<UserManagementPage />} />
            <Route path="/discover" element={<DiscoveryPage />} />
            <Route path="/listings/:id" element={<ListingDetailsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </UserProvider>
    </BrowserRouter>
  );
}

export default App;