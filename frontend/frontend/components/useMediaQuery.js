import { useEffect, useState } from "react";

/** True while the media query matches; follows window resizes and rotation. */
export default function useMediaQuery(query) {
    const get = () => typeof window !== "undefined" && window.matchMedia(query).matches;
    const [matches, setMatches] = useState(get);
    useEffect(() => {
        const mq = window.matchMedia(query);
        const update = () => setMatches(mq.matches);
        update();
        mq.addEventListener("change", update);
        return () => mq.removeEventListener("change", update);
    }, [query]);
    return matches;
}

/** Phones and narrow windows: one bar at the top (logo, Play, search, bell, menu). */
export const COMPACT = "(max-width: 900px)";
