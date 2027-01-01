import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api/api";
import { useUser } from "../context/UserContext";
import LoadingState from "../components/LoadingState";
import ErrorState from "../components/ErrorState";
import EmptyState from "../components/EmptyState";
import ProviderListingCard from "../components/ProviderListingCard";

const STATUSES = ["active", "inactive", "archived"];

async function fetchAllListingsForStatus(userId, status) {
  const first = await apiRequest(
    `/listings?providerId=${encodeURIComponent(userId)}&status=${status}&limit=100&page=1`,
    { userId }
  );
  if (!Array.isArray(first.data)) throw new Error("Unexpected listings response from backend.");
  const rows = [...first.data];
  const totalPages = first.pagination?.totalPages ?? 1;

  for (let page = 2; page <= totalPages; page += 1) {
    const next = await apiRequest(
      `/listings?providerId=${encodeURIComponent(userId)}&status=${status}&limit=100&page=${page}`,
      { userId }
    );
    rows.push(...next.data);
  }
  return rows;
}

function ProviderListingsPage() {
  const { activeUserId, activeUser, activeUserDetails, loading: userLoading, switching } = useUser();
  const roles = activeUserDetails?.roles || activeUser?.roles || [];
  const isProvider = roles.includes("provider");

  const [listings, setListings] = useState([]);
  const [availabilityByListing, setAvailabilityByListing] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  const loadListings = useCallback(async (ignoreCheck = () => false) => {
    if (!activeUserId || !isProvider) return;
    try {
      setLoading(true);
      setError("");
      const groups = await Promise.all(STATUSES.map((status) => fetchAllListingsForStatus(activeUserId, status)));
      const allListings = groups.flat();
      if (ignoreCheck()) return;
      setListings(allListings);

      const availabilityEntries = await Promise.all(
        allListings.map(async (listing) => {
          try {
            const result = await apiRequest(`/listings/${listing.id}/availability`, { userId: activeUserId });
            return [listing.id, Array.isArray(result.data) ? result.data : []];
          } catch {
            return [listing.id, []];
          }
        })
      );
      if (!ignoreCheck()) setAvailabilityByListing(Object.fromEntries(availabilityEntries));
    } catch (err) {
      if (!ignoreCheck()) setError(err.message);
    } finally {
      if (!ignoreCheck()) setLoading(false);
    }
  }, [activeUserId, isProvider]);

  useEffect(() => {
    if (userLoading || switching) return undefined;
    let ignore = false;
    loadListings(() => ignore);
    return () => { ignore = true; };
  }, [loadListings, userLoading, switching, attempt]);

  if (userLoading || switching) return <LoadingState message="Loading user..." />;
  if (!activeUserId) return <p>Please select a user first.</p>;
  if (!isProvider) {
    return <EmptyState title="Provider account required" message="Switch to a business/provider account to manage food listings." />;
  }
  if (loading) return <LoadingState message="Loading your listings..." />;
  if (error) return <ErrorState message={error} onRetry={() => setAttempt((value) => value + 1)} />;

  return (
    <section className="page-section">
      <div className="page-heading page-heading-row">
        <div>
          <p className="eyebrow">M05 · Provider management</p>
          <h1>My Listings</h1>
          <p>Manage your food listings, their status and pickup availability.</p>
        </div>
        <Link to="/my-listings/new" className="button button-primary">Create new listing</Link>
      </div>

      <div className="listing-count-row">
        <p>{listings.length} listing{listings.length === 1 ? "" : "s"} across all statuses</p>
        <button className="button button-secondary" type="button" onClick={() => setAttempt((value) => value + 1)}>Refresh</button>
      </div>

      {listings.length === 0 ? (
        <EmptyState title="No listings yet" message="You haven't created any food listings." action={<Link className="button button-primary" to="/my-listings/new">Create your first listing</Link>} />
      ) : (
        <ul className="provider-listing-grid">
          {listings.map((listing) => (
            <ProviderListingCard
              key={listing.id}
              listing={listing}
              availability={availabilityByListing[listing.id] || []}
              userId={activeUserId}
              onUpdated={() => setAttempt((value) => value + 1)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

export default ProviderListingsPage;
