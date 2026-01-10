import * as Globals from './globalVariables.js';

// Callbacks will be set by phases module to avoid circular dependency
let setPhaseCallback = null;
let handleQuizTimeoutCallback = null;
let handleGridTimeoutCallback = null;

export function setCallbacks(setPhase, handleQuizTimeout, handleGridTimeout) {
    setPhaseCallback = setPhase;
    handleQuizTimeoutCallback = handleQuizTimeout;
    handleGridTimeoutCallback = handleGridTimeout;
}

function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins < 10 ? "0" : ""}${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

export function start(duration) {
    const timerInterval = Globals.get('timerInterval');
    clearInterval(timerInterval);

    let timeLeft = duration;
    Globals.set('currentTimeLeft', timeLeft);
    const display = document.getElementById("timer");

    if (display) {
        display.textContent = formatTime(timeLeft);
    }

    const newTimerInterval = setInterval(() => {
        timeLeft--;
        Globals.set('currentTimeLeft', timeLeft);
        if (display) {
            display.textContent = formatTime(timeLeft);
        }

        const currentPhase = Globals.get('currentPhase');

        if (timeLeft === 119 && currentPhase === 'quiz') {
            if (setPhaseCallback) {
                setPhaseCallback('answer');
            }
        }

        if (timeLeft <= 0) {
            clearInterval(newTimerInterval);
            if (display) {
                display.textContent = "00:00";
            }

            if (currentPhase === 'answer' || currentPhase === 'quiz') {
                if (handleQuizTimeoutCallback) {
                    handleQuizTimeoutCallback();
                }
            } else if (currentPhase === 'grid-game') {
                if (handleGridTimeoutCallback) {
                    handleGridTimeoutCallback();
                }
            }
        }
    }, 1000);

    Globals.set('timerInterval', newTimerInterval);
}

export { formatTime };
