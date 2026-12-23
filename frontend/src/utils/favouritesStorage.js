function getStorageKey(userId) {
  return `food-rescue:favourites:${userId}`;
}

function removeDuplicates(favourites) {
  const uniqueFavourites = [];

  for (const id of favourites) {
    if (typeof id === "string" && !uniqueFavourites.includes(id)) {
      uniqueFavourites.push(id);
    }
  }
  return uniqueFavourites;
}

export function loadFavourites(userId) {
  if (!userId) return [];

  try {
    const savedFavourites = localStorage.getItem(getStorageKey(userId));
    if (!savedFavourites) return [];

    const favourites = JSON.parse(savedFavourites);
    if (!Array.isArray(favourites)) return [];

    return removeDuplicates(favourites);
  } catch {
    return [];
  }
}

export function saveFavourites(userId, favourites) {
  if (!userId) return;

  const uniqueFavourites = removeDuplicates(favourites);
  localStorage.setItem(getStorageKey(userId), JSON.stringify(uniqueFavourites));
}