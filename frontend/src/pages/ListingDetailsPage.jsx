import { Link, useParams } from "react-router-dom";
import { useFetch } from "../hooks/useFetch";
import { useUser } from "../context/UserContext";
import { money, discount, imageUrl, dateTime } from "../utils/format";
import FavouriteButton from "../components/FavouriteButton";

function Reviews({ listingId }) {
  // 100 is the API's page limit; enough for one batch's reviews.
  const { result, loading, error } = useFetch(`/reviews?listingId=${listingId}&limit=100`);
  if (loading) return <p>Loading reviews...</p>;
  if (error) return <p role="alert">{error}</p>;
  const reviews = result.data;
  if (!reviews.length) return <p>No reviews yet.</p>;
  const average = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
  return (
    <>
      <p>Average {average.toFixed(1)} / 5 ({result.pagination.totalItems} reviews)</p>
      <ul>{reviews.map((r) => <li key={r.id}>{r.rating}/5: {r.comment}</li>)}</ul>
    </>
  );
}

function Provider({ id }) {
  const { result } = useFetch(`/users/${id}`);
  const user = result?.data;
  return <p>Provider: {user ? user.attributes.businessName || user.name : "..."}</p>;
}

function ListingDetailsPage() {
  const { id } = useParams();
  const { activeUser } = useUser();
  const listing = useFetch(`/listings/${encodeURIComponent(id)}`);
  const periods = useFetch(`/listings/${encodeURIComponent(id)}/availability`);

  if (listing.loading) return <p role="status">Loading listing...</p>;
  if (listing.error) {
    return (
      <p role="alert">
        {listing.error} <button onClick={listing.retry}>Try again</button> <Link to="/discover">Back to discovery</Link>
      </p>
    );
  }

  const item = listing.result.data;
  const { originalPrice, dietaryTags = [], allergens = [], pickupLocation } = item.attributes;
  let blocked = "";
  if (item.status !== "active") blocked = `This listing is ${item.status}.`;
  else if (item.expired) blocked = "The pickup window has expired.";
  else if (!item.requestable) blocked = "This package is sold out or unavailable.";
  else if (activeUser?.id === item.providerId) blocked = "This is your own listing.";
  else if (!activeUser?.roles?.includes("consumer")) blocked = "Switch to a customer account to reserve.";

  return (
    <article className="listings">
      <Link to="/discover">Back to discovery</Link>
      <h1>{item.title}</h1>
      <FavouriteButton listingId={item.id} />
      {item.images.map((src) => <img key={src} className="detail-image" src={imageUrl(src)} alt={item.title} />)}
      <p>{item.description}</p>
      <Provider id={item.providerId} />
      <p><strong>{money(item.price)}</strong> <s>{money(originalPrice)}</s> (-{discount(item)}%)</p>
      <p>Available: {item.availableQuantity}</p>
      <p>Dietary: {dietaryTags.join(", ") || "none listed"}</p>
      <p>Allergens: {allergens.join(", ") || "none listed"}</p>
      <p>Pickup location: {pickupLocation}</p>

      <h2>Pickup window</h2>
      {periods.loading && <p>Loading pickup window...</p>}
      {periods.error && <p role="alert">{periods.error}</p>}
      <ul>
        {periods.result?.data.map((p) => <li key={p.id}>{dateTime(p.startAt)} to {dateTime(p.endAt)}</li>)}
      </ul>

      {blocked && <p>{blocked}</p>}
      {/* M06 (week 2) replaces this button with the request form. */}
      <button disabled={Boolean(blocked)}>Reserve</button>

      <h2>Reviews</h2>
      <Reviews listingId={item.id} />
    </article>
  );
}

export default ListingDetailsPage;