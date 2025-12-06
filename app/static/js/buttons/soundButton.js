(function () {
    const audio = document.getElementById('audioPlayer');
    const soundStatus = document.getElementById('sound-status');

    let isPlaying = false;
    let lastButtonTimestamp = 0;

    async function playSound() {
        // Check if game is active
        if (!window.Game || !window.Game.isActive()) {
            console.log('Game not active, sound button ignored');
            return;
        }

        if (isPlaying) return;

        const currentQuiz = window.Game.getCurrentQuiz();
        if (!currentQuiz || !currentQuiz.sound) {
            console.log('No quiz or sound available');
            return;
        }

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

    function handleButtonPress(data) {
        if (isPlaying) return;

        if (data.pressed && data.timestamp > lastButtonTimestamp) {
            lastButtonTimestamp = data.timestamp;
            playSound();
        }
    }

    window.SoundButton = {
        handleButtonPress,
        isPlaying: () => isPlaying
    };
})();