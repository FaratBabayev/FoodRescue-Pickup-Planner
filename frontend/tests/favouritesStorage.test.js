import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { loadFavourites, saveFavourites } from "../src/utils/favouritesStorage.js";

beforeEach(() => {
  const storage = {};

  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem(key) {
        return storage[key] ?? null;
      },
      setItem(key, value) {
        storage[key] = value;
      }
    }
  });
});

test("New user has no favourites", () => {
  assert.deepEqual(loadFavourites("usr-021"), []);
});

test("Save and load favourites", () => {
  const favourites = ["lst-001", "lst-002"];
  saveFavourites("usr-021", favourites);
  assert.deepEqual(loadFavourites("usr-021"), favourites);
});

test("Different users have separate favourites", () => {
  saveFavourites("usr-021", ["lst-001"]);
  saveFavourites("usr-022", ["lst-003"]);
  assert.deepEqual(loadFavourites("usr-021"), ["lst-001"]);
  assert.deepEqual(loadFavourites("usr-022"), ["lst-003"]);
});

test("Duplicate favourites are removed", () => {
  saveFavourites("usr-021", ["lst-001", "lst-001"]);
  assert.deepEqual(loadFavourites("usr-021"), ["lst-001"]);
});

test("Invalid saved data is handled", () => {
  localStorage.setItem("food-rescue:favourites:usr-021", "invalid JSON");
  assert.deepEqual(loadFavourites("usr-021"), []);
});

test("Favourites can be cleared", () => {
  saveFavourites("usr-021", ["lst-001"]);
  saveFavourites("usr-021", []);
  assert.deepEqual(loadFavourites("usr-021"), []);
});