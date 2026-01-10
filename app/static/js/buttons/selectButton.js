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
        .then(r => r.json())
        .then(data => console.log('Select LED on (main menu):', data));

    stopMainMenuLED();

    mainMenuLEDInterval = setInterval(() => {
        fetch('/select/led/blink', { method: 'POST' })
            .then(r => r.json())
            .then(data => console.log('Select LED periodic blink:', data));
    }, 30000);
}

function stopMainMenuLED() {
    if (mainMenuLEDInterval) {
        clearInterval(mainMenuLEDInterval);
        mainMenuLEDInterval = null;
    }
}

function handleSelectButton(data) {
    console.log('Select button pressed:', data);

    resetInactivityTimer();

    if (data.timestamp <= lastSelectTimestamp) {
        console.log('Select button: ignoring old timestamp');
        return;
    }
    lastSelectTimestamp = data.timestamp;
    if (selectButtonDebounce) {
        console.log('Select button debounced');
        return;
    }
    selectButtonDebounce = true;
    setTimeout(() => { selectButtonDebounce = false; }, DEBOUNCE_DELAY);

    if (window._closeGuidePopup) {
        window._closeGuidePopup();
    }

    const currentPhase = getCurrentPhase();
    const gameActive = isActive();

    console.log('Current state - gameActive:', gameActive, 'currentPhase:', currentPhase);

    if (currentPhase === 'main-menu') {
        console.log('Select button: going to continents from main menu');
        setPhase('continents');
        return;
    }

    if (currentPhase === 'info') {
        console.log('Select button: starting game from info screen');
        handleInfoSelection();
        return;
    }

    if (currentPhase === 'selected-continent') {
        console.log('Selected continent option confirmed');
        handleSelectedContinentSelection();
        return;
    }

    if (currentPhase === 'menu') {
        console.log('Menu selection confirmed');
        handleMenuSelection();
        return;
    }

    if (currentPhase === 'result') {
        console.log('Moving to menu from result screen');
        setPhase('menu');
        return;
    }

    if (currentPhase === 'highlight-animal') {
        return;
    }

    if (gameActive && currentPhase === 'grid-game') {
        console.log('Submitting grid answer');
        submitGridAnswer();
        return;
    }

    if (gameActive && currentPhase === 'answer') {
        console.log('Submitting answer');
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
        console.log('DEBUG: Enter key pressed - triggering select button');
        handleSelectButton({ timestamp: Date.now(), pressed: true });
    }
});

export {
    handleButtonPress,
    handleSelectButton,
    startMainMenuLED,
    stopMainMenuLED
};
