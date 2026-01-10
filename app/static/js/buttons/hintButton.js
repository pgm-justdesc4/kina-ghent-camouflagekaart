import { isActive, getCurrentQuiz, getCurrentPhase } from '../game/main.js';
import { reset as resetInactivityTimer } from '../game/inactivity.js';

let hintsUsed = 0;
let lastHintTimestamp = 0;
let hintTimerInterval = null;
let hintTimeLeft = 0;
let gameActive = false;
let onCooldown = false;
const MAX_HINTS = 3;
const COOLDOWN_TIME = 15;

function updateHintDisplay() {
    const hintCounter = document.getElementById('hint-counter');
    const hintIndicator = document.querySelector('.counter-wrapper--hints .counter-indicator');
    const hintImage = document.getElementById('hint-image');

    if (hintCounter) {
        const hintsRemaining = MAX_HINTS - hintsUsed;
        hintCounter.textContent = `Hints: ${hintsRemaining}`;
        hintCounter.style.display = 'block';
    }

    if (hintIndicator) {
        if (hintsUsed >= MAX_HINTS) {
            hintIndicator.style.opacity = 0.3;
        } else if (onCooldown && hintTimeLeft > 0) {
            const progress = 1 - (hintTimeLeft / COOLDOWN_TIME);
            const opacity = 0.3 + (progress * 0.7);
            hintIndicator.style.opacity = opacity;
        } else {
            hintIndicator.style.opacity = 1;
        }
    }

    if (hintImage && hintsUsed > 0) {
        const currentQuiz = getCurrentQuiz();
        if (currentQuiz && currentQuiz.hints && currentQuiz.hints[hintsUsed - 1]) {
            hintImage.src = currentQuiz.hints[hintsUsed - 1];
            hintImage.style.display = 'block';
        }
    } else if (hintImage) {
        hintImage.style.display = 'none';
    }
}

function updateHintLed() {
    if (!gameActive) {
        return;
    }

    if (onCooldown || hintsUsed >= MAX_HINTS) {
        fetch('/hint/led/on', { method: 'POST' })
            .catch(e => console.error('Failed to turn hint LED on:', e));
    } else {
        fetch('/hint/led/off', { method: 'POST' })
            .catch(e => console.error('Failed to turn hint LED off:', e));
    }
}

function startCooldown() {
    if (hintsUsed >= MAX_HINTS) {
        return;
    }

    onCooldown = true;
    hintTimeLeft = COOLDOWN_TIME;
    updateHintDisplay();
    updateHintLed();

    clearInterval(hintTimerInterval);
    hintTimerInterval = setInterval(() => {
        hintTimeLeft--;
        updateHintDisplay();

        if (hintTimeLeft <= 0) {
            onCooldown = false;
            clearInterval(hintTimerInterval);
            updateHintDisplay();
            updateHintLed();

            fetch('/hint/led/blink', { method: 'POST' })
                .then(() => {
                    setTimeout(() => updateHintLed(), 3000);
                })
                .catch(e => console.error('Failed to blink hint LED:', e));
        }
    }, 1000);
}

function useHint() {
    if (!isActive()) {
        return;
    }

    resetInactivityTimer();

    const currentPhase = getCurrentPhase();
    if (currentPhase !== 'grid-game') {
        return;
    }

    if (onCooldown) {
        console.log('Hint on cooldown');
        return;
    }

    if (hintsUsed >= MAX_HINTS) {
        console.log('All hints already used');
        return;
    }

    hintsUsed++;
    console.log(`Hint used: ${hintsUsed}/${MAX_HINTS}`);

    updateHintDisplay();
    startCooldown();
}

function resetHints() {
    hintsUsed = 0;
    onCooldown = false;
    hintTimeLeft = 0;
    clearInterval(hintTimerInterval);
    gameActive = true;
    updateHintDisplay();
    updateHintLed();
}

function stopHintTimer() {
    gameActive = false;
    clearInterval(hintTimerInterval);
    hintsUsed = 0;
    onCooldown = false;
    hintTimeLeft = 0;

    const hintImage = document.getElementById('hint-image');
    if (hintImage) {
        hintImage.style.display = 'none';
    }

    // const hintCounter = document.getElementById('hint-counter');
    // if (hintCounter) {
    //     hintCounter.style.display = 'none';
    // }

    fetch('/hint/led/off', { method: 'POST' })
        .catch(e => console.error('Failed to turn hint LED off:', e));
}

function handleButtonPress(data) {
    if (data.pressed && data.timestamp > lastHintTimestamp) {
        lastHintTimestamp = data.timestamp;
        useHint();
    }
}

// DEBUG: H key for hint
document.addEventListener('keydown', (event) => {
    if (event.key === 'h' || event.key === 'H') {
        useHint();
    }
});

function getHintLevel() {
    return hintsUsed;
}

function getMaxHints() {
    return MAX_HINTS;
}

export {
    handleButtonPress,
    useHint as showNextHint,
    resetHints,
    stopHintTimer,
    getHintLevel,
    getMaxHints
};
