import { Link } from "react-router-dom";
import { useUser } from "../context/UserContext";
import { useFavourites } from "../context/FavouritesContext";
import { useFetch } from "../hooks/useFetch";
import ListingCard from "../components/ListingCard";
import FavouriteButton from "../components/FavouriteButton";

function SavedListing({ listingId }) {
  const { result, loading, error, retry } = useFetch(`/listings/${encodeURIComponent(listingId)}`);

  if (loading) {
    return <li>Loading listing...</li>;
  }

  if (error) {
    return (
      <li className="listing-card">
        <p role="alert">Could not load listing {listingId}: {error}</p>
        <button type="button" onClick={retry}>Try again</button>
        <FavouriteButton listingId={listingId} />
      </li>
    );
  }

  return <ListingCard listing={result.data} />;
}

function FavouritesPage() {
  const { activeUserId, loading, switching } = useUser();
  const { favourites } = useFavourites();

  if (loading || switching) {
    return <p>Loading favourites...</p>;
  }

  if (!activeUserId) {
    return <p>Select a user to view favourites.</p>;
  }

  return (
    <section className="listings">
      <h1>My favourites</h1>
      {favourites.length === 0 ? (
        <div>
          <p>You have no saved food packages.</p>
          <Link to="/discover">Discover food packages</Link>
        </div>
      ) : (
        <ul className="listing-grid">
          {favourites.map(id => <SavedListing key={id} listingId={id} />)}
        </ul>
      )}
    </section>
  );
}

export default FavouritesPage;