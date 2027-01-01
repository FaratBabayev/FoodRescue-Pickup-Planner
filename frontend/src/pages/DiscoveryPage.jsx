import { useSearchParams } from "react-router-dom";
import ListingCard from "../components/ListingCard";
import { useFetch } from "../hooks/useFetch";
import LoadingState from "../components/LoadingState";
import ErrorState from "../components/ErrorState";
import EmptyState from "../components/EmptyState";
const SORTS = {
  "createdAt:desc": "Newest",
  "price:asc": "Price: low to high",
  "price:desc": "Price: high to low",
  "title:asc": "Title: A to Z",
};

// The URL holds all filter state, so refresh and Back keep it.
function toQuery(params) {
  const query = new URLSearchParams({ limit: "12" });
  const [sort, order] = (params.get("sort") || "createdAt:desc").split(":");
  query.set("sort", sort);
  query.set("order", order);
  for (const [key, value] of params) {
    if (key === "sort" || !value) continue;
    if (key === "minPrice" || key === "maxPrice") query.set(key, Math.round(value * 100));
    else if (key === "pickupFrom" || key === "pickupTo") query.set(key, new Date(value).toISOString());
    else query.set(key, value);
  }
  return query.toString();
}

function invalidRange(params) {
  const [min, max, from, to] = ["minPrice", "maxPrice", "pickupFrom", "pickupTo"].map((k) => params.get(k));
  if (min && max && Number(min) > Number(max)) return "Minimum price cannot exceed maximum price.";
  if (from && to && from >= to) return "Pickup start must be before pickup end.";
  return "";
}

function Results({ params, onPage }) {
  const { result, loading, error, retry } = useFetch(
    `/listings?${toQuery(params)}`
  );

  if (loading) {
    return <LoadingState message="Loading listings..." />;
  }

  if (error) {
    return (
      <ErrorState
        message={error}
        onRetry={retry}
      />
    );
  }

  const { data, pagination } = result;

  if (!data.length) {
    return (
      <EmptyState
        title="No listings found"
        message="Change or reset the filters to find food packages."
      />
    );
  }

  return (
    <>
      <p>{pagination.totalItems} results</p>

      <ul className="listing-grid">
        {data.map((listing) => (
          <ListingCard
            key={listing.id}
            listing={listing}
          />
        ))}
      </ul>

      <div className="pager">
        <button
          disabled={!pagination.hasPreviousPage}
          onClick={() => onPage(pagination.page - 1)}
        >
          Previous
        </button>

        <span>
          Page {pagination.page} of {pagination.totalPages}
        </span>

        <button
          disabled={!pagination.hasNextPage}
          onClick={() => onPage(pagination.page + 1)}
        >
          Next
        </button>
      </div>
    </>
  );
}

function DiscoveryPage() {
  const [params, setParams] = useSearchParams();
  const categories = useFetch("/categories").result?.data ?? [];
  const problem = invalidRange(params);

  function update(name, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    if (name !== "page") next.delete("page");
    setParams(next, { replace: name !== "page" });
  }

  const field = (name) => ({
    name,
    value: params.get(name) ?? "",
    onChange: (event) => update(name, event.target.value),
  });

  return (
    <section className="listings">
      <h1>Discover food packages</h1>
      <div className="filters">
        <label>Search<input type="search" {...field("search")} /></label>
        <label>Category
          <select {...field("categoryId")}>
            <option value="">All</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label>Min price (AZN)<input type="number" min="0" step="0.5" {...field("minPrice")} /></label>
        <label>Max price (AZN)<input type="number" min="0" step="0.5" {...field("maxPrice")} /></label>
        <label>Availability
          <select {...field("available")}>
            <option value="">Any</option>
            <option value="true">Available</option>
            <option value="false">Unavailable</option>
          </select>
        </label>
        <label>Dietary tag
          <select {...field("dietaryTag")}>
            <option value="">Any</option>
            <option value="vegetarian">Vegetarian</option>
            <option value="vegan">Vegan</option>
          </select>
        </label>
        <label>Min discount (%)<input type="number" min="0" max="100" step="1" {...field("minDiscount")} /></label>
        <label>Pickup date<input type="date" {...field("pickupDate")} /></label>
        <label>Pickup from<input type="datetime-local" {...field("pickupFrom")} /></label>
        <label>Pickup to<input type="datetime-local" {...field("pickupTo")} /></label>
        <label>Sort by
          <select {...field("sort")}>
            {Object.entries(SORTS).map(([value, text]) => (
              <option key={value} value={value === "createdAt:desc" ? "" : value}>{text}</option>
            ))}
          </select>
        </label>
        <button onClick={() => setParams({})}>Reset filters</button>
      </div>
      {problem ? <p role="alert">{problem}</p> : <Results params={params} onPage={(p) => update("page", String(p))} />}
    </section>
  );
}

export default DiscoveryPage;
