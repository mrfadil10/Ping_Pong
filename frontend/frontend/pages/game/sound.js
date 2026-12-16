// Small synthesized sound effects for matches (no audio files). Muting is remembered.
import { useSyncExternalStore } from "react";

const STORAGE_KEY = "pong_muted";
let audio = null;
let muted = localStorage.getItem(STORAGE_KEY) === "1";
const listeners = new Set();

export function isMuted() {
    return muted;
}

export function setMuted(value) {
    muted = Boolean(value);
    localStorage.setItem(STORAGE_KEY, muted ? "1" : "0");
    listeners.forEach((fn) => fn());
}

export function toggleMuted() {
    setMuted(!muted);
}

// [muted, toggle] for components
export function useMuted() {
    const value = useSyncExternalStore(
        (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
        isMuted,
    );
    return [value, toggleMuted];
}

// Each sound is a list of notes: [frequency Hz, start s, length s, wave, volume]
const SOUNDS = {
    paddle: [[520, 0, 0.06, "square", 0.08]],
    wall: [[300, 0, 0.04, "triangle", 0.12]],
    count: [[440, 0, 0.09, "sine", 0.18]],
    go: [[880, 0, 0.18, "sine", 0.2]],
    point: [[660, 0, 0.08, "square", 0.07], [440, 0.08, 0.14, "square", 0.07]],
    win: [[523, 0, 0.12, "triangle", 0.18], [659, 0.12, 0.12, "triangle", 0.18], [784, 0.24, 0.12, "triangle", 0.18], [1047, 0.36, 0.3, "triangle", 0.18]],
    lose: [[392, 0, 0.16, "triangle", 0.18], [330, 0.16, 0.16, "triangle", 0.18], [262, 0.32, 0.36, "triangle", 0.18]],
};

export function play(name) {
    if (muted || !SOUNDS[name]) return;
    // Browsers only allow audio after the player has interacted with the page; before
    // that (e.g. the countdown right after a page load) stay silent instead of warning.
    if (!audio && navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    try {
        audio = audio || new (window.AudioContext || window.webkitAudioContext)();
        if (audio.state === "suspended") audio.resume();
        const now = audio.currentTime;
        for (const [freq, start, length, wave, volume] of SOUNDS[name]) {
            const osc = audio.createOscillator();
            const gain = audio.createGain();
            osc.type = wave;
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(volume, now + start);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + start + length);
            osc.connect(gain).connect(audio.destination);
            osc.start(now + start);
            osc.stop(now + start + length + 0.02);
        }
    } catch {
        // No audio available (old browser, blocked autoplay): play silently.
    }
}
