import { useEffect, useState, useRef } from "react";
import "../style/Home.css";
import logo from "../assets/logo.svg";
import home from "../assets/ho.jpeg";
import home1 from "../assets/Homo1_1.svg";
import home3 from "../assets/Homo2.svg";
import Login from "../pages/Login";
import Register from "../pages/Register";



function Home() {
    const [showLogin, setShowLogin] = useState(false);
    const [showRegister, setShowRegister] = useState(false);
    
    const modalRef = useRef();

    const handleSignInClick = () => {
        setShowRegister(false);
        setShowLogin(true);
    };

    const handleCloseLogin = () => {
        setShowLogin(false);
    };

    const handleSignOutClick = () => {
        setShowLogin(false);
        setShowRegister(true);
    };

    const handleCloseRegister = () => {
        setShowRegister(false);
    };

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (modalRef.current && !modalRef.current.contains(event.target)) {
                setShowLogin(false);
                setShowRegister(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    return (
        <div className="home_all">
            <div className="nav">
                <img src={logo} alt="Profile"></img>
                <div className="sign">
                    <h4><button onClick={handleSignOutClick}>Sign up</button></h4>
                    <h4><button onClick={handleSignInClick}>Sign in</button></h4>
                </div>
            </div>
            <div className="font_all">

            <div className="font">
                <div className="left">
                    <div>
                        <div className="title">
                            <div>Welcome To</div>
                            <div className="gamess">PingPong Game</div>
                        </div>
                        <div className="text">
                            <div>The must-play experience that guarantees hours of fun.</div>
                            <div>Try it, and you'll be hooked!</div>
                        </div>
                    </div>
                    <div className="button">
                        <button onClick={handleSignInClick}>Play now</button>
                    </div>
                    <div className="waiting-container2">
                        <div className="ping-pong-animation2">
                            <div className="paddleleft2"></div>
                            <div className="ball2"></div>
                            <div className="paddleright2"></div>
                        </div>
                </div>  
                </div>
                <div className="right">
                    <img className="home1" src={home3} alt="Profile"></img>
                    <img className="home3" src={home1} alt="Profile"></img>
                </div>
            </div>
            </div>
            <div className="animation" ref={modalRef}>
                {(showLogin || showRegister) && (
                    <div className="overlays" onClick={() => { setShowLogin(false); setShowRegister(false); }}>
                        <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                            {showLogin && <Login onClose={handleCloseLogin} />}
                            {showRegister && <Register onClose={handleCloseRegister} />}
                        </div>
                    </div>
                )}
            </div>

        </div>
    );
}

export default Home;
