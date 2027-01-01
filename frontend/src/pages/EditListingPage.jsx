import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest } from "../api/api";
import { useUser } from "../context/UserContext";
import { dateTime } from "../utils/format";
import LoadingState from "../components/LoadingState";
import ErrorState from "../components/ErrorState";

const splitList = (value) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

function isValidImage(value) {
  if (value.startsWith("/")) {
    return true;
  }

  try {
    const url = new URL(value);

    return (
      url.protocol === "http:" ||
      url.protocol === "https:"
    );
  } catch {
    return false;
  }
}
const toLocalDateTime = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
};

function EditListingPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { activeUserId, activeUser, activeUserDetails, loading: userLoading, switching } = useUser();
  const roles = activeUserDetails?.roles || activeUser?.roles || [];
  const isProvider = roles.includes("provider");

  const [categories, setCategories] = useState([]);
  const [listing, setListing] = useState(null);
  const [period, setPeriod] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [form, setForm] = useState({
    title: "", description: "", categoryId: "", originalPrice: "", price: "", quantity: "1",
    images: "", dietaryTags: "", allergens: "", pickupLocation: "", startAt: "", endAt: "", availabilityStatus: "active",
  });

  useEffect(() => {
    if (!activeUserId || userLoading || switching || !isProvider) return undefined;
    let ignore = false;
    async function load() {
      try {
        setLoading(true);
        setError("");
        const [listingResult, categoryResult, availabilityResult] = await Promise.all([
          apiRequest(`/listings/${encodeURIComponent(id)}`, { userId: activeUserId }),
          apiRequest("/categories", { userId: activeUserId }),
          apiRequest(`/listings/${encodeURIComponent(id)}/availability`, { userId: activeUserId }),
        ]);
        const item = listingResult.data;
        if (item.providerId !== activeUserId) throw new Error("You cannot edit another provider's listing.");
        if (item.status === "archived") throw new Error("Archived listings cannot be edited.");
        if (!ignore) {
          setListing(item);
          setCategories(categoryResult.data);
          const pickup = availabilityResult.data?.[0] || null;
          setPeriod(pickup);
          setForm({
            title: item.title || "",
            description: item.description || "",
            categoryId: item.categoryId || "",
            originalPrice: ((item.attributes?.originalPrice ?? 0) / 100).toFixed(2),
            price: (item.price / 100).toFixed(2),
            quantity: String(item.quantity),
            images: (item.images || []).join(", "),
            dietaryTags: (item.attributes?.dietaryTags || []).join(", "),
            allergens: (item.attributes?.allergens || []).join(", "),
            pickupLocation: item.attributes?.pickupLocation || "",
            startAt: toLocalDateTime(pickup?.startAt),
            endAt: toLocalDateTime(pickup?.endAt),
            availabilityStatus: pickup?.status || "active",
          });
        }
      } catch (err) {
        if (!ignore) setError(err.message);
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    load();
    return () => { ignore = true; };
  }, [id, activeUserId, userLoading, switching, isProvider, attempt]);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
    setError("");
  }

  function validate() {
    if (form.title.trim().length < 3 || form.title.trim().length > 120) return "Title must be between 3 and 120 characters.";
    if (!form.description.trim() || !form.categoryId || !form.pickupLocation.trim()) return "Description, category and pickup location are required.";
    const original = Number(form.originalPrice), price = Number(form.price), quantity = Number(form.quantity);
    if (!Number.isFinite(original) || !Number.isFinite(price) || original <= price || price <= 0) return "Original price must be greater than a positive discounted price.";
    if (!Number.isInteger(quantity) || quantity < 1) return "Quantity must be a positive whole number.";
    for (const image of splitList(form.images)) {
        if (!isValidImage(image)) {
          return "Please enter valid image URLs or image paths separated by commas.";
        }
    }
    if (period && !period.expired) {
      if (!form.startAt || !form.endAt) return "Both pickup start and end times are required.";
      const start = new Date(form.startAt), end = new Date(form.endAt);
      if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end <= start || end <= new Date()) return "Enter a valid future pickup window; the end must be later than the start.";
    }
    if (!period && (form.startAt || form.endAt)) {
      const start = new Date(form.startAt), end = new Date(form.endAt);
      if (!form.startAt || !form.endAt || !Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end <= start || end <= new Date()) return "Enter a valid future pickup window.";
    }
    return "";
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const validationError = validate();
    if (validationError) { setError(validationError); return; }
    try {
      setSubmitting(true);
      setError("");
      await apiRequest(`/listings/${listing.id}`, {
        method: "PATCH",
        userId: activeUserId,
        body: {
          title: form.title.trim(),
          description: form.description.trim(),
          categoryId: form.categoryId,
          images: splitList(form.images),
          price: Math.round(Number(form.price) * 100),
          quantity: Number(form.quantity),
          attributes: {
            originalPrice: Math.round(Number(form.originalPrice) * 100),
            dietaryTags: splitList(form.dietaryTags),
            allergens: splitList(form.allergens),
            pickupLocation: form.pickupLocation.trim(),
          },
        },
      });

      if (period && !period.expired) {
        await apiRequest(`/availability/${period.id}`, {
          method: "PATCH",
          userId: activeUserId,
          body: {
            capacity: Number(form.quantity),
            startAt: new Date(form.startAt).toISOString(),
            endAt: new Date(form.endAt).toISOString(),
            status: form.availabilityStatus,
          },
        });
      } else if (!period && form.startAt && form.endAt) {
        await apiRequest(`/listings/${listing.id}/availability`, {
          method: "POST",
          userId: activeUserId,
          body: {
            capacity: Number(form.quantity),
            startAt: new Date(form.startAt).toISOString(),
            endAt: new Date(form.endAt).toISOString(),
            status: form.availabilityStatus,
          },
        });
      }
      navigate("/my-listings");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function deactivateAvailability() {
    if (!period) return;
    try {
      setSubmitting(true);
      setError("");
      await apiRequest(`/availability/${period.id}`, { method: "DELETE", userId: activeUserId });
      setAttempt((value) => value + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (userLoading || switching) return <LoadingState message="Loading user..." />;
  if (!activeUserId) return <p>Please select a user first.</p>;
  if (!isProvider) return <section className="page-section"><h1>Provider account required</h1><p>Switch to a business/provider account to edit listings.</p></section>;
  if (loading) return <LoadingState message="Loading listing..." />;
  if (error && !listing) return <ErrorState message={error} onRetry={() => setAttempt((value) => value + 1)} />;
  if (!listing) return <p>Listing not found.</p>;

  const canManagePeriod = period && !period.expired;

  return (
    <section className="page-section form-page">
      <div className="page-heading"><p className="eyebrow">M05 · Provider management</p><h1>Edit listing</h1><p>Update the food information and pickup availability.</p></div>
      {error && <div className="form-error" role="alert">{error}</div>}
      <form className="listing-form" onSubmit={handleSubmit}>
        <div className="form-section"><h2>Food information</h2>
          <div className="form-group"><label htmlFor="title">Food title</label><input id="title" name="title" value={form.title} onChange={handleChange} minLength={3} maxLength={120} required /></div>
          <div className="form-group"><label htmlFor="description">Description</label><textarea id="description" name="description" rows={4} value={form.description} onChange={handleChange} required /></div>
          <div className="form-group"><label htmlFor="categoryId">Category</label><select id="categoryId" name="categoryId" value={form.categoryId} onChange={handleChange} required>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></div>
          <div className="form-grid-two">
            <div className="form-group"><label htmlFor="originalPrice">Original price (AZN)</label><input id="originalPrice" name="originalPrice" type="number" min="0.01" step="0.01" value={form.originalPrice} onChange={handleChange} required /></div>
            <div className="form-group"><label htmlFor="price">Discounted price (AZN)</label><input id="price" name="price" type="number" min="0.01" step="0.01" value={form.price} onChange={handleChange} required /></div>
          </div>
          <div className="form-group"><label htmlFor="quantity">Quantity</label><input id="quantity" name="quantity" type="number" min="1" step="1" value={form.quantity} onChange={handleChange} required /></div>
          <div className="form-group"><label htmlFor="images">Image URLs <span className="optional">(optional, comma-separated)</span></label><input id="images" name="images" value={form.images} onChange={handleChange} /></div>
        </div>
        <div className="form-section"><h2>Food attributes</h2>
          <div className="form-group"><label htmlFor="dietaryTags">Dietary tags</label><input id="dietaryTags" name="dietaryTags" value={form.dietaryTags} onChange={handleChange} placeholder="Vegetarian, Vegan" /></div>
          <div className="form-group"><label htmlFor="allergens">Allergens</label><input id="allergens" name="allergens" value={form.allergens} onChange={handleChange} placeholder="Milk, Nuts, Gluten" /></div>
          <div className="form-group"><label htmlFor="pickupLocation">Pickup location</label><input id="pickupLocation" name="pickupLocation" value={form.pickupLocation} onChange={handleChange} required /></div>
        </div>
        <div className="form-section"><h2>Pickup availability</h2>
          {period && <p className="helper-text">Current window: {dateTime(period.startAt)} – {dateTime(period.endAt)} · {period.status}{period.expired ? " · Expired" : ""}</p>}
          {period?.expired ? <p className="form-notice">This pickup window has expired. The backend does not allow expired FoodRescue windows to be edited. You can still update the listing details.</p> : <>
            <div className="form-grid-two">
              <div className="form-group"><label htmlFor="startAt">Pickup starts</label><input id="startAt" name="startAt" type="datetime-local" value={form.startAt} onChange={handleChange} required /></div>
              <div className="form-group"><label htmlFor="endAt">Pickup ends</label><input id="endAt" name="endAt" type="datetime-local" value={form.endAt} onChange={handleChange} required /></div>
            </div>
            <div className="form-group"><label htmlFor="availabilityStatus">Pickup window status</label><select id="availabilityStatus" name="availabilityStatus" value={form.availabilityStatus} onChange={handleChange}><option value="active">Active</option><option value="inactive">Inactive</option></select></div>
            <p className="helper-text">For FoodRescue, the pickup window capacity must equal the listing quantity.</p>
          </>}
          {canManagePeriod && <button className="button button-danger" type="button" disabled={submitting} onClick={deactivateAvailability}>Deactivate pickup window</button>}
          {!period && <p className="helper-text">No pickup window exists yet. Enter start and end times to create one.</p>}
        </div>
        <div className="form-actions"><button className="button button-primary" type="submit" disabled={submitting}>{submitting ? "Saving changes..." : "Save changes"}</button><Link className="button button-secondary" to="/my-listings">Cancel</Link></div>
      </form>
    </section>
  );
}

export default EditListingPage;
