(function () {
    let hintsAvailable = 0;
    let hintsUsed = 0;
    let lastHintTimestamp = 0;
    let hintTimerInterval = null;
    let hintTimeLeft = 30;
    let gameActive = false;
    const MAX_HINTS = 3;
    const HINT_INTERVAL = 30;

    function updateHintDisplay() {
        const hintCounter = document.getElementById('hint-counter');
        const hintImage = document.getElementById('hint-image');

        if (hintCounter) {
            const timeDisplay = hintTimeLeft < 10 ? `00:0${hintTimeLeft}` : `00:${hintTimeLeft}`;
            hintCounter.textContent = `Hints: ${hintsAvailable} | ${timeDisplay}`;
            hintCounter.style.display = 'block';
        }

        // Update hint image overlay based on hints used
        if (hintImage && hintsUsed > 0) {
            const currentQuiz = window.Game && window.Game.getCurrentQuiz();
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

        if (hintsAvailable === 0) {
            fetch('/hint/led/on', { method: 'POST' })
                .catch(e => console.error('Failed to turn hint LED on:', e));
        } else {
            fetch('/hint/led/off', { method: 'POST' })
                .catch(e => console.error('Failed to turn hint LED off:', e));
        }
    }

    function startHintTimer() {
        clearInterval(hintTimerInterval);
        gameActive = true;
        hintTimeLeft = HINT_INTERVAL;
        updateHintDisplay();
        updateHintLed();

        hintTimerInterval = setInterval(() => {
            hintTimeLeft--;
            updateHintDisplay();

            // Timer reached 0 - add a new hint
            if (hintTimeLeft <= 0) {
                if (hintsAvailable < MAX_HINTS) {
                    hintsAvailable++;
                    console.log(`Hint available: ${hintsAvailable}/${MAX_HINTS}`);

                    fetch('/hint/led/blink', { method: 'POST' })
                        .then(() => {
                            // After blink, update LED state (will turn off since hints > 0)
                            setTimeout(() => updateHintLed(), 3000);
                        })
                        .catch(e => console.error('Failed to blink hint LED:', e));

                    updateHintDisplay();

                    if (hintsAvailable < MAX_HINTS) {
                        hintTimeLeft = HINT_INTERVAL;
                    } else {
                        clearInterval(hintTimerInterval);
                    }
                } else {
                    clearInterval(hintTimerInterval);
                }
            }
        }, 1000);
    }

    function useHint() {
        if (!window.Game || !window.Game.isActive()) {
            return;
        }

        // Check if hints are available
        if (hintsAvailable <= 0) {
            console.log('No hints available yet');
            return;
        }

        if (hintsUsed >= MAX_HINTS) {
            console.log('All hints already used');
            return;
        }

        // Use a hint
        hintsAvailable--;
        hintsUsed++;
        console.log(`Hint used: ${hintsUsed}/${MAX_HINTS}, Available: ${hintsAvailable}`);

        updateHintDisplay();
        updateHintLed();
    }

    function resetHints() {
        hintsAvailable = 0;
        hintsUsed = 0;
        clearInterval(hintTimerInterval);
        startHintTimer();
    }

    function stopHintTimer() {
        gameActive = false;
        clearInterval(hintTimerInterval);
        hintsAvailable = 0;
        hintsUsed = 0;
        hintTimeLeft = 30;

        // Hide hint display
        const hintCounter = document.getElementById('hint-counter');
        if (hintCounter) {
            hintCounter.style.display = 'none';
        }

        const hintImage = document.getElementById('hint-image');
        if (hintImage) {
            hintImage.style.display = 'none';
        }
    }

    function handleButtonPress(data) {
        if (data.pressed && data.timestamp > lastHintTimestamp) {
            lastHintTimestamp = data.timestamp;
            useHint();
        }
    }

    window.HintButton = {
        handleButtonPress,
        showNextHint: useHint,
        resetHints,
        stopHintTimer,
        getHintLevel: () => hintsUsed,
        getMaxHints: () => MAX_HINTS
    };
})();
