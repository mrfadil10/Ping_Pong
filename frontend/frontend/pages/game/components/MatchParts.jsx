import Avatar from "../../../components/Avatar";

// Pieces every match screen shares: the two player cards and the on-screen buttons.

// left / right: { name, avatar, tag }: tag is a small label after the name (e.g. the bot level)
export function PlayersBar({ left, right }) {
    return (
        <div className="users-info">
            <div className="user-info">
                <Avatar src={left.avatar || null} name={left.name} className="user-avatar" />
                <div className="user-details">
                    <p className="user-name">{left.name}{left.tag && <span className="user-tag">{left.tag}</span>}</p>
                </div>
            </div>
            <p id="vs">
                <span className="vs-mark">VS</span>
            </p>
            <div className="user-info">
                <div className="user-details">
                    <p className="user-name">{right.name}{right.tag && <span className="user-tag">{right.tag}</span>}</p>
                </div>
                <Avatar src={right.avatar || null} name={right.name} className="user-avatar" />
            </div>
        </div>
    );
}

function HoldButton({ label, onHold, children }) {
    const release = () => onHold(false);
    return (
        <button
            type="button"
            className="touch-btn"
            aria-label={label}
            onPointerDown={() => onHold(true)}
            onPointerUp={release}
            onPointerLeave={release}
            onPointerCancel={release}
        >
            {children}
        </button>
    );
}

// groups: [{ label: "P1" | null, name: "Player 1", onHold: (direction, isDown) => {} }]
export function TouchPad({ groups }) {
    return (
        <div className="touch-controls">
            {groups.map(({ label, name, onHold }) => (
                <div className="touch-group" key={name}>
                    {label && <span className="touch-label">{label}</span>}
                    <HoldButton label={`${name} up`} onHold={(down) => onHold("up", down)}>▲</HoldButton>
                    <HoldButton label={`${name} down`} onHold={(down) => onHold("down", down)}>▼</HoldButton>
                </div>
            ))}
        </div>
    );
}
