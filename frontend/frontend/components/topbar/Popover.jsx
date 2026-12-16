import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";

/**
 * A button that opens a panel below it. Closes on outside click, Escape (focus returns
 * to the button) and page change.
 */
export default function Popover({ label, buttonClass = "", buttonContent, panelClass = "", children }) {
    const [open, setOpen] = useState(false);
    const rootRef = useRef(null);
    const buttonRef = useRef(null);
    const { pathname } = useLocation();

    useEffect(() => setOpen(false), [pathname]);

    useEffect(() => {
        if (!open) return undefined;
        const onDown = (e) => { if (!rootRef.current?.contains(e.target)) setOpen(false); };
        const onKey = (e) => {
            if (e.key === "Escape") { setOpen(false); buttonRef.current?.focus(); }
        };
        document.addEventListener("mousedown", onDown);
        document.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("mousedown", onDown);
            document.removeEventListener("keydown", onKey);
        };
    }, [open]);

    return (
        <div className="tb-pop-root" ref={rootRef}>
            <button
                ref={buttonRef}
                type="button"
                className={`${buttonClass}${open ? " is-open" : ""}`}
                aria-label={label}
                aria-expanded={open}
                onClick={() => setOpen((v) => !v)}
            >
                {buttonContent}
            </button>
            {open && (
                <div className={`tb-panel ${panelClass}`}>
                    {typeof children === "function" ? children(() => setOpen(false)) : children}
                </div>
            )}
        </div>
    );
}
