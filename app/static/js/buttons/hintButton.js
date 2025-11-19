(function () {
    let hintLevel = 0;
    let lastHintTimestamp = 0;
    const MAX_HINTS = 3;

    const hintImages = {
        'CamouflageDier': [
            '/static/images/CamouflageBlur1.png',
            '/static/images/CamouflageBlur2.png',
            '/static/images/CamouflageBlur3.png'
        ]
    };

    function updateHintDisplay() {
        const hintCounter = document.getElementById('hint-counter');
        const hintImage = document.getElementById('hint-image');

        if (hintCounter) {
            if (hintLevel > 0) {
                hintCounter.textContent = `${hintLevel}/${MAX_HINTS}`;
                hintCounter.style.display = 'block';
            } else {
                hintCounter.style.display = 'none';
            }
        }

        // Update hint image overlay
        if (hintImage && hintLevel > 0) {
            // currently hardcoded to CamouflageDier, expand later
            hintImage.src = hintImages['CamouflageDier'][hintLevel - 1];
            hintImage.classList.add('show');
        } else if (hintImage) {
            hintImage.classList.remove('show');
        }
    }

    function showNextHint() {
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