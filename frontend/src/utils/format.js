const API = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:3001/api";

export const money = (qepik) => `${(qepik / 100).toFixed(2)} AZN`;
export const discount = (listing) =>
  Math.round((1 - listing.price / listing.attributes.originalPrice) * 1000) / 10;
export const imageUrl = (path) => (path ? new URL(path, API).href : "");
export const dateTime = (iso) =>
  new Date(iso).toLocaleString("en-GB", {
    timeZone: "Asia/Baku", dateStyle: "medium", timeStyle: "short",
  });
