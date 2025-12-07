(function () {
    // Game state
    let gameActive = false;
    let currentPhase = 'main-menu';
    let currentQuiz = null;
    let quizChoices = [];
    let currentContinentKey = null;
    let keysPressed = {};
    let timerInterval = null;
    let selectedChoiceIndex = 0;
    let selectButtonDebounce = false;
    let selectedMenuIndex = 0;
    let selectedMainMenuIndex = 0;
    let gameData = null;

    // Screen management
    function showScreen(screenId) {
        const screens = document.querySelectorAll('.screen');
        screens.forEach(screen => screen.classList.remove('screen--active'));

        const targetScreen = document.getElementById(screenId);
        if (targetScreen) {
            targetScreen.classList.add('screen--active');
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
            case 'main-menu':
                initializeMainMenuPhase();
                break;
            case 'info':
                initializeInfoPhase();
                break;
            case 'continents':
                initializeContinentsPhase();
                break;
            case 'quiz':
                initializeQuizPhase();
                break;
            case 'answer':
                showScreen('screen-quiz');
                break;
            case 'result':
                initializeResultPhase();
                break;
            case 'menu':
                initializeMenuPhase();
                break;
        }
    }

    function initializeMainMenuPhase() {
        showScreen('screen-main-menu');

        const menuOptions = document.querySelectorAll('.main-menu__option');

        // Reset and select first option
        selectedMainMenuIndex = 0;
        menuOptions.forEach((option, index) => {
            option.classList.remove('main-menu__option--selected');
            if (index === 0) {
                option.classList.add('main-menu__option--selected');
            }
        });
    }

    function initializeInfoPhase() {
        showScreen('screen-info');
    }

    function initializeContinentsPhase() {
        showScreen('screen-continents');
    }

    function initializeQuizPhase() {
        showScreen('screen-quiz');

        // Show continent name
        if (currentContinentKey && gameData.continents[currentContinentKey]) {
            const continentDisplay = document.getElementById('continent-name');
            if (continentDisplay) {
                continentDisplay.textContent = gameData.continents[currentContinentKey].name;
            }
        }

        // Show camouflage image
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
        }

        // Reset hints
        if (window.HintButton) {
            window.HintButton.resetHints();
        }

        // Reset sounds
        if (window.SoundButton) {
            window.SoundButton.resetSounds();
        }

        // Show continent name
        if (currentContinentKey && gameData.continents[currentContinentKey]) {
            const continentDisplay = document.getElementById('continent-name');
            if (continentDisplay) {
                continentDisplay.textContent = gameData.continents[currentContinentKey].name;
            }
        }

        // Prepare quiz choices (hidden until answer phase)
        displayQuizChoices();

        // Start LEDs (white)
        fetch('/makey/start', { method: 'POST' })
            .then(r => r.json())
            .then(data => console.log('Game started:', data));

        // Start timer
        startTimer(120);
    }

    function initializeResultPhase() {
        showScreen('screen-result');

        if (window.HintButton && window.HintButton.stopHintTimer) {
            window.HintButton.stopHintTimer();
        }

        if (window.SoundButton && window.SoundButton.stopSoundTimer) {
            window.SoundButton.stopSoundTimer();
        }
    }

    function initializeMenuPhase() {
        showScreen('screen-menu');

        const menuOptions = document.querySelectorAll('.menu__option');

        // Reset and select first option
        selectedMenuIndex = 0;
        menuOptions.forEach((option, index) => {
            option.classList.remove('menu__option--selected');
            if (index === 0) {
                option.classList.add('menu__option--selected');
            }
        });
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
        const choiceElements = choicesContainer.querySelectorAll('.quiz__choice');

        quizChoices.forEach((quiz, index) => {
            const choiceEl = choiceElements[index];
            const img = choiceEl.querySelector('img');
            img.src = quiz.animalImage;
            img.alt = quiz.animalName;
            choiceEl.classList.remove('quiz__choice--selected', 'quiz__choice--correct', 'quiz__choice--incorrect');
        });

        // Select first choice by default
        selectedChoiceIndex = 0;
        choiceElements[0].classList.add('quiz__choice--selected');
        choicesContainer.style.display = 'grid';
    }

    function moveSelection(direction) {
        if (currentPhase === 'main-menu') {
            const menuOptions = document.querySelectorAll('.main-menu__option');

            // Remove current selection
            menuOptions[selectedMainMenuIndex].classList.remove('main-menu__option--selected');

            // Update selection (2 options: start/info)
            if (direction === 'up') {
                selectedMainMenuIndex = (selectedMainMenuIndex - 1 + 2) % 2;
            } else if (direction === 'down') {
                selectedMainMenuIndex = (selectedMainMenuIndex + 1) % 2;
            }

            // Add new selection
            menuOptions[selectedMainMenuIndex].classList.add('main-menu__option--selected');
        } else if (currentPhase === 'answer') {
            const choicesContainer = document.getElementById('quiz-choices');
            const choiceElements = choicesContainer.querySelectorAll('.quiz__choice');

            // Remove current selection
            choiceElements[selectedChoiceIndex].classList.remove('quiz__choice--selected');

            // Update selection (3 choices total)
            if (direction === 'left') {
                selectedChoiceIndex = (selectedChoiceIndex - 1 + 3) % 3;
            } else if (direction === 'right') {
                selectedChoiceIndex = (selectedChoiceIndex + 1) % 3;
            }

            // Add new selection
            choiceElements[selectedChoiceIndex].classList.add('quiz__choice--selected');
        } else if (currentPhase === 'menu') {
            const menuOptions = document.querySelectorAll('.menu__option');

            // Remove current selection
            menuOptions[selectedMenuIndex].classList.remove('menu__option--selected');

            // Update selection (3 menu options total)
            if (direction === 'up') {
                selectedMenuIndex = (selectedMenuIndex - 1 + 3) % 3;
            } else if (direction === 'down') {
                selectedMenuIndex = (selectedMenuIndex + 1) % 3;
            }

            // Add new selection
            menuOptions[selectedMenuIndex].classList.add('menu__option--selected');
        }
    }

    function submitAnswer() {
        if (currentPhase !== 'answer') return;

        clearInterval(timerInterval);

        const selectedQuiz = quizChoices[selectedChoiceIndex];
        const isCorrect = selectedQuiz.id === currentQuiz.id;

        // Show correct/incorrect styling
        const choicesContainer = document.getElementById('quiz-choices');
        const choiceElements = choicesContainer.querySelectorAll('.quiz__choice');

        quizChoices.forEach((quiz, index) => {
            if (quiz.id === currentQuiz.id) {
                choiceElements[index].classList.add('quiz__choice--correct');
            } else if (index === selectedChoiceIndex && !isCorrect) {
                choiceElements[index].classList.add('quiz__choice--incorrect');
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
            resultTitle.className = 'result__title result__title--success';
        } else {
            resultTitle.textContent = 'Helaas, dat was niet juist!';
            resultTitle.className = 'result__title result__title--failure';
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

    function handleMainMenuSelection() {
        const menuOptions = document.querySelectorAll('.main-menu__option');
        const selectedOption = menuOptions[selectedMainMenuIndex];
        const action = selectedOption.getAttribute('data-action');

        switch (action) {
            case 'start':
                console.log('Starting game - going to continents');
                setPhase('continents');
                break;
            case 'info':
                console.log('Opening info screen');
                setPhase('info');
                break;
        }
    }

    function handleMenuSelection() {
        const menuOptions = document.querySelectorAll('.menu__option');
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
                returnToContinents();
                break;
            case 'stop':
                endGame();
                break;
        }
    }

    function startTimer(duration) {
        clearInterval(timerInterval);
        let timeLeft = duration;
        const display = document.getElementById("timer");

        function formatTime(seconds) {
            const mins = Math.floor(seconds / 60);
            const secs = seconds % 60;
            return `${mins < 10 ? "0" : ""}${mins}:${secs < 10 ? "0" : ""}${secs}`;
        }

        if (display) {
            display.textContent = formatTime(timeLeft);
        }

        timerInterval = setInterval(() => {
            timeLeft--;
            if (display) {
                display.textContent = formatTime(timeLeft);
            }

            // Switch to answer phase at 119 seconds (after 1 second)
            if (timeLeft === 119 && currentPhase === 'quiz') {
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

        // Start with quiz phase
        setPhase('quiz');
    }

    function endGame() {
        gameActive = false;
        clearInterval(timerInterval);

        // Stop hint timer
        if (window.HintButton) {
            window.HintButton.stopHintTimer();
        }

        // Stop sound timer
        if (window.SoundButton) {
            window.SoundButton.stopSoundTimer();
        }

        // Reset state
        currentQuiz = null;
        quizChoices = [];
        currentContinentKey = null;

        // Return to main menu
        setPhase('main-menu');

        // Stop LEDs (red)
        fetch('/makey/stop', { method: 'POST' })
            .then(r => r.json())
            .then(data => console.log('Game stopped:', data));
    }

    function returnToContinents() {
        gameActive = false;
        clearInterval(timerInterval);

        // Stop hint timer
        if (window.HintButton) {
            window.HintButton.stopHintTimer();
        }

        // Stop sound timer
        if (window.SoundButton) {
            window.SoundButton.stopSoundTimer();
        }

        // Reset state
        currentQuiz = null;
        quizChoices = [];
        currentContinentKey = null;

        // Go to continents screen
        setPhase('continents');

        // Stop LEDs
        fetch('/makey/stop', { method: 'POST' })
            .then(r => r.json())
            .then(data => console.log('Game stopped:', data));
    }

    function handleKeyDown(event) {
        if (keysPressed[event.code]) return;
        keysPressed[event.code] = true;

        // Handle main menu navigation
        if (currentPhase === 'main-menu') {
            if (event.code === 'KeyW') {
                moveSelection('up');
                return;
            } else if (event.code === 'KeyS') {
                moveSelection('down');
                return;
            }
        }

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

        // Start new game from continents screen
        if (!gameActive && currentPhase === 'continents') {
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

        // Check if on main menu
        if (currentPhase === 'main-menu') {
            console.log('Main menu selection confirmed');
            handleMainMenuSelection();
            return;
        }

        // Check if on info screen - go back to main menu
        if (currentPhase === 'info') {
            console.log('Returning to main menu from info screen');
            setPhase('main-menu');
            return;
        }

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

        // Submit answer if in answer phase
        if (gameActive && currentPhase === 'answer') {
            console.log('Submitting answer');
            submitAnswer();
            return;
        }
    }

    // Initialize application
    async function initialize() {
        await loadGameData();
        setPhase('main-menu');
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
