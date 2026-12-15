import { useEffect, useState } from "react";

// Avatars from the backend come in several shapes: absolute URLs, "/media/..." paths,
// bare "profile_images/x.jpg" paths, or nothing at all. This resolves all of them, and
// falls back to a generated initials badge when there is no custom picture, the picture
// is the stock default, or it fails to load.

const DEFAULT_MARKERS = ["default_profile_image", "default_game_image"];
const PALETTE = [
  ["#00f0ff", "#0b3a4a"],
  ["#ff0055", "#3a0b1f"],
  ["#fcee0a", "#3a370b"],
  ["#a78bfa", "#24163f"],
  ["#4ade80", "#0f3320"],
];

export function avatarUrl(path) {
  if (!path || typeof path !== "string" || path === "undefined" || path === "null") return null;
  if (DEFAULT_MARKERS.some((m) => path.includes(m))) return null;
  if (/^(https?:|data:|blob:)/.test(path)) return path;
  const host = `https://${window.location.hostname}`;
  if (path.startsWith("/")) return host + path;
  return `${host}/media/${path}`;
}

function hash(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function initialsOf(name) {
  const clean = String(name || "?").replace(/[^a-zA-Z0-9 _-]/g, "");
  const parts = clean.split(/[\s_-]+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return (clean.slice(0, 2) || "?").toUpperCase();
}

export function initialsAvatar(name) {
  const [fg, bg] = PALETTE[hash(String(name || "?")) % PALETTE.length];
  const text = initialsOf(name);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">` +
    `<defs><radialGradient id="g" cx="30%" cy="25%" r="85%"><stop offset="0" stop-color="${bg}" stop-opacity="1"/>` +
    `<stop offset="1" stop-color="#05060b"/></radialGradient></defs>` +
    `<rect width="100" height="100" fill="url(#g)"/>` +
    `<text x="50" y="50" dy=".35em" text-anchor="middle" font-family="Orbitron, Rajdhani, system-ui, sans-serif" ` +
    `font-weight="700" font-size="${text.length > 1 ? 36 : 44}" letter-spacing="1" fill="${fg}">${text}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export default function Avatar({ src, name, alt, ...imgProps }) {
  const resolved = avatarUrl(src);
  const fallback = initialsAvatar(name);
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [resolved]);

  return (
    <img
      {...imgProps}
      src={!resolved || failed ? fallback : resolved}
      alt={alt ?? (name ? `${name}'s avatar` : "Avatar")}
      onError={() => setFailed(true)}
      loading={imgProps.loading || "lazy"}
      decoding="async"
    />
  );
}
