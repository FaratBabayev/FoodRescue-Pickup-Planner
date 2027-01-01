import { Link } from "react-router-dom";
import { money, discount, imageUrl } from "../utils/format";
import FavouriteButton from "./FavouriteButton";

function ListingCard({ listing }) {
  let availability = `${listing.availableQuantity} available`;

  if (listing.status === "archived") {
    availability = "Archived";
  } else if (listing.status === "inactive") {
    availability = "Inactive";
  } else if (listing.expired) {
    availability = "Pickup window expired";
  } else if (!listing.requestable) {
    availability = "Sold out or unavailable";
  }

  return (
    <li className="listing-card">
      <img src={imageUrl(listing.images[0])} alt="" />
      <h3><Link to={`/listings/${listing.id}`}>{listing.title}</Link></h3>
      <p>
        <strong>{money(listing.price)}</strong>{" "}
        <s>{money(listing.attributes.originalPrice)}</s> (-{discount(listing)}%)
      </p>
      <p>{availability}</p>
      <FavouriteButton listingId={listing.id} />
    </li>
  );
}

export default ListingCard;