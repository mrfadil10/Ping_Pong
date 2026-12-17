import { useEffect, useId, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api";
import Avatar from "../Avatar";
import { useData } from "../../DatasContext";

const DEBOUNCE_MS = 180;

/**
 * Find a player by name: suggestions as you type, arrows to move, Enter to open. "/" focuses it.
 * autoFocus: focus on mount (the phone search panel); onClose: called when the player is done
 * (Escape on an empty box, or after opening a profile).
 */
export default function PlayerSearch({ autoFocus = false, onClose }) {
    const [query, setQuery] = useState("");
    const [results, setResults] = useState([]);
    const [status, setStatus] = useState("idle"); // idle | loading | done | error
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(-1);
    const inputRef = useRef(null);
    const boxRef = useRef(null);
    const navigate = useNavigate();
    const { user: me } = useData();
    const listId = useId();

    // Fetch suggestions, debounced; a newer query cancels the older one.
    useEffect(() => {
        const q = query.trim();
        if (!q) { setResults([]); setStatus("idle"); return undefined; }
        const controller = new AbortController();
        setStatus("loading");
        const timer = setTimeout(() => {
            api.get(`https://${window.location.hostname}/api/players/search/`, { params: { q }, signal: controller.signal })
                .then((res) => { setResults(res.data.results || []); setActive(-1); setStatus("done"); })
                .catch((err) => { if (err?.name !== "CanceledError") setStatus("error"); });
        }, DEBOUNCE_MS);
        return () => { clearTimeout(timer); controller.abort(); };
    }, [query]);

    useEffect(() => { if (autoFocus) inputRef.current?.focus(); }, [autoFocus]);

    // "/" anywhere (outside a text field) jumps to the search box.
    useEffect(() => {
        const onKey = (e) => {
            const t = e.target;
            const typing = t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
            if (e.key === "/" && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
                e.preventDefault();
                inputRef.current?.focus();
            }
        };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, []);

    // Close when clicking elsewhere.
    useEffect(() => {
        if (!open) return undefined;
        const onDown = (e) => { if (!boxRef.current?.contains(e.target)) setOpen(false); };
        document.addEventListener("mousedown", onDown);
        return () => document.removeEventListener("mousedown", onDown);
    }, [open]);

    const go = (username) => {
        navigate(username === me?.username ? "/Profil" : `/friend_profile/${encodeURIComponent(username)}`);
        setQuery("");
        setResults([]);
        setOpen(false);
        inputRef.current?.blur();
        onClose?.();
    };

    const onKeyDown = (e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            if (!results.length) return;
            e.preventDefault();
            setOpen(true);
            const step = e.key === "ArrowDown" ? 1 : -1;
            setActive((i) => (i + step + results.length) % results.length);
        } else if (e.key === "Enter") {
            const pick = results[active] || results.find((r) => r.username.toLowerCase() === query.trim().toLowerCase()) || results[0];
            if (pick) { e.preventDefault(); go(pick.username); }
        } else if (e.key === "Escape") {
            if (open && query) { e.preventDefault(); setOpen(false); } else { setQuery(""); inputRef.current?.blur(); onClose?.(); }
        }
    };

    const showList = open && query.trim() !== "";
    const optionId = (i) => `${listId}-opt-${i}`;

    return (
        <div className="tb-search" ref={boxRef}>
            <svg className="tb-search-icon" viewBox="0 0 20 20" aria-hidden="true">
                <circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="2" />
                <path d="M13 13l4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <input
                ref={inputRef}
                type="search"
                role="combobox"
                aria-label="Search players"
                aria-autocomplete="list"
                aria-expanded={showList}
                aria-controls={listId}
                aria-activedescendant={showList && active >= 0 ? optionId(active) : undefined}
                placeholder="Search players"
                value={query}
                autoComplete="off"
                spellCheck={false}
                onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
                onFocus={() => setOpen(true)}
                onKeyDown={onKeyDown}
            />
            <kbd className="tb-search-key" aria-hidden="true">/</kbd>

            {showList && (
                <div className="tb-search-pop">
                    <ul id={listId} role="listbox" aria-label="Players">
                        {results.map((r, i) => (
                            <li
                                key={r.username}
                                id={optionId(i)}
                                role="option"
                                aria-selected={i === active}
                                className={i === active ? "is-active" : ""}
                                onMouseEnter={() => setActive(i)}
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => go(r.username)}
                            >
                                <span className="tb-res-avatar">
                                    <Avatar src={r.image} name={r.username} alt="" />
                                    <span className={`tb-dot ${r.is_online ? "is-online" : ""}`} aria-hidden="true" />
                                </span>
                                <span className="tb-res-name">{r.username}{r.username === me?.username && <em> (you)</em>}</span>
                                <span className="tb-res-meta">Lv {r.level}</span>
                            </li>
                        ))}
                    </ul>
                    {status === "loading" && results.length === 0 && <p className="tb-pop-note">Searching…</p>}
                    {status === "done" && results.length === 0 && <p className="tb-pop-note">No player matches &ldquo;{query.trim()}&rdquo;.</p>}
                    {status === "error" && <p className="tb-pop-note">Search failed. Try again.</p>}
                </div>
            )}
        </div>
    );
}
