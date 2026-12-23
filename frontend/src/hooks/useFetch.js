import { useEffect, useState } from "react";
import { apiRequest } from "../api/api";

// GET with loading/error state; stale responses are ignored.
export function useFetch(path) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ key: "", result: null, error: "" });
  const key = `${path}#${attempt}`;

  useEffect(() => {
    let ignore = false;
    apiRequest(path).then(
      (result) => !ignore && setState({ key, result, error: "" }),
      (err) => !ignore && setState({ key, result: null, error: err.message })
    );
    return () => { ignore = true; };
  }, [path, key]);

  const loading = state.key !== key;
  return {
    loading,
    result: loading ? null : state.result,
    error: loading ? "" : state.error,
    retry: () => setAttempt((n) => n + 1),
  };
}
