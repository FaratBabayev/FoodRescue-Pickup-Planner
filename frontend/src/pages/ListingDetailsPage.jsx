import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiRequest } from "../api/api";
import { useFetch } from "../hooks/useFetch";
import { useUser } from "../context/UserContext";
import { money, discount, imageUrl, dateTime } from "../utils/format";
import FavouriteButton from "../components/FavouriteButton";

function Reviews({ listingId }) {
  const { result, loading, error } = useFetch(`/reviews?listingId=${listingId}&limit=100`);
  if (loading) return <p>Loading reviews...</p>;
  if (error) return <p role="alert">{error}</p>;
  const reviews = result.data;
  if (!reviews.length) return <p>No reviews yet.</p>;
  const average = reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;
  return (
    <>
      <p>Average {average.toFixed(1)} / 5 ({result.pagination.totalItems} reviews)</p>
      <ul>{reviews.map((review) => <li key={review.id}>{review.rating}/5: {review.comment}</li>)}</ul>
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
  const [quantity, setQuantity] = useState("1");
  const [pickupNote, setPickupNote] = useState("");
  const [availabilityId, setAvailabilityId] = useState("");
  const [availabilityCheck, setAvailabilityCheck] = useState({ key: "", loading: false, result: null, error: "" });
  const [showSummary, setShowSummary] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submitLock = useRef(false);
  const [submitError, setSubmitError] = useState("");
  const [createdTransaction, setCreatedTransaction] = useState(null);

  const item = listing.result?.data;
  const pickupPeriods = useMemo(
    () => (periods.result?.data ?? []).filter((period) => period.status === "active" && !period.expired),
    [periods.result]
  );
  const selectedPeriod = pickupPeriods.find((period) => period.id === availabilityId) ?? pickupPeriods[0];
  const quantityNumber = Number(quantity);
  const quantityValid = Number.isInteger(quantityNumber) && quantityNumber >= 1 && quantityNumber <= 999;
  const checkKey = `${id}|${selectedPeriod?.id ?? ""}|${quantity}`;

  useEffect(() => {
    if (!selectedPeriod) return;
    if (availabilityId !== selectedPeriod.id) setAvailabilityId(selectedPeriod.id);
  }, [selectedPeriod, availabilityId]);

  useEffect(() => {
    if (!item || !selectedPeriod || !quantityValid) {
      setAvailabilityCheck({ key: checkKey, loading: false, result: null, error: "" });
      return undefined;
    }
    let ignore = false;
    setAvailabilityCheck({ key: checkKey, loading: true, result: null, error: "" });
    apiRequest(`/listings/${encodeURIComponent(id)}/availability/check?quantity=${quantityNumber}&availabilityId=${encodeURIComponent(selectedPeriod.id)}`)
      .then((result) => {
        if (!ignore) setAvailabilityCheck({ key: checkKey, loading: false, result: result.data, error: "" });
      })
      .catch((error) => {
        if (!ignore) setAvailabilityCheck({ key: checkKey, loading: false, result: null, error: error.message });
      });
    return () => { ignore = true; };
  }, [id, item, selectedPeriod, quantityNumber, quantityValid, checkKey]);

  if (listing.loading) return <p role="status">Loading listing...</p>;
  if (listing.error) {
    return (
      <p role="alert">
        {listing.error} <button onClick={listing.retry}>Try again</button> <Link to="/discover">Back to discovery</Link>
      </p>
    );
  }

  const { originalPrice, dietaryTags = [], allergens = [], pickupLocation } = item.attributes;
  let blocked = "";
  if (item.status !== "active") blocked = `This listing is ${item.status}.`;
  else if (item.expired) blocked = "The pickup window has expired.";
  else if (!item.requestable) blocked = "This package is sold out or unavailable.";
  else if (activeUser?.id === item.providerId) blocked = "This is your own listing.";
  else if (!activeUser?.roles?.includes("consumer")) blocked = "Switch to a customer account to reserve.";

  const estimate = quantityValid ? item.price * quantityNumber : 0;
  const currentCheck = availabilityCheck.key === checkKey ? availabilityCheck : null;
  const canReviewSummary = !blocked && selectedPeriod && quantityValid && currentCheck?.result?.available && !currentCheck.loading;

  async function submitRequest() {
    if (submitting || submitLock.current || !canReviewSummary) return;
    submitLock.current = true;
    setSubmitting(true);
    setSubmitError("");
    try {
      const result = await apiRequest("/transactions", {
        method: "POST",
        userId: activeUser.id,
        body: {
          listingId: item.id,
          availabilityId: selectedPeriod.id,
          quantity: quantityNumber,
          requestDetails: pickupNote.trim() ? { pickupNote: pickupNote.trim() } : {},
        },
      });
      setCreatedTransaction(result.data);
      setShowSummary(false);
    } catch (error) {
      setSubmitError(error.message || "Your request could not be submitted. Please try again.");
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  }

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
      {periods.error && <p role="alert">{periods.error} <button onClick={periods.retry}>Try again</button></p>}
      {pickupPeriods.length > 0 && (
        <ul>{pickupPeriods.map((period) => (
          <li key={period.id}>
            {dateTime(period.startAt)} to {dateTime(period.endAt)}
            {period.availableQuantity !== undefined ? ` · ${period.availableQuantity} available` : ""}
          </li>
        ))}</ul>
      )}

      <section className="request-panel" aria-labelledby="request-heading">
        <h2 id="request-heading">Reserve this package</h2>
        {blocked && <p className="form-notice">{blocked}</p>}
        {!blocked && !periods.loading && !periods.error && pickupPeriods.length === 0 && (
          <p className="form-notice">There is no active pickup window available for this listing.</p>
        )}
        {createdTransaction ? (
          <div className="form-success" role="status">
            <h3>Request submitted successfully!</h3>
            <p>Your request is pending provider confirmation.</p>
            <p>Reference: <strong>{createdTransaction.id}</strong></p>
            <p>Quantity: {createdTransaction.quantity}</p>
            <p>Confirmed total: <strong>{money(createdTransaction.totalPrice)}</strong></p>
            <Link className="button button-primary" to="/discover">Continue discovering</Link>
          </div>
        ) : !blocked && pickupPeriods.length > 0 && (
          <>
            <div className="form-grid-two">
              <div className="form-group">
                <label htmlFor="request-quantity">Quantity</label>
                <input id="request-quantity" type="number" min="1" max="999" step="1" value={quantity}
                  onChange={(event) => { setQuantity(event.target.value); setShowSummary(false); }} />
                <small>Choose how many packages you want to reserve.</small>
              </div>
              <div className="form-group">
                <label htmlFor="pickup-note">Pickup note <span className="optional">(optional)</span></label>
                <input id="pickup-note" type="text" maxLength="500" value={pickupNote}
                  onChange={(event) => { setPickupNote(event.target.value); setShowSummary(false); }}
                  placeholder="For example, I will arrive around 5 PM" />
              </div>
            </div>
            <div className="request-estimate">
              <p>Estimated unit price: <strong>{money(item.price)}</strong></p>
              <p>Estimated quantity: <strong>{quantityValid ? quantityNumber : "—"}</strong></p>
              <p className="request-total">Estimated total: <strong>{quantityValid ? money(estimate) : "Enter a valid quantity"}</strong></p>
              <small>The final price is calculated and locked by the server when your request is created.</small>
            </div>
            {quantity !== "" && !quantityValid && <p className="form-error" role="alert">Enter a whole quantity between 1 and 999.</p>}
            {currentCheck?.loading && <p role="status">Checking available stock...</p>}
            {currentCheck?.error && <p className="form-error" role="alert">Could not check availability: {currentCheck.error}</p>}
            {currentCheck?.result && !currentCheck.result.available && (
              <p className="form-error" role="alert">Not enough stock. You requested {currentCheck.result.requestedQuantity}; currently available: {currentCheck.result.availableQuantity}.</p>
            )}
            {currentCheck?.result?.available && <p className="availability-ok" role="status">Stock is available for this quantity.</p>}
            {submitError && <p className="form-error" role="alert">{submitError}</p>}
            {!showSummary ? (
              <button className="button button-primary" type="button" disabled={!canReviewSummary || submitting}
                onClick={() => { setSubmitError(""); setShowSummary(true); }}>
                Review request
              </button>
            ) : (
              <div className="request-summary">
                <h3>Review your request</h3>
                <p><strong>Package:</strong> {item.title}</p>
                <p><strong>Pickup:</strong> {dateTime(selectedPeriod.startAt)} to {dateTime(selectedPeriod.endAt)}</p>
                <p><strong>Location:</strong> {pickupLocation}</p>
                <p><strong>Quantity:</strong> {quantityNumber}</p>
                <p><strong>Pickup note:</strong> {pickupNote.trim() || "No note"}</p>
                <p><strong>Estimated total:</strong> {money(estimate)}</p>
                <p className="helper-text">The backend will re-check stock and return the authoritative locked price.</p>
                <div className="form-actions">
                  <button className="button button-primary" type="button" disabled={submitting || !canReviewSummary} onClick={submitRequest}>
                    {submitting ? "Submitting..." : "Confirm and submit request"}
                  </button>
                  <button className="button button-secondary" type="button" disabled={submitting} onClick={() => setShowSummary(false)}>Edit request</button>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      <h2>Reviews</h2>
      <Reviews listingId={item.id} />
    </article>
  );
}

export default ListingDetailsPage;
