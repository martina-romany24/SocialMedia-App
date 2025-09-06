export const httpError = (err) => {
    if (err?.response) {
      const { status, data } = err.response;
      const msg = data?.error || data?.message || "Server error";
      return `${status}: ${msg}`;
    }
    if (err?.request) return "Network error: no response from server";
    return `Request error: ${err?.message || "Unknown error"}`;
  };
  