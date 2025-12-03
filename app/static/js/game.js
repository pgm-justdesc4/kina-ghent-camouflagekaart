(function () {
    let keysPressed = {};
    let timerInterval = null;
    let gameActive = false;
    let gameData = null;
    let currentQuiz = null;

    async function loadGameData() {
        try {
            const response = await fetch('/static/data/data.json');
            gameData = await response.json();
            console.log('Game data loaded:', gameData);
        } catch (error) {
            console.error('Error loading game data:', error);
        }
    }

    function getRandomQuiz(continentKey) {
        if (!gameData || !gameData.continents[continentKey]) {
            console.error('Game data not loaded or continent not found');
            return null;
        }

        const quizzes = gameData.continents[continentKey].quizzes;
        if (quizzes.length === 0) {
            console.error('No quizzes available for continent:', continentKey);
            return null;
        }

        return quizzes[Math.floor(Math.random() * quizzes.length)];
    }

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

    function startGame(quiz, continentKey) {
        if (gameActive || !quiz) return;
        gameActive = true;
        currentQuiz = quiz;

        console.log('Starting game with quiz:', quiz);

        // Show continent name
        if (continentKey && gameData.continents[continentKey]) {
            const continentDisplay = document.getElementById('continent-name');
            if (continentDisplay) {
                continentDisplay.textContent = gameData.continents[continentKey].name;
                continentDisplay.classList.add('show');
            }
        }

        // Emit game start event
        document.dispatchEvent(new CustomEvent('game:start', { detail: { quiz } }));

        // Update animal image
        const animalImg = document.getElementById("photo1");
        animalImg.src = quiz.camouflageImage;
        
        // Show photo
        document.getElementById("photo1").classList.remove("show");
        document.getElementById("photo2").classList.remove("show");
        document.getElementById("photoCamouflage").classList.remove("show");
        animalImg.classList.add("show");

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

        // Hide continent name
        const continentDisplay = document.getElementById('continent-name');
        if (continentDisplay) {
            continentDisplay.classList.remove('show');
        }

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

        switch (event.code) {
            case "Space": {
            const quiz = getRandomQuiz("afrika");
            if (quiz) {
                startGame(quiz, "afrika");
            }
            break;
            }
            case "ArrowUp": {
            // TODO: Other continents
            startGame(null);
            break;
            }
            case "ArrowRight": {
            // TODO: Other continents
            startGame(null);
            break;
            }
            default:
            // no action
        }
    }

    function handleKeyUp(event) {
        keysPressed[event.code] = false;
    }

    // Initialize event listeners
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("keyup", handleKeyUp);

    // Load game data on page load
    loadGameData();

    // Export to global scope
    window.Game = {
        startGame,
        endGame,
        isActive: () => gameActive,
        getCurrentQuiz: () => currentQuiz
    };
})();