import { useLocation } from "react-router-dom";

// Pages that show the navigation (and the top bar). Game screens stay full-screen.
const NAV_PAGES = [
    "/Profil",
    "/friend_profile",
    "/Settings",
    "/LeaderBoard",
    "/game",
    "/Chat",
    "/PrivacyPolicy",
    "/DataRights",
    "/Dashboard",
    "/Stats",
    "/RestoreAccount"
];

export function useShowsNav() {
  const { pathname } = useLocation();
  return NAV_PAGES.some((path) => pathname.startsWith(path));
}
