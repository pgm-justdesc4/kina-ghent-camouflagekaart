(function () {
    // Game state
    let gameActive = false;
    let currentPhase = 'index';
    let currentQuiz = null;
    let quizChoices = [];
    let currentContinentKey = null;
    let keysPressed = {};
    let timerInterval = null;
    let selectedChoiceIndex = 0;
    let selectButtonDebounce = false;
    let selectedMenuIndex = 0;
    let gameData = null;

    // Screen management
    function showScreen(screenId) {
        const screens = document.querySelectorAll('.screen');
        screens.forEach(screen => screen.classList.remove('active'));

        const targetScreen = document.getElementById(screenId);
        if (targetScreen) {
            targetScreen.classList.add('active');
            console.log('Showing screen:', screenId);
        } else {
            console.error('Screen not found:', screenId);
        }
    }

    // Phase initialization
    function setPhase(phase) {
        currentPhase = phase;
        console.log('Phase changed to:', phase);

        switch (phase) {
            case 'index':
                initializeIndexPhase();
                break;
            case 'camouflage':
                initializeCamouflagePhase();
                break;
            case 'answer':
                initializeAnswerPhase();
                break;
            case 'result':
                initializeResultPhase();
                break;
            case 'menu':
                initializeMenuPhase();
                break;
        }
    }

    function initializeIndexPhase() {
        showScreen('screen-index');
    }

    function initializeCamouflagePhase() {
        showScreen('screen-quiz');

        // Show continent name
        if (currentContinentKey && gameData.continents[currentContinentKey]) {
            const continentDisplay = document.getElementById('continent-name');
            if (continentDisplay) {
                continentDisplay.textContent = gameData.continents[currentContinentKey].name;
            }
        }

        // Update animal image (show camouflage)
        const animalImg = document.getElementById("photoCamouflage");
        if (animalImg && currentQuiz) {
            animalImg.src = currentQuiz.camouflageImage;
        }

        // Hide choices, show timer and hint counter
        const choicesContainer = document.getElementById('quiz-choices');
        if (choicesContainer) {
            choicesContainer.style.display = 'none';
        }

        const timer = document.getElementById('timer');
        if (timer) {
            timer.style.display = 'inline-block';
        }

        const hintCounter = document.getElementById('hint-counter');
        if (hintCounter) {
            hintCounter.style.display = 'block';
            hintCounter.textContent = '0/3';
        }

        // Hide hint image
        const hintImage = document.getElementById('hint-image');
        if (hintImage) {
            hintImage.style.display = 'none';
        }

        // Emit game start event
        document.dispatchEvent(new CustomEvent('game:start', { detail: { quiz: currentQuiz } }));

        // Start LEDs (white)
        fetch('/makey/start', { method: 'POST' })
            .then(r => r.json())
            .then(data => console.log('Game started:', data));

        // Start timer
        startTimer(30);
    }

    function initializeAnswerPhase() {
        // Keep quiz screen visible
        showScreen('screen-quiz');

        // Show continent name
        if (currentContinentKey && gameData.continents[currentContinentKey]) {
            const continentDisplay = document.getElementById('continent-name');
            if (continentDisplay) {
                continentDisplay.textContent = gameData.continents[currentContinentKey].name;
            }
        }

        // Display quiz choices
        displayQuizChoices();

        const timer = document.getElementById('timer');
        if (timer) {
            timer.style.display = 'inline-block';
        }

        const hintCounter = document.getElementById('hint-counter');
        if (hintCounter) {
            hintCounter.style.display = 'block';
        }
    }

    function initializeResultPhase() {
        showScreen('screen-result');
        setupResultButton();
    }

    function initializeMenuPhase() {
        showScreen('screen-menu');

        const menuOptions = document.querySelectorAll('.menu-option');

        // Reset and select first option
        selectedMenuIndex = 0;
        menuOptions.forEach((option, index) => {
            option.classList.remove('selected');
            if (index === 0) {
                option.classList.add('selected');
            }
        });
    }

    function setupResultButton() {
        const nextButton = document.getElementById('next-button');
        if (nextButton) {
            nextButton.onclick = () => {
                setPhase('menu');
            };
        }
    }

    // Load game data from JSON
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
        choicesContainer.style.display = 'grid';
    }

    function moveSelection(direction) {
        if (currentPhase === 'answer') {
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
        } else if (currentPhase === 'menu') {
            const menuOptions = document.querySelectorAll('.menu-option');

            // Remove current selection
            menuOptions[selectedMenuIndex].classList.remove('selected');

            // Update selection (3 menu options total)
            if (direction === 'up') {
                selectedMenuIndex = (selectedMenuIndex - 1 + 3) % 3;
            } else if (direction === 'down') {
                selectedMenuIndex = (selectedMenuIndex + 1) % 3;
            }

            // Add new selection
            menuOptions[selectedMenuIndex].classList.add('selected');
        }
    }

    function submitAnswer() {
        if (currentPhase !== 'answer') return;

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
        const resultTitle = document.getElementById('result-title');
        const highlightImage = document.getElementById('result-highlight-image');
        const resultImage = document.getElementById('result-animal-image');
        const resultDescription = document.getElementById('result-description');

        if (isCorrect) {
            resultTitle.textContent = `Correct! Het is een ${currentQuiz.animalName}!`;
            resultTitle.className = 'success';
        } else {
            resultTitle.textContent = 'Helaas, dat was niet juist!';
            resultTitle.className = 'failure';
        }

        highlightImage.src = currentQuiz.highlightImage;
        resultImage.src = currentQuiz.animalImage;

        if (isCorrect) {
            resultDescription.textContent = currentQuiz.description;
        } else {
            resultDescription.textContent = `Het juiste antwoord was: ${currentQuiz.animalName}. ${currentQuiz.description}`;
        }

        setPhase('result');
    }

    function handleMenuSelection() {
        const menuOptions = document.querySelectorAll('.menu-option');
        const selectedOption = menuOptions[selectedMenuIndex];
        const action = selectedOption.getAttribute('data-action');

        switch (action) {
            case 'continue':
                // Save continent before ending game
                const continentToRestart = currentContinentKey;
                console.log('Continuing in continent:', continentToRestart);

                // End current game but don't reset continent yet
                gameActive = false;
                clearInterval(timerInterval);
                document.dispatchEvent(new CustomEvent('game:end'));
                currentQuiz = null;
                quizChoices = [];

                // Start new game in same continent
                setTimeout(() => {
                    const quiz = getRandomQuiz(continentToRestart);
                    if (quiz) {
                        startGame(quiz, continentToRestart);
                    }
                }, 100);
                break;
            case 'change':
                // Change continent - go back to start
                console.log('Change continent - returning to start');
                endGame();
                break;
            case 'stop':
                // Stop playing - go back to start screen
                endGame();
                break;
        }
    }

    function startTimer(duration) {
        clearInterval(timerInterval);
        let timeLeft = duration;
        const display = document.getElementById("timer");
        if (display) {
            display.textContent = `00:${timeLeft < 10 ? "0" : ""}${timeLeft}`;
        }

        timerInterval = setInterval(() => {
            timeLeft--;
            if (display) {
                display.textContent = `00:${timeLeft < 10 ? "0" : ""}${timeLeft}`;
            }

            // Switch to answer phase at 29 seconds
            if (timeLeft === 29 && currentPhase === 'camouflage') {
                setPhase('answer');
            }

            if (timeLeft <= 0) {
                clearInterval(timerInterval);
                if (display) {
                    display.textContent = "00:00";
                }

                if (currentPhase === 'answer') {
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

        console.log('Starting game with quiz:', quiz);

        // Generate quiz choices
        quizChoices = generateQuizChoices(quiz, continentKey);
        if (!quizChoices) {
            console.error('Failed to generate quiz choices');
            return;
        }

        // Start with camouflage phase
        setPhase('camouflage');
    }

    function endGame() {
        gameActive = false;
        clearInterval(timerInterval);

        // Emit game end event
        document.dispatchEvent(new CustomEvent('game:end'));

        // Reset state
        currentQuiz = null;
        quizChoices = [];
        currentContinentKey = null;

        // Return to start screen
        setPhase('index');

        // Stop LEDs (red)
        fetch('/makey/stop', { method: 'POST' })
            .then(r => r.json())
            .then(data => console.log('Game stopped:', data));
    }

    function handleKeyDown(event) {
        if (keysPressed[event.code]) return;
        keysPressed[event.code] = true;

        // Handle quiz navigation and selection
        if (gameActive && currentPhase === 'answer') {
            if (event.code === 'KeyA') {
                moveSelection('left');
                return;
            } else if (event.code === 'KeyD') {
                moveSelection('right');
                return;
            }
        }

        // Handle menu navigation
        if (currentPhase === 'menu') {
            if (event.code === 'KeyD') {
                moveSelection('down');
                return;
            } else if (event.code === 'KeyA') {
                moveSelection('up');
                return;
            }
        }

        // Start new game
        if (!gameActive && currentPhase === 'index') {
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

    // Handle physical select button press
    function handleSelectButton(data) {
        console.log('Select button pressed:', data);
        console.log('Current state - gameActive:', gameActive, 'currentPhase:', currentPhase);

        // Debounce to prevent multiple rapid presses
        if (selectButtonDebounce) {
            console.log('Select button debounced');
            return;
        }
        selectButtonDebounce = true;
        setTimeout(() => { selectButtonDebounce = false; }, 500);

        // Check if on menu screen
        if (currentPhase === 'menu') {
            console.log('Menu selection confirmed');
            handleMenuSelection();
            return;
        }

        // Check if on result screen
        if (currentPhase === 'result') {
            console.log('Moving to menu from result screen');
            setPhase('menu');
            return;
        }

        // Submit answer if in quiz and answering phase
        if (gameActive && currentPhase === 'answer') {
            console.log('Submitting answer');
            submitAnswer();
            return;
        }
    }

    // Initialize application
    async function initialize() {
        await loadGameData();
        setPhase('index');
    }

    // Start initialization when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initialize);
    } else {
        initialize();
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
