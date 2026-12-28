import { createContext, useContext, useState } from "react";
import { useUser } from "./UserContext";
import { loadFavourites, saveFavourites } from "../utils/favouritesStorage";

const FavouritesContext = createContext(null);

export function FavouritesProvider({ children }) {
  const { activeUserId } = useUser();
  const [favouritesByUser, setFavouritesByUser] = useState({});

  const favourites = favouritesByUser[activeUserId] || loadFavourites(activeUserId);

  function updateFavourites(newFavourites) {
    if (!activeUserId) return;

    saveFavourites(activeUserId, newFavourites);
    setFavouritesByUser(previous => ({
      ...previous,
      [activeUserId]: newFavourites
    }));
  }

  function isFavourite(listingId) {
    return favourites.includes(listingId);
  }

  function addFavourite(listingId) {
    if (!isFavourite(listingId)) {
      updateFavourites([...favourites, listingId]);
    }
  }

  function removeFavourite(listingId) {
    const newFavourites = favourites.filter(id => id !== listingId);
    updateFavourites(newFavourites);
  }

  function toggleFavourite(listingId) {
    if (isFavourite(listingId)) {
      removeFavourite(listingId);
    } else {
      addFavourite(listingId);
    }
  }

  return (
    <FavouritesContext.Provider value={{
      favourites,
      isFavourite,
      addFavourite,
      removeFavourite,
      toggleFavourite
    }}>
      {children}
    </FavouritesContext.Provider>
  );
}

export function useFavourites() {
  const context = useContext(FavouritesContext);
  if (!context) {
    throw new Error("useFavourites must be used inside FavouritesProvider.");
  }
  return context;
}