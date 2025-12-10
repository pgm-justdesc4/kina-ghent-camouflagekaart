(function () {
    let gameActive = false;
    let currentPhase = 'main-menu';
    let currentQuiz = null;
    let quizChoices = [];
    let currentContinentKey = null;
    let timerInterval = null;
    let selectedChoiceIndex = 0;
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
                mainMenuPhase();
                break;
            case 'info':
                infoPhase();
                break;
            case 'continents':
                continentsPhase();
                break;
            case 'selected-continent':
                selectedContinentPhase();
                break;
            case 'quiz':
                quizPhase();
                break;
            case 'answer':
                showScreen('screen-quiz');
                break;
            case 'result':
                resultPhase();
                break;
            case 'menu':
                menuPhase();
                break;
        }
    }

    function mainMenuPhase() {
        showScreen('screen-main-menu');

        if (window.Continents) {
            window.Continents.deactivate();
        }

        const menuOptions = document.querySelectorAll('.main-menu__option');

        // Reset and select first option
        selectedMainMenuIndex = 0;
        menuOptions.forEach((option, index) => {
            option.classList.remove('main-menu__option--selected');
            if (index === 0) {
                option.classList.add('main-menu__option--selected');
            }
        });

        if (window.SelectButton) {
            window.SelectButton.startMainMenuLED();
        }
    }

    function infoPhase() {
        showScreen('screen-info');

        fetch('/select/led/on', { method: 'POST' })
            .then(r => r.json())
            .then(data => console.log('Select LED on:', data));
    }

    function continentsPhase() {
        showScreen('screen-continents');

        if (window.Continents) {
            window.Continents.activate();
        }

        if (window.SelectButton) {
            window.SelectButton.stopMainMenuLED();
        }
        fetch('/select/led/off', { method: 'POST' })
            .then(r => r.json())
            .then(data => console.log('Select LED off:', data));
    }

    let selectedContinentOptionIndex = 1;

    function selectedContinentPhase() {
        showScreen('screen-selected-continent');

        const continentNameEl = document.getElementById('selected-continent-name');
        if (continentNameEl && currentContinentKey && gameData.continents[currentContinentKey]) {
            continentNameEl.textContent = gameData.continents[currentContinentKey].name;
        }

        const options = document.querySelectorAll('.selected-continent__option');
        options.forEach((option, index) => {
            option.classList.remove('selected-continent__option--selected');
            if (index === selectedContinentOptionIndex) {
                option.classList.add('selected-continent__option--selected');
            }
        });

        if (currentContinentKey && gameData.continents[currentContinentKey]) {
            const color = gameData.continents[currentContinentKey].color;
            fetch('/ledstrip/color', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ color: color })
            })
                .then(r => r.json())
                .then(data => console.log('LED strip color set:', data));
        }

        // Turn on select LED
        fetch('/select/led/on', { method: 'POST' })
            .then(r => r.json())
            .then(data => console.log('Select LED on (selected continent):', data));
    }

    // Handle joystick
    function handleSelectedContinentJoystick(direction) {
        const options = document.querySelectorAll('.selected-continent__option');
        if (options.length === 0) return;

        options[selectedContinentOptionIndex].classList.remove('selected-continent__option--selected');

        if (direction === 'left') {
            selectedContinentOptionIndex = Math.max(0, selectedContinentOptionIndex - 1);
        } else if (direction === 'right') {
            selectedContinentOptionIndex = Math.min(options.length - 1, selectedContinentOptionIndex + 1);
        }

        options[selectedContinentOptionIndex].classList.add('selected-continent__option--selected');
    }

    function handleSelectedContinentSelection() {
        const options = document.querySelectorAll('.selected-continent__option');
        const selectedOption = options[selectedContinentOptionIndex];
        const action = selectedOption.getAttribute('data-action');

        // Turn off LED strip when leaving this screen
        fetch('/ledstrip/off', { method: 'POST' })
            .then(r => r.json())
            .then(data => console.log('LED strip turned off:', data))
            .catch(err => console.error('Failed to turn off LED strip:', err));

        switch (action) {
            case 'back':
                console.log('Going back to continent selection');
                currentContinentKey = null;
                setPhase('continents');
                break;
            case 'start':
                console.log('Starting game with continent:', currentContinentKey);
                if (!gameActive && currentContinentKey) {
                    const quiz = getRandomQuiz(currentContinentKey);
                    if (quiz) {
                        startGame(quiz, currentContinentKey);
                    }
                }
                break;
        }
    }


    function quizPhase() {
        showScreen('screen-quiz');

        // Show continent name
        if (currentContinentKey && gameData.continents[currentContinentKey]) {
            const continentDisplay = document.getElementById('continent-name');
            if (continentDisplay) {
                continentDisplay.textContent = gameData.continents[currentContinentKey].name;
            }
        }

        const animalImg = document.getElementById("photoCamouflage");
        const hintImg = document.getElementById("hint-image");

        if (animalImg && currentQuiz) {
            animalImg.src = currentQuiz.camouflageImage;
            animalImg.style.opacity = '1';
        }

        if (hintImg) {
            hintImg.style.display = 'none';
            hintImg.style.opacity = '1';
            hintImg.src = '';
        }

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

        if (window.HintButton) {
            window.HintButton.resetHints();
        }

        if (window.SoundButton) {
            window.SoundButton.resetSounds();
        }

        // Display choices
        displayQuizChoices();

        // Start LEDs (white)
        fetch('/makey/start', { method: 'POST' })
            .then(r => r.json())
            .then(data => console.log('Game started:', data));

        fetch('/select/led/on', { method: 'POST' })
            .then(r => r.json())
            .then(data => console.log('Select LED on:', data));

        // Start timer
        startTimer(120);
    }

    function resultPhase() {
        showScreen('screen-result');

        if (window.HintButton && window.HintButton.stopHintTimer) {
            window.HintButton.stopHintTimer();
        }

        if (window.SoundButton && window.SoundButton.stopSoundTimer) {
            window.SoundButton.stopSoundTimer();
        }

        fetch('/select/led/on', { method: 'POST' })
            .then(r => r.json())
            .then(data => console.log('Select LED on:', data));

        setTimeout(() => {
            fetch('/select/led/blink', { method: 'POST' })
                .then(r => r.json())
                .then(data => console.log('Select LED blinking:', data));
        }, 10000);
    }

    function menuPhase() {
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

        fetch('/select/led/on', { method: 'POST' })
            .then(r => r.json())
            .then(data => console.log('Select LED on:', data));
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

    // Quiz management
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

    // Handle continent selection
    function continentSelection(continentKey) {
        if (!gameActive) {
            currentContinentKey = continentKey;
            setPhase('selected-continent');
        }
    }

    // Generate choices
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

    // Start timer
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
                    endGame('menu', true);
                }
            }
        }, 1000);
    }

    // Start game
    function startGame(quiz, continentKey) {
        if (gameActive || !quiz) return;
        gameActive = true;
        currentQuiz = quiz;
        currentContinentKey = continentKey;

        console.log('Starting game with quiz:', quiz);

        quizChoices = generateQuizChoices(quiz, continentKey);
        if (!quizChoices) {
            console.error('Failed to generate quiz choices');
            return;
        }

        setPhase('quiz');
    }

    // Display choices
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

    // Joystick navigation
    function joystickSelection(direction) {
        const result = window.Joystick.moveSelection(
            direction,
            currentPhase,
            selectedMainMenuIndex,
            selectedChoiceIndex,
            selectedMenuIndex
        );

        // Update local state
        selectedMainMenuIndex = result.selectedMainMenuIndex;
        selectedChoiceIndex = result.selectedChoiceIndex;
        selectedMenuIndex = result.selectedMenuIndex;
    }

    // Submit answer
    function submitAnswer() {
        if (currentPhase !== 'answer') return;

        clearInterval(timerInterval);

        const selectedQuiz = quizChoices[selectedChoiceIndex];
        const isCorrect = selectedQuiz.id === currentQuiz.id;

        const choicesContainer = document.getElementById('quiz-choices');
        const choiceElements = choicesContainer.querySelectorAll('.quiz__choice');

        if (isCorrect) {
            // Stop hint timer
            if (window.HintButton && window.HintButton.stopHintTimer) {
                window.HintButton.stopHintTimer();
            }

            quizChoices.forEach((quiz, index) => {
                if (quiz.id === currentQuiz.id) {
                    choiceElements[index].classList.add('quiz__choice--correct');
                }
            });

            // Show highlight image after delay
            setTimeout(() => {
                const camouflageImg = document.getElementById('photoCamouflage');
                const hintImg = document.getElementById('hint-image');

                if (camouflageImg && hintImg && currentQuiz.highlightImage) {
                    hintImg.src = currentQuiz.highlightImage;
                    hintImg.style.display = 'block';
                    hintImg.style.opacity = '1';
                    camouflageImg.style.opacity = '0';
                }
            }, 1500);

            setTimeout(() => {
                showResult(isCorrect);
            }, 4000);
        } else {
            choiceElements[selectedChoiceIndex].classList.add('quiz__choice--incorrect');

            setTimeout(() => {
                choiceElements.forEach(el => {
                    el.classList.remove('quiz__choice--incorrect', 'quiz__choice--correct', 'quiz__choice--selected');
                });

                selectedChoiceIndex = 0;
                choiceElements[0].classList.add('quiz__choice--selected');

                setPhase('answer');
            }, 1500);
        }
    }

    // Show result
    function showResult(isCorrect) {
        const resultTitle = document.getElementById('result-title');
        const resultImage = document.getElementById('result-animal-image');
        const resultDescription = document.getElementById('result-description');

        resultTitle.textContent = `${currentQuiz.animalName}!`;
        resultTitle.className = 'result__title';

        resultImage.src = currentQuiz.animalImage;
        resultDescription.textContent = currentQuiz.description;

        setPhase('result');
    }

    // End game
    function endGame(targetPhase = 'main-menu', keepContinent = false) {
        gameActive = false;
        clearInterval(timerInterval);

        if (window.HintButton) {
            window.HintButton.stopHintTimer();
        }

        if (window.SoundButton) {
            window.SoundButton.stopSoundTimer();
        }

        if (window.Continents) {
            window.Continents.deactivate();
        }

        currentQuiz = null;
        quizChoices = [];

        if (!keepContinent) {
            currentContinentKey = null;
        }

        // Stop LEDs
        fetch('/makey/stop', { method: 'POST' })
            .then(r => r.json())
            .then(data => console.log('Game stopped:', data));

        setPhase(targetPhase);
    }

    // Handle menu selection
    function handleMenuSelection() {
        const menuOptions = document.querySelectorAll('.menu__option');
        const selectedOption = menuOptions[selectedMenuIndex];
        const action = selectedOption.getAttribute('data-action');

        switch (action) {
            case 'continue':
                gameActive = false;
                clearInterval(timerInterval);
                document.dispatchEvent(new CustomEvent('game:end'));
                currentQuiz = null;
                quizChoices = [];

                setTimeout(() => {
                    const quiz = getRandomQuiz(currentContinentKey);
                    if (quiz) {
                        startGame(quiz, currentContinentKey);
                    }
                }, 100);
                break;
            case 'change':
                endGame('continents');
                break;
            case 'stop':
                endGame();
                break;
        }
    }

    // Handle main menu selection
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

    // Initialize joystick
    window.Joystick.initialize(joystickSelection);

    // Initialize continents selection
    if (window.Continents) {
        window.Continents.initialize(continentSelection);
    }



    // Initialize application
    async function initialize() {
        await loadGameData();
        setPhase('main-menu');
    }

    initialize();

    window.Game = {
        startGame,
        endGame,
        isActive: () => gameActive,
        getCurrentQuiz: () => currentQuiz,
        getCurrentPhase: () => currentPhase,
        setPhase,
        submitAnswer,
        handleMainMenuSelection,
        handleMenuSelection,
        handleSelectedContinentJoystick,
        handleSelectedContinentSelection
    };
})();
