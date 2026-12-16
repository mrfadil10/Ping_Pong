// The session tokens are httpOnly cookies that page scripts cannot read. This flag
// only tells the UI whether to show signed-in pages; the server still checks every request.
const SIGNED_IN = "signed_in";

export const isSignedIn = () => localStorage.getItem(SIGNED_IN) === "1";

export function markSignedIn() {
    localStorage.setItem(SIGNED_IN, "1");
}

export function markSignedOut() {
    localStorage.removeItem(SIGNED_IN);
    localStorage.removeItem("user");
}

// Tokens used to be kept in localStorage; drop any left over from older versions.
localStorage.removeItem("access");
localStorage.removeItem("refresh");
