import { useState, useEffect } from "react"
import axios from "axios";
import api from "../api"
import { Navigate, useNavigate } from "react-router-dom"
import "../style/Login.css"
import { markSignedIn } from "../auth"
import LoadingIndicator from "../components/LoadingIndicator"
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import Register from "../pages/Register"
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';


// 429 from the login rate limits: say how long to wait instead of "wrong password".
function tooManyAttempts(error) {
  if (error?.response?.status !== 429) return null;
  const wait = Number(error.response.headers?.["retry-after"]);
  return `Too many attempts. Try again in ${Number.isFinite(wait) && wait > 0 ? `${Math.ceil(wait)} seconds` : "a minute"}.`;
}

function Login() {
  
  const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;


  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate();
  const [usernameError, setUsernameError] = useState(false);
  const [passwordError, setPasswordError] = useState(false);
  const [error, setError] = useState("");
  const [showRegister, setShowRegister] = useState(false);
  const [showLogin, setShowLogin] = useState(true);
  const [code, setCode] = useState("");
  const [step, setStep] = useState(1);


  const handleSignOutClick = () => {
    setShowLogin(false);
    setShowRegister(true);
  };

  const handleSubmit = async (e) => {
    setUsernameError(false);
    setPasswordError(false);
    
    if (!username) {
      toast.error("Username is required");
      setUsernameError(true);
      e.preventDefault();
      return;
    }
    if (!password) {
      toast.error("Password is required");
      setPasswordError(true);
      e.preventDefault();
      return;
    }
    setLoading(true);
    e.preventDefault();
    try {
      // Password is checked here, but tokens only come back from verify_code.
      const res = await axios.post(`https://${window.location.hostname}/api/token/`, {username, password});
      setStep(2);
      if (res.data?.dev_code) {
        setCode(res.data.dev_code);
        toast.info(`Dev 2FA code: ${res.data.dev_code}`);
      }
    } catch (error) {
      toast.error(tooManyAttempts(error) || "Username or Password incorrect. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSubmit(e);
       // Appel de handleSubmit
    }
  };

  const handleKeyPress2 = (e) => {
    if (e.key === 'Enter') {
      verifyCode(e);
       // Appel de handleSubmit
    }
  };

  // The Google button hands us an ID token; the server checks it and sets the session cookies.
  const handleGoogleLoginSuccess = async (response) => {
    try {
      await api.post(`https://${window.location.hostname}/api/auth/google/`, {
        id_token: response.credential,
      });
      markSignedIn();
      navigate('/Profil');
    } catch (error) {
      toast.error(tooManyAttempts(error) || error?.response?.data?.error || "Google sign-in failed. Please try again.");
    }
  };

    const verifyCode = () => {
      axios.post(`https://${window.location.hostname}/api/verify_code/`, { username, code })
          .then(response => {
              markSignedIn(); // the session cookies were set by the response
              toast.success("Login success!");
              navigate("/Profil")
          })
          .catch(error => {
              toast.error(tooManyAttempts(error) || "Invalid or expired code");
          });
  };

  return (
    <div>
      <div>
        {showLogin && (
          <div className="blockl_all">
            <div className="block">
              <h1 className="create">Login to your account</h1>
              <div className="container">
                <div className="high">
                  <div className="pair">
                    <h4 className="username">Username</h4>
                    <input
                      className={`username ${usernameError ? 'input-error' : ''}`}
                      type="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      onKeyPress={handleKeyPress}
                      placeholder="Enter your username"
                    ></input>
                  </div>
                  <div className="pair">
                    <h4>Password</h4>
                    <input
                      className={`password ${passwordError ? 'input-error' : ''}`}
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onKeyPress={handleKeyPress}
                      placeholder="Enter your password"
                    ></input>
                    {/* <h4 className="forgot"><a href="#">forgot password?</a></h4> */}
                  </div>
                </div>
                <div className="low">
                  <h4>
                    <button className="login" onClick={handleSubmit}>
                      <h4>Login</h4>
                    </button>
                  </h4>
                  {error && <p className="error-message">{error}</p>}
                  {loading && <div className="spinner"></div>}

                  <div className="too_low">
                    <div className="sign">
                      <h4>Don't have an account?</h4>
                      <h4>
                        <button onClick={handleSignOutClick}>Sign up</button>
                      </h4>
                    </div>
                    <div>
                    {GOOGLE_CLIENT_ID && (
                      <div className="google-signin">
                        <span className="google-signin__or">or</span>
                        <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
                          <GoogleLogin
                            onSuccess={handleGoogleLoginSuccess}
                            onError={() => toast.error("Google sign-in failed. Please try again.")}
                            theme="filled_black"
                            text="continue_with"
                            shape="rectangular"
                            width="320"
                          />
                        </GoogleOAuthProvider>
                      </div>
                    )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
        {showRegister && (
          <div className="overlay">
            <Register />
          </div>
        )}
      </div>
      {step === 2 && (
        <div className="verifyFA">
          <div className="content">

            <div ><h1>Verification Code</h1></div>
                    <div className="codess">
                      <input
                        type="text"
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        onKeyPress={handleKeyPress2}
                        placeholder="Verification Code"
                        />
                      <button onClick={verifyCode}>Verify</button>
                    </div>
                </div>
          </div>
            )}
    </div>
  );
}

export default Login;
