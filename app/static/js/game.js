(function () {
    let keysPressed = {};
    let timerInterval = null;
    let gameActive = false;
    let gameData = null;
    let currentQuiz = null;
    let currentContinentKey = null;
    let quizChoices = [];
    let selectedChoiceIndex = 0;
    let quizPhase = 'camouflage'; // 'camouflage' or 'answer'
    let selectButtonDebounce = false;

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

    function generateQuizChoices(correctQuiz, continentKey) {
        const allQuizzes = gameData.continents[continentKey].quizzes;

        if (allQuizzes.length < 3) {
            console.error('Not enough quizzes for multiple choice (need at least 3)');
            return null;
        }

        // Get 2 wrong answers
        const wrongChoices = allQuizzes
            .filter(q => q.id !== correctQuiz.id)
            .sort(() => Math.random() - 0.5)
            .slice(0, 2);

        // Combine with correct answer and shuffle
        const choices = [...wrongChoices, correctQuiz]
            .sort(() => Math.random() - 0.5);

        return choices;
    }

    function displayQuizChoices() {
        const choicesContainer = document.getElementById('quiz-choices');
        const choiceElements = choicesContainer.querySelectorAll('.choice');

        quizChoices.forEach((quiz, index) => {
            const choiceEl = choiceElements[index];
            const img = choiceEl.querySelector('img');
            img.src = quiz.animalImage;
            img.alt = quiz.animalName;
            choiceEl.classList.remove('selected', 'correct', 'incorrect');
        });

        // Select first choice by default
        selectedChoiceIndex = 0;
        choiceElements[0].classList.add('selected');
        choicesContainer.classList.add('show');
    }

    function moveSelection(direction) {
        if (quizPhase !== 'answer') return;

        const choicesContainer = document.getElementById('quiz-choices');
        const choiceElements = choicesContainer.querySelectorAll('.choice');

        // Remove current selection
        choiceElements[selectedChoiceIndex].classList.remove('selected');

        // Update selection (3 choices total)
        if (direction === 'left') {
            selectedChoiceIndex = (selectedChoiceIndex - 1 + 3) % 3;
        } else if (direction === 'right') {
            selectedChoiceIndex = (selectedChoiceIndex + 1) % 3;
        }

        // Add new selection
        choiceElements[selectedChoiceIndex].classList.add('selected');
    }

    function submitAnswer() {
        if (quizPhase !== 'answer') return;

        clearInterval(timerInterval);

        const selectedQuiz = quizChoices[selectedChoiceIndex];
        const isCorrect = selectedQuiz.id === currentQuiz.id;

        // Show correct/incorrect styling
        const choicesContainer = document.getElementById('quiz-choices');
        const choiceElements = choicesContainer.querySelectorAll('.choice');

        quizChoices.forEach((quiz, index) => {
            if (quiz.id === currentQuiz.id) {
                choiceElements[index].classList.add('correct');
            } else if (index === selectedChoiceIndex && !isCorrect) {
                choiceElements[index].classList.add('incorrect');
            }
        });

        // Show result after a delay
        setTimeout(() => {
            showResult(isCorrect);
        }, 1500);
    }

    function showResult(isCorrect) {
        const resultScreen = document.getElementById('result-screen');
        const resultTitle = document.getElementById('result-title');
        const highlightImage = document.getElementById('highlight-image');
        const resultImage = document.getElementById('result-image');
        const resultDescription = document.getElementById('result-description');

        // Change phase to 'result' so select button knows we're showing results
        quizPhase = 'result';

        if (isCorrect) {
            resultTitle.textContent = `Correct! Het is een ${currentQuiz.animalName}!`;
            resultTitle.className = 'success';
            highlightImage.src = currentQuiz.highlightImage;
            resultImage.src = currentQuiz.animalImage;
            resultDescription.textContent = currentQuiz.description;
        } else {
            resultTitle.textContent = 'Helaas, dat was niet juist!';
            resultTitle.className = 'failure';
            highlightImage.src = currentQuiz.highlightImage;
            resultImage.src = currentQuiz.animalImage;
            resultDescription.textContent = `Het juiste antwoord was: ${currentQuiz.animalName}. ${currentQuiz.description}`;
        }

        resultScreen.classList.add('show');
    }

    function startTimer(duration) {
        clearInterval(timerInterval);
        let timeLeft = duration;
        const display = document.getElementById("timer");
        display.textContent = `00:${timeLeft < 10 ? "0" : ""}${timeLeft}`;

        timerInterval = setInterval(() => {
            timeLeft--;
            display.textContent = `00:${timeLeft < 10 ? "0" : ""}${timeLeft}`;

            // Show choices immediately
            if (timeLeft === 29 && quizPhase === 'camouflage') {
                quizPhase = 'answer';
                displayQuizChoices();
            }

            if (timeLeft <= 0) {
                clearInterval(timerInterval);
                display.textContent = "00:00";

                if (quizPhase === 'answer') {
                    submitAnswer();
                }
            }
        }, 1000);
    }

    function startGame(quiz, continentKey) {
        if (gameActive || !quiz) return;
        gameActive = true;
        currentQuiz = quiz;
        currentContinentKey = continentKey;
        quizPhase = 'camouflage';

        console.log('Starting game with quiz:', quiz);

        // Generate quiz choices
        quizChoices = generateQuizChoices(quiz, continentKey);
        if (!quizChoices) {
            console.error('Failed to generate quiz choices');
            return;
        }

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

        // Update animal image (show camouflage)
        const animalImg = document.getElementById("photo1");
        animalImg.src = quiz.camouflageImage;

        // Show photo
        document.getElementById("photo1").classList.remove("show");
        document.getElementById("photo2").classList.remove("show");
        document.getElementById("photoCamouflage").classList.remove("show");
        animalImg.classList.add("show");

        // Hide quiz choices initially
        const choicesContainer = document.getElementById('quiz-choices');
        choicesContainer.classList.remove('show');

        // Start LEDs (white)
        fetch('/makey/start', { method: 'POST' })
            .then(r => r.json())
            .then(data => console.log('Game started:', data));

        startTimer(30);
    }

    function endGame() {
        gameActive = false;
        clearInterval(timerInterval);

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

        // Hide quiz choices
        const choicesContainer = document.getElementById('quiz-choices');
        choicesContainer.classList.remove('show');

        // Hide result screen
        const resultScreen = document.getElementById('result-screen');
        resultScreen.classList.remove('show');

        // Reset quiz phase
        quizPhase = 'camouflage';
        currentQuiz = null;
        quizChoices = [];

        // Stop LEDs (red)
        fetch('/makey/stop', { method: 'POST' })
            .then(r => r.json())
            .then(data => console.log('Game stopped:', data));
    }

    function handleKeyDown(event) {
        if (keysPressed[event.code]) return;
        keysPressed[event.code] = true;

        // Handle quiz navigation and selection
        if (gameActive && quizPhase === 'answer') {
            if (event.code === 'KeyA') {
                moveSelection('left');
                return;
            } else if (event.code === 'KeyD') {
                moveSelection('right');
                return;
            }
        }

        // Start new game
        if (!gameActive) {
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
                    break;
                }
                default:
                // no action
            }
        }
    }

    function handleKeyUp(event) {
        keysPressed[event.code] = false;
    }

    // Initialize event listeners
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("keyup", handleKeyUp);

    // Restart button handler
    const restartButton = document.getElementById('restart-button');
    if (restartButton) {
        restartButton.addEventListener('click', () => {
            const continentToUse = currentContinentKey || "afrika";
            endGame();
            // Use setTimeout to allow endGame to complete before starting new game
            setTimeout(() => {
                const quiz = getRandomQuiz(continentToUse);
                if (quiz) {
                    startGame(quiz, continentToUse);
                }
            }, 100);
        });
    }



    // Load game data on page load
    loadGameData();

    // Handle physical select button press
    function handleSelectButton(data) {
        console.log('Select button pressed:', data);
        console.log('Current state - gameActive:', gameActive, 'quizPhase:', quizPhase);

        // Debounce to prevent multiple rapid presses
        if (selectButtonDebounce) {
            console.log('Select button debounced');
            return;
        }
        selectButtonDebounce = true;
        setTimeout(() => { selectButtonDebounce = false; }, 500);

        // Check if on result screen first (highest priority)
        const resultScreen = document.getElementById('result-screen');
        if (resultScreen && resultScreen.classList.contains('show')) {
            console.log('Starting new quiz from result screen');
            const continentToUse = currentContinentKey || "afrika";
            endGame();
            // Use setTimeout to allow endGame to complete before starting new game
            setTimeout(() => {
                const quiz = getRandomQuiz(continentToUse);
                if (quiz) {
                    startGame(quiz, continentToUse);
                }
            }, 100);
            return;
        }

        // Submit answer if in quiz and answering phase
        if (gameActive && quizPhase === 'answer') {
            console.log('Submitting answer');
            submitAnswer();
            return;
        }
    }

    // Export to global scope
    window.Game = {
        startGame,
        endGame,
        isActive: () => gameActive,
        getCurrentQuiz: () => currentQuiz,
        handleSelectButton
    };
})();