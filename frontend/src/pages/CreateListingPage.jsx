import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../api/api";
import { useUser } from "../context/UserContext";
import LoadingState from "../components/LoadingState";
import ErrorState from "../components/ErrorState";

const initialForm = {
  title: "", description: "", categoryId: "", originalPrice: "", price: "", quantity: "1",
  images: "", dietaryTags: "", allergens: "", pickupLocation: "", startAt: "", endAt: "",
};

const splitList = (value) => value.split(",").map((item) => item.trim()).filter(Boolean);

function CreateListingPage() {
  const navigate = useNavigate();
  const { activeUserId, activeUser, activeUserDetails, loading: userLoading, switching } = useUser();
  const roles = activeUserDetails?.roles || activeUser?.roles || [];
  const isProvider = roles.includes("provider");

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoryError, setCategoryError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [form, setForm] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdListingId, setCreatedListingId] = useState(null);

  useEffect(() => {
    if (!activeUserId || userLoading || switching || !isProvider) return undefined;
    let ignore = false;
    async function fetchCategories() {
      try {
        setLoading(true);
        setCategoryError("");
        const result = await apiRequest("/categories", { userId: activeUserId });
        if (!Array.isArray(result.data)) throw new Error("Unexpected categories response from backend.");
        if (!ignore) setCategories(result.data);
      } catch (err) {
        if (!ignore) setCategoryError(err.message);
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    fetchCategories();
    return () => { ignore = true; };
  }, [activeUserId, userLoading, switching, isProvider, attempt]);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
    setError("");
  }

  function validate() {
    if (form.title.trim().length < 3 || form.title.trim().length > 120) return "Title must be between 3 and 120 characters.";
    if (!form.description.trim()) return "Please enter a description.";
    if (!form.categoryId) return "Please select a category.";
    const originalPrice = Number(form.originalPrice);
    const price = Number(form.price);
    const quantity = Number(form.quantity);
    if (!Number.isFinite(originalPrice) || originalPrice <= 0 || !Number.isFinite(price) || price <= 0) return "Both prices must be greater than zero.";
    if (Math.round(originalPrice * 100) <= Math.round(price * 100)) return "Original price must be greater than the discounted price.";
    if (!Number.isInteger(quantity) || quantity < 1) return "Quantity must be a positive whole number.";
    if (!form.pickupLocation.trim()) return "Please enter a pickup location.";
    if (!form.startAt || !form.endAt) return "Please enter both pickup start and end times.";
    const start = new Date(form.startAt);
    const end = new Date(form.endAt);
    if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end <= start) return "Enter a valid pickup window; the end must be later than the start.";
    if (end <= new Date()) return "Pickup end time must be in the future.";
    for (const image of splitList(form.images)) {
      try {
        const parsed = new URL(image);
        if (!["http:", "https:"].includes(parsed.protocol)) return "Image URLs must use HTTP or HTTPS.";
      } catch { return "Please enter valid image URLs separated by commas."; }
    }
    return "";
  }

  async function createPickupWindow(listingId) {
    await apiRequest(`/listings/${listingId}/availability`, {
      method: "POST",
      userId: activeUserId,
      body: {
        capacity: Number(form.quantity),
        startAt: new Date(form.startAt).toISOString(),
        endAt: new Date(form.endAt).toISOString(),
        status: "active",
      },
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (createdListingId) return;
    const validationError = validate();
    if (validationError) { setError(validationError); return; }

    try {
      setSubmitting(true);
      setError("");
      const result = await apiRequest("/listings", {
        method: "POST",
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
      if (!result.data?.id) throw new Error("The backend did not return the new listing ID. Check My Listings before trying again.");
      setCreatedListingId(result.data.id);
      await createPickupWindow(result.data.id);
      navigate("/my-listings");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function retryAvailability() {
    try {
      setSubmitting(true);
      setError("");
      await createPickupWindow(createdListingId);
      navigate("/my-listings");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (userLoading || switching) return <LoadingState message="Loading user..." />;
  if (!activeUserId) return <p>Please select a user first.</p>;
  if (!isProvider) return <section className="page-section"><h1>Provider account required</h1><p>Switch to a business/provider account to create a listing.</p></section>;
  if (loading) return <LoadingState message="Loading categories..." />;
  if (categoryError) return <ErrorState message={categoryError} onRetry={() => setAttempt((value) => value + 1)} />;

  return (
    <section className="page-section form-page">
      <div className="page-heading">
        <p className="eyebrow">M05 · Provider management</p>
        <h1>Create a food listing</h1>
        <p>Add the food details, discounted price and pickup window.</p>
      </div>
      {error && <div className="form-error" role="alert">{error}</div>}
      {createdListingId && <div className="form-notice" role="status">The listing was created, but its pickup window was not saved. Retry below without creating a duplicate listing.<button className="button button-primary" type="button" disabled={submitting} onClick={retryAvailability}>{submitting ? "Saving..." : "Retry pickup window"}</button></div>}

      <form className="listing-form" onSubmit={handleSubmit}>
        <div className="form-section"><h2>Food information</h2>
          <div className="form-group"><label htmlFor="title">Food title</label><input id="title" name="title" value={form.title} onChange={handleChange} minLength={3} maxLength={120} required disabled={Boolean(createdListingId) || submitting} /></div>
          <div className="form-group"><label htmlFor="description">Description</label><textarea id="description" name="description" rows={4} value={form.description} onChange={handleChange} required disabled={Boolean(createdListingId) || submitting} /></div>
          <div className="form-group"><label htmlFor="categoryId">Category</label><select id="categoryId" name="categoryId" value={form.categoryId} onChange={handleChange} required disabled={Boolean(createdListingId) || submitting}><option value="">Select a category</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></div>
          <div className="form-grid-two">
            <div className="form-group"><label htmlFor="originalPrice">Original price (AZN)</label><input id="originalPrice" name="originalPrice" type="number" min="0.01" step="0.01" value={form.originalPrice} onChange={handleChange} required disabled={Boolean(createdListingId) || submitting} /></div>
            <div className="form-group"><label htmlFor="price">Discounted price (AZN)</label><input id="price" name="price" type="number" min="0.01" step="0.01" value={form.price} onChange={handleChange} required disabled={Boolean(createdListingId) || submitting} /></div>
          </div>
          <div className="form-group"><label htmlFor="quantity">Quantity</label><input id="quantity" name="quantity" type="number" min="1" step="1" value={form.quantity} onChange={handleChange} required disabled={Boolean(createdListingId) || submitting} /></div>
          <div className="form-group"><label htmlFor="images">Image URLs <span className="optional">(optional, comma-separated)</span></label><input id="images" name="images" value={form.images} onChange={handleChange} placeholder="https://example.com/food.jpg" disabled={Boolean(createdListingId) || submitting} /></div>
        </div>

        <div className="form-section"><h2>Food attributes</h2>
          <div className="form-group"><label htmlFor="dietaryTags">Dietary tags <span className="optional">(optional)</span></label><input id="dietaryTags" name="dietaryTags" value={form.dietaryTags} onChange={handleChange} placeholder="Vegetarian, Vegan" disabled={Boolean(createdListingId) || submitting} /><small>Separate values with commas.</small></div>
          <div className="form-group"><label htmlFor="allergens">Allergens <span className="optional">(optional)</span></label><input id="allergens" name="allergens" value={form.allergens} onChange={handleChange} placeholder="Milk, Nuts, Gluten" disabled={Boolean(createdListingId) || submitting} /><small>Separate values with commas.</small></div>
          <div className="form-group"><label htmlFor="pickupLocation">Pickup location</label><input id="pickupLocation" name="pickupLocation" value={form.pickupLocation} onChange={handleChange} required disabled={Boolean(createdListingId) || submitting} /></div>
        </div>

        <div className="form-section"><h2>Pickup window</h2>
          <div className="form-grid-two">
            <div className="form-group"><label htmlFor="startAt">Pickup starts</label><input id="startAt" name="startAt" type="datetime-local" value={form.startAt} onChange={handleChange} required disabled={Boolean(createdListingId) || submitting} /></div>
            <div className="form-group"><label htmlFor="endAt">Pickup ends</label><input id="endAt" name="endAt" type="datetime-local" value={form.endAt} onChange={handleChange} required disabled={Boolean(createdListingId) || submitting} /></div>
          </div>
          <p className="helper-text">The pickup end time must be later than the start time. Capacity is set to the listing quantity.</p>
        </div>

        <div className="form-actions">
          {!createdListingId && <button className="button button-primary" type="submit" disabled={submitting}>{submitting ? "Creating listing..." : "Create listing"}</button>}
          <Link className="button button-secondary" to="/my-listings">Cancel</Link>
        </div>
      </form>
    </section>
  );
}

export default CreateListingPage;
