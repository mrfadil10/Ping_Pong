import { courtTheme, drawCourt, drawPaddle, drawBall } from '../court';
import './../GameCss/App.css';
import { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import api from "../../../api";
import WinComp from '../components/WinComp'
import MatchResult from '../components/MatchResult'
import LoseComp from '../components/LoseComp'
import useWebSocket from "react-use-websocket";
import { useData } from '../../../DatasContext';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { isSignedIn } from '../../../auth';
import { PlayersBar, TouchPad } from "../components/MatchParts";
import MatchHud from '../components/MatchHud';
import { play } from '../sound';
import { announceNewBadges } from '../../../components/badgeToasts';

const OnlineGame = () => {
    const location = useLocation();
    const { sender = null, receiver = null } = location.state || {};
    // const { color, round } = location.state || {};
	const {color} = useData();
	const {round} = useData();
    const [score_max, setScoreMax] = useState(round || 5);
    const navigate = useNavigate();
    const [winner, setWinner] = useState();
    const table_color = color || "#000";
    const theme = courtTheme(table_color);
    const canvasRef = useRef(null);
    const ballTrailRef = useRef([]);
    // const [socket, setSocket] = useState(null);
    const [gameState, setGameState] = useState({
        canvas: { width: 800, height: 500 },
        ball: { x: 400, y: 250, radius: 10 },
        paddles: {
            user1: { y: 200, height: 100 },
            user2: { y: 200, height: 100 }
        },
        scores: { user1: 0, user2: 0 },
        status: 'waiting', // waiting, running, finished
        winner: 'none'
    });

    const [username, setUsername] = useState(null);
    const [user, setUser] = useState(null);
    //======================== Check user if authed, then fetch the profile ========================
    
  
    const getUserProfile = async () => {
        try {
        const res = await api.get( `https://${window.location.hostname}/api/user/profile/`);
        setUsername(res.data.username);
        setUser(res.data);
        } catch { toast.error("Couldn't load your profile."); }
    };
  
    useEffect(() => {
      if (isSignedIn()) {
        getUserProfile();
      }
    }, []);
    //===============================================================================================
    const all_names = `${username}_${sender}_${receiver}`;
    let wsUrl = null;
    if (username) {
        const roomSegment = sender || receiver ? all_names : username;
        // The goal is fixed by the server when the room is created; players with the same goal are paired.
        wsUrl = `wss://${window.location.hostname}/api/ws/pong/${roomSegment}/?goal=${encodeURIComponent(round || 5)}`;
    }
        const { readyState, sendJsonMessage } = useWebSocket(wsUrl, {
        onMessage: (e) => {
            const data = JSON.parse(e.data);
            // console.log('data', data);
            setGameState(prevState => ({
                ...prevState,
                ...data,
            }));
            // If the server has determined the final score_max, update the score_max state
            if (data.score_max) {
                setScoreMax(data.score_max);
            }
        }
        }
    );
    // A rematch arrives as a new match number: forget the last result.
    const matchNo = gameState.match;
    useEffect(() => {
        setWinner(undefined);
        ballTrailRef.current = [];
    }, [matchNo]);

    // Redraw whenever the server sends a new state (renderGame reads the latest render's values).
    const renderRef = useRef(null);
    useEffect(() => {
        renderRef.current?.();
    }, [gameState]);

    // Sounds come from changes in the server's state: a flipped velocity is a bounce.
    const lastSoundState = useRef(null);
    useEffect(() => {
        const prev = lastSoundState.current;
        const { ball, scores, status } = gameState;
        lastSoundState.current = { vx: ball.velocityX, vy: ball.velocityY, s1: scores.user1, s2: scores.user2, status };
        if (!prev || status !== 'running') return;
        if (scores.user1 !== prev.s1 || scores.user2 !== prev.s2) play('point');
        else if (Math.sign(ball.velocityX) !== Math.sign(prev.vx)) play('paddle');
        else if (Math.sign(ball.velocityY) !== Math.sign(prev.vy)) play('wall');
        if (prev.status !== 'running') play('go');
    }, [gameState]);

    useEffect(() => {
        if (!winner) return undefined;
        play(winner === username ? 'win' : 'lose');
        // The server saves the result right after the last point; then check for new badges.
        const t = setTimeout(() => {
            api.get(`https://${window.location.hostname}/api/user/profile/`)
                .then((res) => announceNewBadges(res.data))
                .catch(() => {});
        }, 1200);
        return () => clearTimeout(t);
    }, [winner, username]);







    const renderGame = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Track ball motion trail (clear when ball resets to center)
        const bx = gameState.ball.x;
        const by = gameState.ball.y;
        const isReset = bx === canvas.width / 2 && by === canvas.height / 2;
        if (isReset) {
            ballTrailRef.current = [];
        } else {
            ballTrailRef.current.push({ x: bx, y: by });
            if (ballTrailRef.current.length > 7) {
                ballTrailRef.current.shift();
            }
        }

        drawCourt(ctx, canvas.width, canvas.height, theme, gameState.scores.user1, gameState.scores.user2);
        drawBall(ctx, bx, by, gameState.ball.radius, theme, ballTrailRef.current);
        drawPaddle(ctx, 5, gameState.paddles.user1.y, 10, gameState.paddles.user1.height, theme.p1, theme);
        drawPaddle(ctx, canvas.width - 15, gameState.paddles.user2.y, 10, gameState.paddles.user2.height, theme.p2, theme);
    };
    renderRef.current = renderGame;

    useEffect(() => {
        if (winner) return;
        let finishedWinner = null;
        if (gameState.scores.user1 == score_max) {
            finishedWinner = gameState.paddles.user1.name;
        } else if (gameState.scores.user2 == score_max) {
            finishedWinner = gameState.paddles.user2.name;
        }
        if (finishedWinner) setWinner(finishedWinner);
    }, [gameState.scores.user1, gameState.scores.user2, score_max, winner, gameState.paddles.user1.name, gameState.paddles.user2.name]);

    // After a result: random matches can queue again with the same goal (a fresh page, so a
    // fresh socket); matches between friends go back to the menu.
    const invited = Boolean(sender || receiver);
    const myRole = gameState.paddles.user1.name === username ? 'user1' : 'user2';
    const otherRole = myRole === 'user1' ? 'user2' : 'user1';
    const opponent = gameState.paddles[otherRole]?.name || 'Your opponent';

    // Rematch: both players ask; the server starts it once both have (see PongConsumer).
    const asked = gameState.rematch || [];
    const iAsked = asked.includes(myRole);
    const theyAsked = asked.includes(otherRole);
    const canRematch = gameState.status === 'finished' && !gameState.opponent_left;
    const rematchNote = gameState.opponent_left ? `${opponent} left, so a rematch isn't possible.`
        : theyAsked && !iAsked ? `${opponent} wants a rematch.`
        : iAsked ? `Waiting for ${opponent} to accept…` : undefined;
    const resultActions = [
        ...(canRematch ? [{
            label: iAsked ? "Rematch requested" : theyAsked ? "Accept rematch" : "Rematch",
            primary: true, disabled: iAsked,
            onClick: () => sendJsonMessage({ type: 'rematch' }),
        }] : []),
        ...(invited ? [] : [{ label: "Find new match", primary: !canRematch, onClick: () => navigate('/randomlyGame', { state: location.state }) }]),
        { label: "Game menu", primary: invited && !canRematch, onClick: () => navigate('/game') },
    ];

    // Sent by the server once the result is saved: the rating change for each side.
    const myRating = gameState.ratings?.[myRole];

    const cancelled = gameState.status === 'quit' && !winner
        && gameState.scores.user1 != score_max && gameState.scores.user2 != score_max;
    useEffect(() => {
        if (!cancelled) return;
        const timer = setTimeout(() => navigate('/game'), 3000);
        return () => clearTimeout(timer);
    }, [cancelled, navigate]);

    const setTouchKey = (key, active) => {
        setKeysPressed((prev) => {
            const next = new Set(prev);
            if (active) next.add(key);
            else next.delete(key);
            return next;
        });
    };

    //--------------------------------- Keyboard Controls ---------------------------------
    const [keysPressed, setKeysPressed] = useState(new Set());

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                setKeysPressed(prev => {
                    const newKeys = new Set(prev);
                    newKeys.add(e.key);
                    return newKeys;
                });
            }
        };

        const handleKeyUp = (e) => {
            if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                setKeysPressed(prev => {
                    const newKeys = new Set(prev);
                    newKeys.delete(e.key);
                    return newKeys;
                });
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
        };
    }, []);

    // Tell the server which way the paddle is held; it moves the paddle at a fixed speed.
    const direction = keysPressed.has('ArrowUp') === keysPressed.has('ArrowDown')
        ? 'none'
        : (keysPressed.has('ArrowUp') ? 'up' : 'down');
    useEffect(() => {
        if (readyState !== 1) return;
        sendJsonMessage({ type: 'paddle_input', direction });
    }, [direction, readyState, sendJsonMessage]);
    //--------------------------------- Keyboard Controls ---------------------------------
   
    // const handleKeyDown = (e) => {
    //     let direction;
    //     if (e.key === 'ArrowUp') {
    //         direction = 'up';
    //     } else if (e.key === 'ArrowDown') {
    //         direction = 'down';
    //     } else {
    //         return;
    //     }
    //     sendJsonMessage( {
    //         type: 'paddle_move',
    //         direction: direction
    //     });
    // };
    // useEffect(() => {
    //     window.addEventListener('keydown', handleKeyDown);
    //     return () => {
    //         window.removeEventListener('keydown', handleKeyDown);
    //     };
    // }, [data, readyState]);


    const [dots, setDots] = useState(0);
    useEffect(() => {
        const interval = setInterval(() => {
            setDots(prev => (prev + 1) % 4);
        }, 500);
        return () => clearInterval(interval);
    }, []);

    // Between a match and its rematch the server says "waiting" too; keep the table on screen.
    const rematchStarting = gameState.status === 'waiting' && gameState.match > 1;
    if (gameState.status === 'waiting' && !rematchStarting) {
        return (
            <>
                <div className="waiting-container">
                    <canvas ref={canvasRef} width="0" height="0"></canvas>
                    <div className="ping-pong-animation">
                        <div className="paddleleft"></div>
                        <div className="ball"></div>
                        <div className="paddleright"></div>
                    </div>
                    <h1 className="waiting-text">
                        Waiting for Player 2 {'.'.repeat(dots)}
                    </h1>
                    <p className="text">Get ready for the match!</p>
                </div>  
            </>);
    } else if (gameState.status === 'quit') {
        return (
            <>
                <div className="pong-game-container">
                    <canvas ref={canvasRef} width="0" height="0"></canvas>
                    <div className='winlose'>
                        {cancelled && <MatchResult outcome="neutral" obj={user || { username }} title="Cancelled"
                            kicker="Your opponent left before the start" note="No result was recorded. Back to the game menu…" />}
                        {winner && (winner === username
                            ? <WinComp obj={user} rating={myRating} text={"YOU WIN"} kicker="Your opponent left the match" actions={resultActions} />
                            : <LoseComp obj={user} rating={myRating} text={"YOU LOSE"} kicker="You left the match" actions={resultActions} />)}
                    </div>
                </div>
            </>
        );
    } else {
        const baseImagePath = "/media/";
        const imagePath1 = gameState.paddles.user1.photo; 
        const imagePath2 = gameState.paddles.user2.photo; 
        const im_us1 = `${baseImagePath}${imagePath1}`;
        const im_us2 = `${baseImagePath}${imagePath2}`;
        const myScore = gameState.paddles.user2.name === username
            ? [gameState.scores.user2, gameState.scores.user1]
            : [gameState.scores.user1, gameState.scores.user2];
        const isServingPause =
            (gameState.status === 'running' || rematchStarting) &&
            gameState.ball.x === 400 &&
            gameState.ball.y === 250 &&
            gameState.scores.user1 === 0 &&
            gameState.scores.user2 === 0;
        return (
            <>
                {winner && (
                    <div className='winlose'>
                        {winner === username
                            ? <WinComp obj={user} rating={myRating} text={"YOU WIN"} score={myScore} note={rematchNote} actions={resultActions} />
                            : <LoseComp obj={user} rating={myRating} text={"YOU LOSE"} score={myScore} note={rematchNote} actions={resultActions} />}
                    </div>
                )}
                <div className="pong-game-container">
                    <PlayersBar
                        left={{ name: gameState.paddles.user1.name, avatar: imagePath1 ? im_us1 : null }}
                        right={{ name: gameState.paddles.user2.name, avatar: imagePath2 ? im_us2 : null }}
                    />
                    <MatchHud goal={gameState?.score_max} controls={[{ who: "You", keys: ["↑", "↓"] }]} confirmLeave="Leaving now counts as a forfeit. Leave the match?" />
                    <div className="game-container">
                        <canvas ref={canvasRef} width="800" height="500" id="pong"></canvas>
                        {isServingPause && <div className="ready-banner">{gameState.match > 1 ? `REMATCH ${gameState.match - 1}` : "GET READY!"}</div>}
                        <TouchPad groups={[{ label: null, name: "Move paddle", onHold: (dir, down) => setTouchKey(dir === "up" ? 'ArrowUp' : 'ArrowDown', down) }]} />
                    </div>
                </div>
            </>
        );
    }
};

// Keyed by navigation, so "Find new match" (same route) starts over with a new socket.
const OnlineGameRoute = () => <OnlineGame key={useLocation().key} />;

export default OnlineGameRoute;