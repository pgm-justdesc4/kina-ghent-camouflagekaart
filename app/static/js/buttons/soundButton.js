(function () {
    const audio = document.getElementById('audioPlayer');
    const soundStatus = document.getElementById('sound-status');

    let soundsUsed = 0;
    let isPlaying = false;
    let lastButtonTimestamp = 0;
    let soundTimerInterval = null;
    let soundTimeLeft = 0;
    let gameActive = false;
    let onCooldown = false;
    const MAX_SOUNDS = 3;
    const COOLDOWN_TIME = 15;

    function updateSoundLed() {
        if (!gameActive) {
            return;
        }

        if (onCooldown || soundsUsed >= MAX_SOUNDS) {
            fetch('/sound/led/on', { method: 'POST' })
                .catch(e => console.error('Failed to turn sound LED on:', e));
        } else {
            fetch('/sound/led/off', { method: 'POST' })
                .catch(e => console.error('Failed to turn sound LED off:', e));
        }
    }

    function updateSoundDisplay() {
        const soundCounter = document.getElementById('sound-counter');
        const soundIndicator = document.querySelector('.counter-wrapper--sounds .counter-indicator');

        if (soundCounter) {
            const soundsRemaining = MAX_SOUNDS - soundsUsed;
            soundCounter.textContent = `Geluid: ${soundsRemaining}`;
            soundCounter.style.display = 'block';
        }

        if (soundIndicator) {
            if (soundsUsed >= MAX_SOUNDS) {
                // All sounds used - set to low opacity
                soundIndicator.style.opacity = 0.3;
            } else if (onCooldown && soundTimeLeft > 0) {
                // Calculate opacity based on time remaining (0.3 to 1.0)
                const progress = 1 - (soundTimeLeft / COOLDOWN_TIME);
                const opacity = 0.3 + (progress * 0.7);
                soundIndicator.style.opacity = opacity;
            } else {
                // Sounds available and not on cooldown
                soundIndicator.style.opacity = 1;
            }
        }
    }

    function startCooldown() {
        if (soundsUsed >= MAX_SOUNDS) {
            return;
        }

        onCooldown = true;
        soundTimeLeft = COOLDOWN_TIME;
        updateSoundDisplay();
        updateSoundLed();

        clearInterval(soundTimerInterval);
        soundTimerInterval = setInterval(() => {
            soundTimeLeft--;
            updateSoundDisplay();

            if (soundTimeLeft <= 0) {
                onCooldown = false;
                clearInterval(soundTimerInterval);
                updateSoundDisplay();
                updateSoundLed();

                fetch('/sound/led/blink', { method: 'POST' })
                    .then(() => {
                        setTimeout(() => updateSoundLed(), 3000);
                    })
                    .catch(e => console.error('Failed to blink sound LED:', e));
            }
        }, 1000);
    }

    async function playSound() {
        if (!window.Game || !window.Game.isActive()) {
            console.log('Game not active, sound button ignored');
            return;
        }

        if (window.Game.resetInactivityTimer) {
            window.Game.resetInactivityTimer();
        }

        const currentPhase = window.Game.getCurrentPhase();
        // Only allow sounds during grid-game phase
        if (currentPhase !== 'grid-game') {
            console.log('Sound only available during grid game phase');
            return;
        }

        if (onCooldown) {
            console.log('Sound on cooldown');
            return;
        }

        if (soundsUsed >= MAX_SOUNDS) {
            console.log('All sounds already used');
            return;
        }

        if (isPlaying) return;

        const currentQuiz = window.Game.getCurrentQuiz();
        if (!currentQuiz || !currentQuiz.sound) {
            console.log('No quiz or sound available');
            return;
        }

        soundsUsed++;
        console.log(`Sound used: ${soundsUsed}/${MAX_SOUNDS}`);

        updateSoundDisplay();
        startCooldown();

        audio.src = currentQuiz.sound;

        try {
            const res = await fetch('/play', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' }
            });
            await res.json();

            audio.currentTime = 0;
            const playPromise = audio.play();

            if (playPromise !== undefined) {
                await playPromise;
                isPlaying = true;
                if (soundStatus) {
                    soundStatus.textContent = 'ON';
                    soundStatus.classList.add('on');
                }
            }

        } catch (err) {
            if (soundStatus) {
                soundStatus.textContent = 'OFF';
                soundStatus.classList.remove('on');
            }
            await fetch('/stop', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' }
            });
        }
    }

    audio.addEventListener('ended', async () => {
        isPlaying = false;
        if (soundStatus) {
            soundStatus.textContent = 'OFF';
            soundStatus.classList.remove('on');
        }

        await fetch('/stop', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });
    });

    audio.addEventListener('error', () => {
        isPlaying = false;
        if (soundStatus) {
            soundStatus.textContent = 'OFF';
            soundStatus.classList.remove('on');
        }
    });

    function resetSounds() {
        soundsUsed = 0;
        onCooldown = false;
        soundTimeLeft = 0;
        clearInterval(soundTimerInterval);
        gameActive = true;
        updateSoundDisplay();
        updateSoundLed();
    }

    function stopSoundTimer() {
        gameActive = false;
        clearInterval(soundTimerInterval);
        soundsUsed = 0;
        onCooldown = false;
        soundTimeLeft = 0;
    }

    function handleButtonPress(data) {
        if (data.pressed && data.timestamp > lastButtonTimestamp) {
            lastButtonTimestamp = data.timestamp;
            playSound();
        }
    }

    // DEBUG: J key for sound
    document.addEventListener('keydown', (event) => {
        if (event.key === 'j' || event.key === 'J') {
            playSound();
        }
    });

    window.SoundButton = {
        handleButtonPress,
        resetSounds,
        stopSoundTimer,
        isPlaying: () => isPlaying,
        getSoundsUsed: () => soundsUsed,
        getMaxSounds: () => MAX_SOUNDS
    };
})();