import { useEffect, useId, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../api";
import { useData } from "../DatasContext";
import { markSignedOut } from "../auth";
import Avatar from "../components/Avatar";
import PageSkeleton from "../components/PageSkeleton";
import ConfirmDialog from "../components/settings/ConfirmDialog";
import { passwordStrength } from "../components/settings/passwordStrength";
import "../style/Settings.css";

const API = `https://${window.location.hostname}/api`;
const USERNAME_RE = /^[A-Za-z0-9_-]{3,15}$/;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_IMAGE = 2 * 1024 * 1024;

const errorText = (err, fallback) => {
    const msg = err?.response?.data?.error;
    return typeof msg === "string" ? msg : fallback;
};

function saveSettings(fields) {
    const form = new FormData();
    Object.entries(fields).forEach(([k, v]) => { if (v !== undefined && v !== null) form.append(k, v); });
    return api.put(`${API}/user/settings/`, form, { headers: { "Content-Type": "multipart/form-data" } });
}

function Section({ id, title, description, children, tone = "" }) {
    return (
        <section className={`st-card${tone ? ` is-${tone}` : ""}`} aria-labelledby={`${id}-h`} id={id}>
            <header className="st-card-head">
                <h2 id={`${id}-h`}>{title}</h2>
                {description && <p>{description}</p>}
            </header>
            {children}
        </section>
    );
}

function Field({ label, hint, error, children }) {
    const id = useId();
    return (
        <div className="st-field">
            <label htmlFor={id} className="st-label">{label}</label>
            {children(id, error ? `${id}-err` : hint ? `${id}-hint` : undefined)}
            {error ? <p id={`${id}-err`} className="st-error">{error}</p>
                : hint ? <p id={`${id}-hint`} className="st-hint">{hint}</p> : null}
        </div>
    );
}

/* ---------- Profile: picture + username ---------- */
function ProfileSection({ account, profile, onSaved }) {
    const [username, setUsername] = useState(account.username);
    const [file, setFile] = useState(null);
    const [preview, setPreview] = useState(null);
    const [fileError, setFileError] = useState("");
    const [saving, setSaving] = useState(false);
    const fileRef = useRef(null);

    useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

    const pick = (e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (!f) return;
        if (!IMAGE_TYPES.includes(f.type)) { setFileError("Use a JPEG, PNG, WebP or GIF picture."); return; }
        if (f.size > MAX_IMAGE) { setFileError("Pictures can be up to 2 MB."); return; }
        setFileError("");
        setFile(f);
        setPreview(URL.createObjectURL(f));
    };

    const nameChanged = username !== account.username;
    const nameError = nameChanged && !USERNAME_RE.test(username) ? "Use 3–15 letters, digits, - or _." : "";
    const dirty = Boolean(nameChanged || file) && !nameError;

    const save = async (e) => {
        e.preventDefault();
        if (!dirty) return;
        setSaving(true);
        try {
            await saveSettings({ username: nameChanged ? username : undefined, profile_image: file || undefined });
            toast.success("Profile saved.");
            setFile(null);
            setPreview(null);
            await onSaved();
        } catch (err) {
            toast.error(errorText(err, "Couldn't save your profile."));
        } finally {
            setSaving(false);
        }
    };

    return (
        <Section id="profile" title="Profile" description="How other players see you.">
            <form onSubmit={save} className="st-form">
                <div className="st-avatar-row">
                    <Avatar src={preview || profile.profile_image} name={username || account.username} alt="" className="st-avatar" />
                    <div className="st-avatar-actions">
                        <div className="st-row">
                            <button type="button" className="st-btn" onClick={() => fileRef.current?.click()}>Change photo</button>
                            {file && <button type="button" className="st-btn is-ghost" onClick={() => { setFile(null); setPreview(null); }}>Undo</button>}
                        </div>
                        <p className={fileError ? "st-error" : "st-hint"} role={fileError ? "alert" : undefined}>
                            {fileError || (file ? `${file.name} — save to use it.` : "JPEG, PNG, WebP or GIF, up to 2 MB.")}
                        </p>
                        <input ref={fileRef} type="file" accept={IMAGE_TYPES.join(",")} onChange={pick} hidden />
                    </div>
                </div>
                <Field label="Username" hint="3–15 letters, digits, - or _. Your match history follows you." error={nameError}>
                    {(id, describedBy) => (
                        <input id={id} className="st-input" value={username} maxLength={15} autoComplete="username"
                            aria-invalid={Boolean(nameError)} aria-describedby={describedBy}
                            onChange={(e) => setUsername(e.target.value.replace(/\s/g, ""))} />
                    )}
                </Field>
                <div className="st-actions">
                    <button type="submit" className="st-btn is-primary" disabled={!dirty || saving}>{saving ? "Saving…" : "Save profile"}</button>
                </div>
            </form>
        </Section>
    );
}

/* ---------- Account: email ---------- */
function AccountSection({ account, onSaved }) {
    const [email, setEmail] = useState(account.email || "");
    const [password, setPassword] = useState("");
    const [saving, setSaving] = useState(false);
    const changed = email.trim().toLowerCase() !== (account.email || "").toLowerCase();
    const needsPassword = changed && account.has_password;
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    const since = account.date_joined ? new Date(account.date_joined).toLocaleDateString(undefined, { dateStyle: "long" }) : null;

    const save = async (e) => {
        e.preventDefault();
        if (!changed || !valid || (needsPassword && !password)) return;
        setSaving(true);
        try {
            await saveSettings({ email: email.trim(), password });
            toast.success("Email updated. Sign-in codes will go to the new address.");
            setPassword("");
            await onSaved();
        } catch (err) {
            toast.error(errorText(err, "Couldn't update your email."));
        } finally {
            setSaving(false);
        }
    };

    return (
        <Section id="account" title="Account" description={since ? `Member since ${since}.` : undefined}>
            <form onSubmit={save} className="st-form">
                <Field label="Email" hint="Sign-in codes are sent here." error={changed && email && !valid ? "Enter a valid email address." : ""}>
                    {(id, describedBy) => (
                        <input id={id} className="st-input" type="email" value={email} autoComplete="email"
                            aria-describedby={describedBy} onChange={(e) => setEmail(e.target.value)} />
                    )}
                </Field>
                {needsPassword && (
                    <Field label="Current password" hint="Needed to change where sign-in codes go.">
                        {(id, describedBy) => (
                            <input id={id} className="st-input" type="password" value={password} autoComplete="current-password"
                                aria-describedby={describedBy} onChange={(e) => setPassword(e.target.value)} />
                        )}
                    </Field>
                )}
                <div className="st-actions">
                    <button type="submit" className="st-btn is-primary"
                        disabled={!changed || !valid || (needsPassword && !password) || saving}>
                        {saving ? "Saving…" : "Save email"}
                    </button>
                </div>
            </form>
        </Section>
    );
}

/* ---------- Security: password + two-step sign-in ---------- */
function SecuritySection({ account, onSaved }) {
    const [current, setCurrent] = useState("");
    const [next, setNext] = useState("");
    const [confirm, setConfirm] = useState("");
    const [show, setShow] = useState(false);
    const [saving, setSaving] = useState(false);
    const strength = passwordStrength(next, account.username);
    const mismatch = confirm && next !== confirm ? "The passwords don't match." : "";
    const ready = next.length >= 8 && next === confirm && (!account.has_password || current);

    const save = async (e) => {
        e.preventDefault();
        if (!ready) return;
        setSaving(true);
        try {
            await saveSettings({ password: current, new_password: next });
            toast.success(account.has_password ? "Password changed." : "Password set. You can now also sign in with it.");
            setCurrent(""); setNext(""); setConfirm("");
            await onSaved();
        } catch (err) {
            toast.error(errorText(err, "Couldn't change your password."));
        } finally {
            setSaving(false);
        }
    };

    const type = show ? "text" : "password";
    return (
        <Section id="security" title="Security"
            description={account.has_password ? "Change your password." : "You sign in with Google. Set a password to also sign in with your username."}>
            <form onSubmit={save} className="st-form">
                {account.has_password && (
                    <Field label="Current password">
                        {(id) => <input id={id} className="st-input" type={type} value={current} autoComplete="current-password" onChange={(e) => setCurrent(e.target.value)} />}
                    </Field>
                )}
                <Field label="New password" hint="At least 8 characters. Longer is stronger.">
                    {(id, describedBy) => (
                        <>
                            <input id={id} className="st-input" type={type} value={next} autoComplete="new-password"
                                aria-describedby={`${describedBy || ""} ${id}-meter`.trim()} onChange={(e) => setNext(e.target.value)} />
                            {next && (
                                <div className={`st-meter is-${strength.score}`} id={`${id}-meter`} aria-live="polite">
                                    <span className="st-meter-bar" aria-hidden="true"><span /><span /><span /><span /></span>
                                    <span>Strength: {strength.label}</span>
                                </div>
                            )}
                        </>
                    )}
                </Field>
                <Field label="Confirm new password" error={mismatch}>
                    {(id, describedBy) => (
                        <input id={id} className="st-input" type={type} value={confirm} autoComplete="new-password"
                            aria-invalid={Boolean(mismatch)} aria-describedby={describedBy} onChange={(e) => setConfirm(e.target.value)} />
                    )}
                </Field>
                <label className="st-check">
                    <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show passwords
                </label>
                <div className="st-actions">
                    <button type="submit" className="st-btn is-primary" disabled={!ready || saving}>
                        {saving ? "Saving…" : account.has_password ? "Change password" : "Set password"}
                    </button>
                </div>
            </form>
            <p className="st-2fa">
                <span className="st-2fa-dot" aria-hidden="true" />
                <span><strong>Two-step sign-in is on.</strong> Signing in with a password also asks for a code sent to your email.</span>
            </p>
        </Section>
    );
}

/* ---------- Your data + danger zone ---------- */
const DANGER = {
    anonymize: {
        title: "Anonymize your account?",
        confirm: "Anonymize",
        body: "Your username, email and picture are replaced and you are signed out for good. Your matches stay, under the new anonymous name. This can't be undone.",
        run: (password) => api.post(`${API}/user/anonymize-data/`, { password }),
        done: "Your data has been anonymized.",
    },
    deactivate: {
        title: "Deactivate your account?",
        confirm: "Deactivate",
        body: "Your account is hidden and marked for deletion. Sign in again within 30 days to restore it; after that it is deleted.",
        run: (password) => api.post(`${API}/user/permanent-delete/`, { password }),
        done: "Your account is deactivated. Sign in within 30 days to restore it.",
    },
    delete: {
        title: "Delete your account now?",
        confirm: "Delete forever",
        body: "Your account, profile, friends and messages are deleted right away. This can't be undone.",
        run: (password) => api.delete(`${API}/user/UserDelete/`, { data: { password } }),
        done: "Your account has been deleted.",
    },
};

function DataSection({ account }) {
    const [action, setAction] = useState(null);
    const [downloading, setDownloading] = useState(false);
    const { signOutLocally } = useData();
    const navigate = useNavigate();

    const download = async () => {
        setDownloading(true);
        try {
            const res = await api.get(`${API}/user/export/`, { responseType: "blob" });
            const url = URL.createObjectURL(res.data);
            const a = Object.assign(document.createElement("a"), { href: url, download: `ping-pong-data-${account.username}.json` });
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch {
            toast.error("Couldn't prepare your data. Try again.");
        } finally {
            setDownloading(false);
        }
    };

    const run = async (password) => {
        const a = DANGER[action];
        try {
            await a.run(password);
        } catch (err) {
            throw new Error(errorText(err, "That didn't work. Try again."));
        }
        if (action === "deactivate") {
            await api.post(`${API}/logout/`).catch(() => {});
        }
        toast.success(a.done);
        markSignedOut();
        signOutLocally();
        navigate("/");
    };

    const current = action && DANGER[action];
    return (
        <>
            <Section id="data" title="Your data" description="Get a copy of everything stored about you.">
                <div className="st-row">
                    <button type="button" className="st-btn" onClick={download} disabled={downloading}>
                        {downloading ? "Preparing…" : "Download my data"}
                    </button>
                    <Link to="/PrivacyPolicy" className="st-link">Read the privacy policy</Link>
                </div>
            </Section>

            <Section id="danger" title="Danger zone" tone="danger">
                <ul className="st-danger-list">
                    <li>
                        <div><strong>Anonymize account</strong><p>Replace your name, email and picture. You lose access.</p></div>
                        <button type="button" className="st-btn is-danger-outline" onClick={() => setAction("anonymize")}>Anonymize</button>
                    </li>
                    <li>
                        <div><strong>Deactivate account</strong><p>Hide your account. Restore it by signing in within 30 days.</p></div>
                        <button type="button" className="st-btn is-danger-outline" onClick={() => setAction("deactivate")}>Deactivate</button>
                    </li>
                    <li>
                        <div><strong>Delete account</strong><p>Delete everything right away. This can&rsquo;t be undone.</p></div>
                        <button type="button" className="st-btn is-danger" onClick={() => setAction("delete")}>Delete account</button>
                    </li>
                </ul>
            </Section>

            <ConfirmDialog
                open={Boolean(action)}
                title={current?.title}
                confirmLabel={current?.confirm}
                hasPassword={account.has_password}
                username={account.username}
                onConfirm={run}
                onClose={() => setAction(null)}
            >
                <p>{current?.body}</p>
            </ConfirmDialog>
        </>
    );
}

const JUMP = [["profile", "Profile"], ["account", "Account"], ["security", "Security"], ["data", "Your data"]];

export default function Settings() {
    const [account, setAccount] = useState(null);   // username, email, has_password, date_joined
    const [profile, setProfile] = useState(null);
    const [failed, setFailed] = useState(false);
    const { setUser } = useData();

    const load = async (shareWithApp = false) => {
        try {
            const [info, prof] = await Promise.all([api.get(`${API}/user/UserInfo/`), api.get(`${API}/user/profile/`)]);
            setAccount(info.data);
            setProfile(prof.data);
            if (shareWithApp) {
                const fresh = { ...prof.data, is_online: true };
                localStorage.setItem("user", JSON.stringify(fresh));
                setUser(fresh);
            }
        } catch {
            setFailed(true);
        }
    };

    useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // Links such as /Settings#danger land on that section once it has rendered.
    const { hash } = useLocation();
    const ready = Boolean(account && profile);
    useEffect(() => {
        if (ready && hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: "start" });
    }, [ready, hash]);

    if (failed) {
        return <div className="st-page"><p className="st-hint">Couldn&rsquo;t load your settings. Reload the page to try again.</p></div>;
    }
    if (!account || !profile) return <PageSkeleton />;

    const refresh = () => load(true);
    return (
        <div className="st-page">
            <header className="st-page-head">
                <h1>Settings</h1>
                <nav aria-label="Settings sections" className="st-jump">
                    {JUMP.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}
                </nav>
            </header>
            {/* Each form resets to the saved value only when that value changes, so saving
                one section never clears what is being typed in another. */}
            <div className="st-stack">
                <ProfileSection key={account.username} account={account} profile={profile} onSaved={refresh} />
                <AccountSection key={account.email} account={account} onSaved={refresh} />
                <SecuritySection key={String(account.has_password)} account={account} onSaved={refresh} />
                <DataSection account={account} />
            </div>
        </div>
    );
}
