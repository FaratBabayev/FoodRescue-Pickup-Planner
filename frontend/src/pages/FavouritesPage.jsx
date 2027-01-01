
import { Link } from "react-router-dom";
import { useUser } from "../context/UserContext";
import { useFavourites } from "../context/FavouritesContext";
import { useFetch } from "../hooks/useFetch";
import ListingCard from "../components/ListingCard";
import LoadingState from "../components/LoadingState";
import ErrorState from "../components/ErrorState";
import EmptyState from "../components/EmptyState";

function SavedListing({ listingId }) {
  const {
    result,
    loading,
    error,
    retry
  } = useFetch(`/listings/${encodeURIComponent(listingId)}`);

  if (loading) {
    return (
      <li>
        <LoadingState message="Loading saved listing..." />
      </li>
    );
  }

  if (error) {
    return (
      <li className="listing-card">
        <ErrorState
          message={`Could not load listing ${listingId}: ${error}`}
          onRetry={retry}
        />
      </li>
    );
  }

  // Successfully loaded: display the actual listing.
  const listing = result?.data;

  if (!listing) {
    return (
      <li className="listing-card">
        <ErrorState message="Listing information is unavailable." />
      </li>
    );
  }

  return <ListingCard listing={listing} />;
}

function FavouritesPage() {
  const { activeUserId, loading, switching } = useUser();
  const { favourites } = useFavourites();

  if (loading || switching) {
    return <LoadingState message="Loading favourites..." />;
  }

  if (!activeUserId) {
    return <p>Select a user to view favourites.</p>;
  }

  return (
    <section className="listings">
      <h1>My favourites</h1>

      {favourites.length === 0 ? (
        <EmptyState
          title="No favourites yet"
          message="Save food packages to find them here later."
          action={
            <Link to="/discover">
              Discover food packages
            </Link>
          }
        />
      ) : (
        <ul className="listing-grid">
          {favourites.map(id => (
            <SavedListing key={id} listingId={id} />
          ))}
        </ul>
      )}
    </section>
  );
}

export default FavouritesPage;
