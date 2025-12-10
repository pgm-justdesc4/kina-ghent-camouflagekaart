(function () {

    // Debounce to prevent multiple rapid presses
    let selectButtonDebounce = false;
    let lastSelectTimestamp = 0;
    const DEBOUNCE_DELAY = 500;

    let mainMenuLEDInterval = null;

    function startMainMenuLED() {
        fetch('/select/led/on', { method: 'POST' })
            .then(r => r.json())
            .then(data => console.log('Select LED on (main menu):', data));

        // Clear any existing interval
        stopMainMenuLED();

        // Blink every 30 seconds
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

        if (!window.Game) {
            console.error('Game module not loaded');
            return;
        }

        const currentPhase = window.Game.getCurrentPhase();
        const gameActive = window.Game.isActive();

        console.log('Current state - gameActive:', gameActive, 'currentPhase:', currentPhase);

        if (currentPhase === 'main-menu') {
            console.log('Main menu selection confirmed');
            window.Game.handleMainMenuSelection();
            return;
        }

        if (currentPhase === 'info') {
            console.log('Returning to main menu from info screen');
            window.Game.setPhase('main-menu');
            return;
        }

        if (currentPhase === 'menu') {
            console.log('Menu selection confirmed');
            window.Game.handleMenuSelection();
            return;
        }

        if (currentPhase === 'result') {
            console.log('Moving to menu from result screen');
            window.Game.setPhase('menu');
            return;
        }

        if (gameActive && currentPhase === 'answer') {
            console.log('Submitting answer');
            window.Game.submitAnswer();
            return;
        }
    }

    function handleButtonPress(data) {
        if (data.pressed) {
            handleSelectButton(data);
        }
    }

    // DEBUG: Enter key handler (temporary)
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            console.log('DEBUG: Enter key pressed - triggering select button');
            handleSelectButton({ timestamp: Date.now(), pressed: true });
        }
    });

    window.SelectButton = {
        handleButtonPress,
        handleSelectButton,
        startMainMenuLED,
        stopMainMenuLED
    };
})();
