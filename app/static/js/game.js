(function () {
    let keysPressed = {};
    let timerInterval = null;
    let gameActive = false;

    function startTimer(duration) {
        clearInterval(timerInterval);
        let timeLeft = duration;
        const display = document.getElementById("timer");
        display.textContent = `00:${timeLeft < 10 ? "0" : ""}${timeLeft}`;

        timerInterval = setInterval(() => {
            timeLeft--;
            display.textContent = `00:${timeLeft < 10 ? "0" : ""}${timeLeft}`;

            if (timeLeft <= 0) {
                clearInterval(timerInterval);
                display.textContent = "00:00";
                endGame();
            }
        }, 1000);
    }

    function startGame(photoId) {
        if (gameActive) return;
        gameActive = true;

        // Emit game start event
        document.dispatchEvent(new CustomEvent('game:start', { detail: { photoId } }));

        // Show photo
        document.getElementById("photo1").classList.remove("show");
        document.getElementById("photo2").classList.remove("show");
        document.getElementById("photoCamouflage").classList.remove("show");
        document.getElementById(photoId).classList.add("show");

        // Start LEDs (white)
        fetch('/makey/start', { method: 'POST' })
            .then(r => r.json())
            .then(data => console.log('Game started:', data));

        startTimer(10);
    }

    function endGame() {
        gameActive = false;

        // Emit game end event
        document.dispatchEvent(new CustomEvent('game:end'));

        // Hide photos
        document.getElementById("photo1").classList.remove("show");
        document.getElementById("photo2").classList.remove("show");
        document.getElementById("photoCamouflage").classList.remove("show");

        // Hide hint image
        const hintImage = document.getElementById('hint-image');
        if (hintImage) {
            hintImage.classList.remove('show');
        }

        // Stop LEDs (red)
        fetch('/makey/stop', { method: 'POST' })
            .then(r => r.json())
            .then(data => console.log('Game stopped:', data));
    }

    function handleKeyDown(event) {
        if (keysPressed[event.code]) return;
        keysPressed[event.code] = true;

        if (event.code === "Space") {
            startGame("photo1");
        } else if (event.code === "ArrowUp") {
            startGame("photo2");
        } else if (event.code === "ArrowRight") {
            startGame("photoCamouflage");
        }
    }

    function handleKeyUp(event) {
        keysPressed[event.code] = false;
    }

    // Initialize event listeners
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("keyup", handleKeyUp);

    // Export to global scope
    window.Game = {
        startGame,
        endGame,
        isActive: () => gameActive
    };
})();