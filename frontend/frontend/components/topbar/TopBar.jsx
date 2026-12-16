import { Link } from "react-router-dom";
import { useData } from "../../DatasContext";
import Avatar from "../Avatar";
import PlayerSearch from "./PlayerSearch";
import Popover from "./Popover";
import LoadFriendreq from "../../pages/idryab/loadfriendreq/laodfriendreq";
import { useFriendRequests } from "../../pages/idryab/loadfriendreq/useFriendRequests";
import { useLogout } from "../../pages/useLogout";
import "../../style/TopBar.css";

function BellIcon() {
    return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className="tb-icon">
            <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M10 20.5a2 2 0 0 0 4 0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
    );
}

function Notifications() {
    const count = useFriendRequests().length;
    const label = count ? `Friend requests, ${count} pending` : "Friend requests";
    return (
        <Popover
            label={label}
            buttonClass="tb-btn"
            panelClass="tb-panel-notifs"
            buttonContent={<>
                <BellIcon />
                {count > 0 && <span className="tb-badge" aria-hidden="true">{count > 9 ? "9+" : count}</span>}
            </>}
        >
            <h2 className="tb-panel-title">Friend requests</h2>
            <LoadFriendreq className="is-inline" />
        </Popover>
    );
}

function UserMenu() {
    const { user } = useData();
    const logout = useLogout();
    const name = user?.username || "";
    const items = [
        { to: "/Profil", label: "Profile" },
        { to: "/Stats", label: "Stats" },
        { to: "/Settings", label: "Settings" },
        { to: "/DataRights", label: "Privacy & data" },
    ];
    return (
        <Popover
            label="Account menu"
            buttonClass="tb-user"
            panelClass="tb-panel-menu"
            buttonContent={<>
                <Avatar src={user?.profile_image} name={name} alt="" className="tb-user-avatar" />
                <span className="tb-user-name">{name}</span>
                <svg viewBox="0 0 12 12" aria-hidden="true" className="tb-caret"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>
            </>}
        >
            {(close) => (
                <>
                    <div className="tb-menu-head">
                        <Avatar src={user?.profile_image} name={name} alt="" className="tb-menu-avatar" />
                        <div>
                            <strong>{name}</strong>
                            {user && <span>Level {user.level}</span>}
                        </div>
                    </div>
                    <nav aria-label="Account">
                        {items.map((it) => (
                            <Link key={it.to} to={it.to} className="tb-menu-item" onClick={close}>{it.label}</Link>
                        ))}
                        <button type="button" className="tb-menu-item is-danger" onClick={() => { close(); logout(); }}>
                            Log out
                        </button>
                    </nav>
                </>
            )}
        </Popover>
    );
}

/** Shown above every signed-in page: player search, friend requests, account menu. */
export default function TopBar() {
    return (
        <header className="topbar">
            <PlayerSearch />
            <div className="tb-actions">
                <Notifications />
                <UserMenu />
            </div>
        </header>
    );
}
