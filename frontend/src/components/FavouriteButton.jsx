import { useState } from "react";
import { useUser } from "../context/UserContext";
import { useFavourites } from "../context/FavouritesContext";

function FavouriteButton({ listingId }) {
  const { activeUserId, switching } = useUser();
  const { isFavourite, toggleFavourite } = useFavourites();
  const [error, setError] = useState("");
  const saved = isFavourite(listingId);

  function handleClick() {
    try {
      toggleFavourite(listingId);
      setError("");
    } catch {
      setError("Could not save favourites.");
    }
  }

  return (
    <div>
      <button type="button" disabled={!activeUserId || switching} onClick={handleClick}>
        {saved ? "Remove from favourites" : "Add to favourites"}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

export default FavouriteButton;