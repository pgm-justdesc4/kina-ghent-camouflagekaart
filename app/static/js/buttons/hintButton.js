(function () {
    let hintLevel = 0;
    let lastHintTimestamp = 0;
    const MAX_HINTS = 3;

    function updateHintDisplay() {
        const hintCounter = document.getElementById('hint-counter');
        const hintImage = document.getElementById('hint-image');

        if (hintCounter) {
            const remainingHints = MAX_HINTS - hintLevel;
            hintCounter.textContent = `Hints: ${remainingHints}`;
            hintCounter.style.display = 'block';
        }

        // Update hint image overlay
        if (hintImage && hintLevel > 0) {
            const currentQuiz = window.Game && window.Game.getCurrentQuiz();
            if (currentQuiz && currentQuiz.hints && currentQuiz.hints[hintLevel - 1]) {
                hintImage.src = currentQuiz.hints[hintLevel - 1];
                hintImage.style.display = 'block';
            }
        } else if (hintImage) {
            hintImage.style.display = 'none';
        }
    }

    function showNextHint() {
        // Check if game is active
        if (!window.Game || !window.Game.isActive()) {
            console.log('Game not active, hint button ignored');
            return;
        }

        if (hintLevel >= MAX_HINTS) {
            console.log('Maximum hints reached');
            return;
        }

        hintLevel++;
        console.log(`Hint ${hintLevel}/${MAX_HINTS} shown`);
        updateHintDisplay();
    }

    function resetHints() {
        hintLevel = 0;
        updateHintDisplay();
    }

    function handleButtonPress(data) {
        if (data.pressed && data.timestamp > lastHintTimestamp) {
            lastHintTimestamp = data.timestamp;
            showNextHint();
        }
    }

    document.addEventListener('game:end', resetHints);
    document.addEventListener('game:start', resetHints);

    window.HintButton = {
        handleButtonPress,
        showNextHint,
        resetHints,
        getHintLevel: () => hintLevel,
        getMaxHints: () => MAX_HINTS
    };
})();