import { isActive, getCurrentPhase } from '../game/main.js';
import { reset as resetInactivityTimer } from '../game/inactivity.js';
import { setPhase } from '../game/phases.js';
import { submitAnswer as submitQuizAnswer } from '../game/variants/choicesGame.js';
import { submitAnswer as submitGridAnswer } from '../game/variants/gridGame.js';
import { handleInfoSelection, handleMenuSelection, handleSelectedContinentSelection } from '../game/navigation.js';

// Debounce to prevent multiple rapid presses
let selectButtonDebounce = false;
let lastSelectTimestamp = 0;
const DEBOUNCE_DELAY = 500;

let mainMenuLEDInterval = null;

function startMainMenuLED() {
    fetch('/select/led/on', { method: 'POST' })
        .then(r => r.json());

    stopMainMenuLED();

    mainMenuLEDInterval = setInterval(() => {
        fetch('/select/led/blink', { method: 'POST' })
            .then(r => r.json());
    }, 30000);
}

function stopMainMenuLED() {
    if (mainMenuLEDInterval) {
        clearInterval(mainMenuLEDInterval);
        mainMenuLEDInterval = null;
    }
}

function handleSelectButton(data) {

    resetInactivityTimer();

    if (data.timestamp <= lastSelectTimestamp) {
        return;
    }
    lastSelectTimestamp = data.timestamp;
    if (selectButtonDebounce) {
        return;
    }
    selectButtonDebounce = true;
    setTimeout(() => { selectButtonDebounce = false; }, DEBOUNCE_DELAY);

    if (window._closeGuidePopup) {
        window._closeGuidePopup();
    }

    const currentPhase = getCurrentPhase();
    const gameActive = isActive();

    if (currentPhase === 'main-menu') {
        setPhase('continents');
        return;
    }

    if (currentPhase === 'info') {
        handleInfoSelection();
        return;
    }

    if (currentPhase === 'selected-continent') {
        handleSelectedContinentSelection();
        return;
    }

    if (currentPhase === 'menu') {
        handleMenuSelection();
        return;
    }

    if (currentPhase === 'result') {
        setPhase('menu');
        return;
    }

    if (currentPhase === 'highlight-animal') {
        return;
    }

    if (gameActive && currentPhase === 'grid-game') {
        submitGridAnswer();
        return;
    }

    if (gameActive && currentPhase === 'answer') {
        submitQuizAnswer();
        return;
    }
}

function handleButtonPress(data) {
    if (data.pressed) {
        handleSelectButton(data);
    }
}

// DEBUG: Enter key handler
document.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
        handleSelectButton({ timestamp: Date.now(), pressed: true });
    }
});

export {
    handleButtonPress,
    handleSelectButton,
    startMainMenuLED,
    stopMainMenuLED
};
