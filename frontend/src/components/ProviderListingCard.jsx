import { useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api/api";
import { money, discount, imageUrl, dateTime } from "../utils/format";

function ProviderListingCard({ listing, availability = [], userId, onUpdated }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const originalPrice = listing.attributes?.originalPrice ?? listing.price;
  const firstImage = listing.images?.[0];

  async function changeStatus(status) {
    try {
      setBusy(true);
      setError("");
      await apiRequest(`/listings/${listing.id}`, {
        method: "PATCH",
        userId,
        body: { status },
      });
      onUpdated();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function archiveListing() {
    const confirmed = window.confirm(
      `Archive "${listing.title}"? Archived listings remain in your history and cannot be reactivated.`
    );
    if (!confirmed) return;

    try {
      setBusy(true);
      setError("");
      await apiRequest(`/listings/${listing.id}`, {
        method: "DELETE",
        userId,
      });
      onUpdated();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="provider-listing-card">
      {firstImage ? (
        <img className="provider-listing-image" src={imageUrl(firstImage)} alt={listing.title} />
      ) : (
        <div className="provider-listing-placeholder">Food listing</div>
      )}

      <div className="provider-listing-content">
        <div className="provider-card-heading">
          <h2><Link to={`/listings/${listing.id}`}>{listing.title}</Link></h2>
          <span className={`status-pill status-${listing.status}`}>{listing.status}</span>
        </div>

        <p className="listing-price">
          <strong>{money(listing.price)}</strong>{" "}
          <s>{money(originalPrice)}</s>
          {originalPrice > listing.price && <span> ({discount(listing)}% off)</span>}
        </p>
        <p className="muted-text">Quantity: {listing.quantity} · Available now: {listing.availableQuantity ?? 0}</p>

        <div className="availability-summary">
          <strong>Pickup availability</strong>
          {availability.length === 0 ? (
            <p>No pickup window has been created.</p>
          ) : (
            availability.map((period) => (
              <p key={period.id}>
                <span className={`status-pill status-${period.status}`}>{period.status}</span>{" "}
                {dateTime(period.startAt)} – {dateTime(period.endAt)} · {period.availableQuantity} available
                {period.expired ? " · Expired" : ""}
              </p>
            ))
          )}
        </div>

        {error && <p className="form-error" role="alert">{error}</p>}

        <div className="card-actions">
          {listing.status !== "archived" && (
            <Link className="button button-secondary" to={`/my-listings/${listing.id}/edit`}>
              Edit listing & availability
            </Link>
          )}
          {listing.status === "active" && (
            <button className="button button-secondary" type="button" disabled={busy} onClick={() => changeStatus("inactive")}>
              Deactivate
            </button>
          )}
          {listing.status === "inactive" && (
            <button className="button button-primary" type="button" disabled={busy} onClick={() => changeStatus("active")}>
              Activate
            </button>
          )}
          {listing.status !== "archived" && (
            <button className="button button-danger" type="button" disabled={busy} onClick={archiveListing}>
              Archive
            </button>
          )}
        </div>
        {busy && <p className="muted-text" role="status">Saving changes...</p>}
      </div>
    </li>
  );
}

export default ProviderListingCard;
