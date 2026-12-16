import { useEffect, useId, useRef, useState } from "react";

/**
 * Confirmation for a destructive action. Asks for the password, or (accounts without
 * one) for the username typed out. `onConfirm(password)` returns a promise; while it
 * runs the buttons are disabled, and a thrown message is shown in the dialog.
 */
export default function ConfirmDialog({ open, title, children, confirmLabel, hasPassword, username, onConfirm, onClose }) {
    const ref = useRef(null);
    const [value, setValue] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const fieldId = useId();

    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) return;
        if (open && !dialog.open) {
            setValue("");
            setError("");
            dialog.showModal();
        } else if (!open && dialog.open) {
            dialog.close();
        }
    }, [open]);

    const ready = hasPassword ? value.length > 0 : value === username;

    const submit = async (e) => {
        e.preventDefault();
        if (!ready || busy) return;
        setBusy(true);
        setError("");
        try {
            await onConfirm(hasPassword ? value : "");
        } catch (err) {
            setError(err?.message || "Something went wrong. Try again.");
            setBusy(false);
            return;
        }
        setBusy(false);
    };

    return (
        <dialog ref={ref} className="st-dialog" onClose={onClose} aria-labelledby={`${fieldId}-title`}>
            <form onSubmit={submit}>
                <h2 id={`${fieldId}-title`}>{title}</h2>
                <div className="st-dialog-body">{children}</div>
                <label htmlFor={fieldId} className="st-label">
                    {hasPassword ? "Enter your password to confirm" : <>Type <b>{username}</b> to confirm</>}
                </label>
                <input
                    id={fieldId}
                    className="st-input"
                    type={hasPassword ? "password" : "text"}
                    autoComplete={hasPassword ? "current-password" : "off"}
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    autoFocus
                />
                {error && <p className="st-error" role="alert">{error}</p>}
                <div className="st-dialog-actions">
                    <button type="button" className="st-btn" onClick={onClose} disabled={busy}>Cancel</button>
                    <button type="submit" className="st-btn is-danger" disabled={!ready || busy}>
                        {busy ? "Working…" : confirmLabel}
                    </button>
                </div>
            </form>
        </dialog>
    );
}
