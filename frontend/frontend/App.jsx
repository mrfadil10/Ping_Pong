import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import "./App.css";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Login from "./pages/Login";
import Profil from "./pages/Profil";
import Home from "./pages/Home";
import Logout from "./pages/Logout";
import NotFound from "./pages/NotFound";
import UserProfil from "./pages/UserProfil";
import Settings from "./pages/Settings";
import LBoard from "./pages/LeaderBoard";
import RestoreAccount from "./pages/RestoreAccount";
import DataRights from "./pages/DataRights";
import ProtectedRoute from "./components/ProtectedRoute";
import ChatComp from './pages/idryab/chat/chat';
import Navcon from "./components/Navcon";
import Notification from "./components/Notification";
// Game
import Game_Pages from './pages/game/GamePages/firstPage';
import Locale_Game from './pages/game/GamePages/localeGame';
import Solo_Game from './pages/game/GamePages/soloGame';
import Online_Game from './pages/game/GamePages/onlineGame';
import Show from './pages/game/GamePages/tournament/show';
import TournamentSetup from './pages/game/GamePages/tournament/TournamentSetup';
import Tournament from './pages/game/GamePages/tournament/tournament';
import Stats from './pages/Stats';
import GameInvite from "./pages/idryab/GameInvite/gameInvite";
// Game

//import DatasContext
import { DatasProvider } from './DatasContext'
import TopBar from './components/topbar/TopBar'
import { useShowsNav } from './components/useShowsNav'

function TopBarSlot() {
  return useShowsNav() ? <TopBar /> : null;
}


function App() {
  return (
    <div className="app_special">
      <DatasProvider>

        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <div>
        {/* The only toast container: pages just call toast(). It is fixed-positioned, and kept
            out of the last slot of .app_special, which the page content fills. */}
        <ToastContainer theme="dark" newestOnTop limit={4} />

        <ProtectedRoute redirect={false}>

          <Navcon/>
          <div className="nofis">
            <Notification/>
          </div>
          <div className="nofis">
            <GameInvite/>
          </div>
        </ProtectedRoute>
        </div>
        <div>
          <ProtectedRoute redirect={false}><TopBarSlot /></ProtectedRoute>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/Profil" element={<ProtectedRoute><Profil/></ProtectedRoute>} />
            <Route path="/friend_profile/:username" element={<ProtectedRoute><UserProfil/></ProtectedRoute>} />
            <Route path="/Settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
            <Route path="/LeaderBoard" element={<ProtectedRoute><LBoard /></ProtectedRoute>} />
            <Route path="/RestoreAccount" element={<ProtectedRoute><RestoreAccount /></ProtectedRoute>} />
            <Route path="/PrivacyPolicy" element={<ProtectedRoute><DataRights /></ProtectedRoute>} />
            <Route path="/DataRights" element={<ProtectedRoute><DataRights /></ProtectedRoute>} />
            <Route path="/Chat" element={<ProtectedRoute><ChatComp /></ProtectedRoute>} />
            <Route path="*" element={<ProtectedRoute><NotFound /></ProtectedRoute>} />
            {/* Game */}
            <Route path="/localeGame" element={<ProtectedRoute><Locale_Game /></ProtectedRoute>} />
            <Route path="/soloGame" element={<ProtectedRoute><Solo_Game /></ProtectedRoute>} />
            <Route path="/randomlyGame" element={<ProtectedRoute><Online_Game /></ProtectedRoute>} />
            <Route path="/game" element={<ProtectedRoute><Game_Pages /></ProtectedRoute>} />
            {/* Game Tournament */}
            <Route path="/tournamentSetup" element={<ProtectedRoute><TournamentSetup /></ProtectedRoute>} />
            <Route path="/show" element={<ProtectedRoute><Show/></ProtectedRoute>} />
            <Route path="/tournament" element={<ProtectedRoute><Tournament /></ProtectedRoute>} />
            {/* Game Bonus */}
            <Route path="/Stats" element={<ProtectedRoute><Stats /></ProtectedRoute>} />
            <Route path="/Stats/:username" element={<ProtectedRoute><Stats /></ProtectedRoute>} />
            <Route path="/Dashboard" element={<Navigate to="/Stats" replace />} />
          </Routes>
        </div>
        </BrowserRouter>
      </DatasProvider>
    </div>
  );
}

export default App;
