(function () {
    const audio = document.getElementById('audioPlayer');
    const soundStatus = document.getElementById('sound-status');

    let soundsAvailable = 0;
    let soundsUsed = 0;
    let isPlaying = false;
    let lastButtonTimestamp = 0;
    let soundTimerInterval = null;
    let soundTimeLeft = 45;
    let gameActive = false;
    const MAX_SOUNDS = 2;
    const SOUND_INTERVAL = 45;

    function updateSoundLed() {
        if (!gameActive) {
            return;
        }

        if (soundsAvailable > 0) {
            fetch('/sound/led/off', { method: 'POST' })
                .catch(e => console.error('Failed to turn sound LED off:', e));
        } else {
            fetch('/sound/led/on', { method: 'POST' })
                .catch(e => console.error('Failed to turn sound LED on:', e));
        }
    }

    function startSoundTimer() {
        clearInterval(soundTimerInterval);
        gameActive = true;
        soundTimeLeft = SOUND_INTERVAL;
        updateSoundLed();

        soundTimerInterval = setInterval(() => {
            soundTimeLeft--;

            // Timer reached 0 - add a new sound availability
            if (soundTimeLeft <= 0) {
                if (soundsAvailable < MAX_SOUNDS) {
                    soundsAvailable++;
                    console.log(`Sound available: ${soundsAvailable}/${MAX_SOUNDS}`);

                    fetch('/sound/led/blink', { method: 'POST' })
                        .then(() => {
                            // After blink, update LED state (will turn off since sounds > 0)
                            setTimeout(() => updateSoundLed(), 3000);
                        })
                        .catch(e => console.error('Failed to blink sound LED:', e));

                    if (soundsAvailable < MAX_SOUNDS) {
                        soundTimeLeft = SOUND_INTERVAL;
                    } else {
                        clearInterval(soundTimerInterval);
                    }
                } else {
                    clearInterval(soundTimerInterval);
                }
            }
        }, 1000);
    }

    async function playSound() {
        // Check if game is active
        if (!window.Game || !window.Game.isActive()) {
            console.log('Game not active, sound button ignored');
            return;
        }

        // Check if sounds are available
        if (soundsAvailable <= 0) {
            console.log('No sounds available yet');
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

        // Use a sound
        soundsAvailable--;
        soundsUsed++;
        console.log(`Sound used: ${soundsUsed}/${MAX_SOUNDS}, Available: ${soundsAvailable}`);

        updateSoundLed();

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
        soundsAvailable = 0;
        soundsUsed = 0;
        clearInterval(soundTimerInterval);
        startSoundTimer();
    }

    function stopSoundTimer() {
        gameActive = false;
        clearInterval(soundTimerInterval);
        soundsAvailable = 0;
        soundsUsed = 0;
        soundTimeLeft = 45;
    }

    function handleButtonPress(data) {
        if (data.pressed && data.timestamp > lastButtonTimestamp) {
            lastButtonTimestamp = data.timestamp;
            playSound();
        }
    }

    window.SoundButton = {
        handleButtonPress,
        resetSounds,
        stopSoundTimer,
        isPlaying: () => isPlaying,
        getSoundsUsed: () => soundsUsed,
        getMaxSounds: () => MAX_SOUNDS
    };
})();