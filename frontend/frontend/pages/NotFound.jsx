import { useNavigate } from "react-router-dom";
import "../style/NotFound.css";

function NotFound() {
    const navigate = useNavigate();
    const canGoBack = typeof window !== "undefined" && window.history.length > 1;

    return (
        <main className="nf" aria-labelledby="nf-title">
            <div className="nf-court" aria-hidden="true">
                <span className="nf-paddle nf-paddle--left" />
                <span className="nf-net" />
                <span className="nf-ball" />
                <span className="nf-paddle nf-paddle--right" />
            </div>
            <p className="nf-code">404</p>
            <h1 id="nf-title" className="nf-title">Out of bounds</h1>
            <p className="nf-text">That page doesn’t exist, or it moved. The ball’s still in play though.</p>
            <div className="nf-actions">
                <button type="button" className="start-game nf-primary" onClick={() => navigate("/Profil")}>
                    Back to profile
                </button>
                {canGoBack && (
                    <button type="button" className="nf-secondary" onClick={() => navigate(-1)}>
                        Go back
                    </button>
                )}
            </div>
        </main>
    );
}

export default NotFound;
