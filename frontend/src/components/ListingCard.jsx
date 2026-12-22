import { Link } from "react-router-dom";
import { money, discount, imageUrl } from "../utils/format";

function ListingCard({ listing }) {
  return (
    <li className="listing-card">
      <img src={imageUrl(listing.images[0])} alt="" />
      <h3><Link to={`/listings/${listing.id}`}>{listing.title}</Link></h3>
      <p>
        <strong>{money(listing.price)}</strong>{" "}
        <s>{money(listing.attributes.originalPrice)}</s> (-{discount(listing)}%)
      </p>
      <p>{listing.requestable ? `${listing.availableQuantity} available` : "Not available"}</p>
      {/* Member C: <FavouriteButton listingId={listing.id} /> */}
    </li>
  );
}

export default ListingCard;
