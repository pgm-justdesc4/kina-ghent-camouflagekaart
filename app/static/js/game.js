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
    let playedQuizIds = [];
    let answerCooldown = false;
    let inactivityTimer = null;
    let selectedGridPosition = 1;
    let gridAnswerCooldown = false;
    let currentTimeLeft = 0;
    const INACTIVITY_TIMEOUT = 120000;

    function resetInactivityTimer() {
        clearTimeout(inactivityTimer);

        if (currentPhase === 'main-menu') {
            return;
        }

        inactivityTimer = setTimeout(() => {
            console.log('Inactivity timeout - returning to main menu');
            endGame('main-menu', false);
        }, INACTIVITY_TIMEOUT);
    }

    function clearInactivityTimer() {
        clearTimeout(inactivityTimer);
        inactivityTimer = null;
    }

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

        // Reset inactivity timer on phase change
        resetInactivityTimer();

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
            case 'grid-game':
                gridGamePhase();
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

        // Clear inactivity timer on main menu
        clearInactivityTimer();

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

        // Explicitly turn off LED strip - it will start blinking when guide popup is closed
        fetch('/ledstrip/off', { method: 'POST' })
            .then(r => r.json())
            .then(data => console.log('LED strip off:', data))
            .catch(err => console.error('Failed to turn off LED strip:', err));
    }

    let selectedContinentOptionIndex = 1;

    function selectedContinentPhase() {
        showScreen('screen-selected-continent');

        // Deactivate continent selection to prevent changing continent on this screen
        if (window.Continents) {
            window.Continents.deactivate();
        }

        const continentNameEl = document.getElementById('selected-continent-name');
        if (continentNameEl && currentContinentKey && gameData.continents[currentContinentKey]) {
            continentNameEl.textContent = gameData.continents[currentContinentKey].name;
        }

        // Update continent SVG image and background color
        const continentSvgEl = document.getElementById('selected-continent-svg');
        const continentSvgContainer = document.querySelector('.selected-continent__svg-container');

        if (continentSvgEl && currentContinentKey) {
            const continentSvgMap = {
                'afrika': '/static/img/Continents-AF.png',
                'azie': '/static/img/Continents-AS.png',
                'europa': '/static/img/Continents-EU.png',
                'noord-amerika': '/static/img/Continents-NA.png',
                'zuid-amerika': '/static/img/Continents-SA.png',
                'oceanie': '/static/img/Continents-AU.png',
                'antarctica': '/static/img/Antartica.svg'
            };
            continentSvgEl.src = continentSvgMap[currentContinentKey] || '';
        }

        // // Set background color per continent
        // if (continentSvgContainer && currentContinentKey) {
        //     const continentColorMap = {
        //         'afrika': '#f7784f',
        //         'azie': '#26d1a6',
        //         'europa': '#f5f2e3',
        //         'noord-amerika': '#00f0a8ff',
        //         'zuid-amerika': '#ff0707ff',
        //         'oceanie': '#f7784f',
        //         'antarctica': '#b5b1b1ff'
        //     };
        //     continentSvgContainer.style.backgroundColor = continentColorMap[currentContinentKey] || '#26d1a6';
        // }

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
        resetInactivityTimer();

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
        resetInactivityTimer();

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
                fetch('/select/led/off', { method: 'POST' })
                    .then(r => r.json())
                    .then(data => console.log('Select LED turned off:', data))
                    .catch(err => console.error('Failed to turn off select LED:', err));
                setPhase('info');
                break;
        }
    }

    function gridGamePhase() {
        showScreen('screen-quiz');

        // Show grid game section, hide choice game section
        const gridSection = document.getElementById('grid-game-section');
        const choiceSection = document.getElementById('choice-game-section');
        if (gridSection) gridSection.style.display = 'flex';
        if (choiceSection) choiceSection.style.display = 'none';

        const animalImg = document.getElementById("photoCamouflage");
        const hintImg = document.getElementById("hint-image");
        const gridOverlay = document.getElementById("grid-overlay");

        if (animalImg && currentQuiz) {
            animalImg.src = currentQuiz.camouflageImage;
            animalImg.style.opacity = '1';
        }

        if (hintImg) {
            hintImg.style.display = 'none';
            hintImg.style.opacity = '1';
            hintImg.src = '';
        }

        if (gridOverlay) {
            gridOverlay.style.display = 'grid';
            // Reset grid cells
            const cells = gridOverlay.querySelectorAll('.grid-cell');
            cells.forEach(cell => {
                cell.classList.remove('grid-cell--selected', 'grid-cell--correct', 'grid-cell--incorrect');
            });
            // Select first cell by default
            selectedGridPosition = 1;
            cells[0].classList.add('grid-cell--selected');
        }

        const timer = document.getElementById('timer');
        if (timer) {
            timer.style.display = 'inline-block';
        }

        const hintCounter = document.getElementById('hint-counter');
        if (hintCounter) {
            hintCounter.style.display = 'block';
        }

        const soundCounter = document.getElementById('sound-counter');
        if (soundCounter) {
            soundCounter.style.display = 'block';
        }

        if (window.HintButton) {
            window.HintButton.resetHints();
        }

        if (window.SoundButton) {
            window.SoundButton.resetSounds();
        }

        gridAnswerCooldown = false;

        fetch('/select/led/on', { method: 'POST' })
            .then(r => r.json())
            .then(data => console.log('Select LED on:', data));

        // Start timer
        startTimer(120);
    }


    function quizPhase() {
        showScreen('screen-quiz');

        // Hide grid game section, show choice game section
        const gridSection = document.getElementById('grid-game-section');
        const choiceSection = document.getElementById('choice-game-section');
        if (gridSection) gridSection.style.display = 'none';
        if (choiceSection) choiceSection.style.display = 'flex';

        const animalImg = document.getElementById("photoCamouflageChoice");
        const highlightImg = document.getElementById("highlight-image");

        // Show highlight image instead of camouflage in second game
        if (animalImg && currentQuiz) {
            animalImg.src = currentQuiz.highlightImage;
            animalImg.style.opacity = '1';
        }

        if (highlightImg) {
            highlightImg.style.display = 'none';
            highlightImg.style.opacity = '0';
            highlightImg.src = '';
        }

        const choicesContainer = document.getElementById('quiz-choices');
        if (choicesContainer) {
            choicesContainer.style.display = 'flex';
        }

        const timer = document.getElementById('timer');
        if (timer) {
            timer.style.display = 'inline-block';
        }

        // Hide hint and sound counters in quiz phase
        const hintCounter = document.getElementById('hint-counter');
        if (hintCounter) {
            hintCounter.style.display = 'none';
        }

        const soundCounter = document.getElementById('sound-counter');
        if (soundCounter) {
            soundCounter.style.display = 'none';
        }

        // Display choices
        displayQuizChoices();

        fetch('/select/led/on', { method: 'POST' })
            .then(r => r.json())
            .then(data => console.log('Select LED on:', data));

        // Timer will be started separately after grid game or when starting fresh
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
        const continueButton = document.querySelector('.menu__option[data-action="continue"]');

        // Check if all quizzes have been played
        if (continueButton && currentContinentKey && allQuizzesPlayed(currentContinentKey)) {
            continueButton.disabled = true;
            continueButton.classList.add('menu__option--disabled');
            continueButton.innerHTML = `
                <img src="/static/img/continentpin.png" alt="Continent" class="continent-icon-endpage" />
                Werelddeel voltooid!
            `;
            // Select the second option (change continent) instead
            selectedMenuIndex = 1;
        } else {
            if (continueButton) {
                continueButton.disabled = false;
                continueButton.classList.remove('menu__option--disabled');
                continueButton.innerHTML = `
                    <img src="/static/img/continentpin.png" alt="Continent" class="continent-icon-endpage" />
                    <span style="font-size: 1.4rem; margin-top: 0.5rem;">Verder spelen in hetzelfde werelddeel?</span>
                `;
            }
            selectedMenuIndex = 0;
        }

        // Reset and select appropriate option
        menuOptions.forEach((option, index) => {
            option.classList.remove('menu__option--selected');
            if (index === selectedMenuIndex) {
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

    // Check if all quizzes in continent have been played
    function allQuizzesPlayed(continentKey) {
        if (!gameData || !gameData.continents[continentKey]) {
            return false;
        }
        const quizzes = gameData.continents[continentKey].quizzes;
        return playedQuizIds.length >= quizzes.length;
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

        // If there's only one quiz, return it
        if (quizzes.length === 1) {
            return quizzes[0];
        }

        // Filter out already played quizzes in this session
        let availableQuizzes = quizzes.filter(q => !playedQuizIds.includes(q.id));

        // If all quizzes have been played, reset and start over
        if (availableQuizzes.length === 0) {
            console.log('All quizzes played, resetting for new round');
            playedQuizIds = [];
            availableQuizzes = quizzes;
        }

        const selectedQuiz = availableQuizzes[Math.floor(Math.random() * availableQuizzes.length)];
        playedQuizIds.push(selectedQuiz.id);
        console.log('Selected quiz:', selectedQuiz.id, 'Played so far:', playedQuizIds);
        return selectedQuiz;
    }

    // Handle continent selection
    function continentSelection(continentKey) {
        if (!gameActive) {
            resetInactivityTimer();
            currentContinentKey = continentKey;
            playedQuizIds = []; // Reset played quizzes when changing continent
            setPhase('selected-continent');
        }
    }

    // Generate choices from quiz data and randomize order
    function generateQuizChoices(correctQuiz, continentKey) {
        if (!correctQuiz.choices || correctQuiz.choices.length < 3) {
            console.error('Quiz does not have valid choices defined');
            return null;
        }

        return correctQuiz.choices
            .slice()
            .sort(() => Math.random() - 0.5);
    }

    // Start timer
    function startTimer(duration) {
        clearInterval(timerInterval);
        let timeLeft = duration;
        currentTimeLeft = timeLeft;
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
            currentTimeLeft = timeLeft;
            if (display) {
                display.textContent = formatTime(timeLeft);
            }

            // Switch to answer phase at 119 seconds (after 1 second) for quiz phase only
            if (timeLeft === 119 && currentPhase === 'quiz') {
                setPhase('answer');
            }

            if (timeLeft <= 0) {
                clearInterval(timerInterval);
                if (display) {
                    display.textContent = "00:00";
                }

                if (currentPhase === 'answer' || currentPhase === 'quiz') {
                    // Show correct answer and then go to result
                    handleTimeoutQuiz();
                } else if (currentPhase === 'grid-game') {
                    // Show correct grid position and then go to quiz phase
                    handleTimeoutGrid();
                }
            }
        }, 1000);
    }

    // Handle grid game timeout
    function handleTimeoutGrid() {
        console.log('Grid game timeout - showing correct answer');

        const gridOverlay = document.getElementById('grid-overlay');
        if (!gridOverlay) return;

        const cells = gridOverlay.querySelectorAll('.grid-cell');

        // Highlight the correct cell(s)
        if (Array.isArray(currentQuiz.gridPosition)) {
            currentQuiz.gridPosition.forEach(pos => {
                cells[pos - 1].classList.add('grid-cell--correct');
            });
        } else {
            cells[currentQuiz.gridPosition - 1].classList.add('grid-cell--correct');
        }

        // Stop hint and sound timers
        if (window.HintButton && window.HintButton.stopHintTimer) {
            window.HintButton.stopHintTimer();
        }
        if (window.SoundButton && window.SoundButton.stopSoundTimer) {
            window.SoundButton.stopSoundTimer();
        }

        // Wait to show correct answer, then move to quiz phase
        setTimeout(() => {
            if (gridOverlay) {
                gridOverlay.style.display = 'none';
            }
            setPhase('quiz');
            startTimer(120);
        }, 3000);
    }

    // Handle quiz timeout
    function handleTimeoutQuiz() {
        console.log('Quiz timeout - showing correct answer');

        const choicesContainer = document.getElementById('quiz-choices');
        const choiceElements = choicesContainer.querySelectorAll('.quiz__choice');

        // Find and highlight the correct answer
        quizChoices.forEach((choiceName, index) => {
            if (choiceName === currentQuiz.animalName) {
                choiceElements[index].classList.add('quiz__choice--correct');
            }
        });

        setPhase('highlight-animal');

        // Wait to show correct answer, then show result
        setTimeout(() => {
            showResult();
        }, 3000);
    }

    // Start game
    function startGame(quiz, continentKey) {
        if (gameActive || !quiz) return;
        gameActive = true;
        answerCooldown = false; // Reset cooldown for new game
        gridAnswerCooldown = false; // Reset grid cooldown for new game
        currentQuiz = quiz;
        currentContinentKey = continentKey;

        console.log('Starting game with quiz:', quiz);

        quizChoices = generateQuizChoices(quiz, continentKey);
        if (!quizChoices) {
            console.error('Failed to generate quiz choices');
            return;
        }

        // Start with grid game phase
        setPhase('grid-game');
    }

    // Display choices
    function displayQuizChoices() {
        const choicesContainer = document.getElementById('quiz-choices');
        const choiceElements = choicesContainer.querySelectorAll('.quiz__choice');

        quizChoices.forEach((choiceName, index) => {
            const choiceEl = choiceElements[index];
            const textEl = choiceEl.querySelector('.quiz__choice-text');
            textEl.textContent = choiceName;
            choiceEl.classList.remove('quiz__choice--selected', 'quiz__choice--correct', 'quiz__choice--incorrect');
        });

        // Select first choice by default
        selectedChoiceIndex = 0;
        choiceElements[0].classList.add('quiz__choice--selected');
        choicesContainer.style.display = 'flex';
    }

    // Joystick navigation
    function joystickSelection(direction) {
        resetInactivityTimer();

        // Handle grid navigation separately
        if (currentPhase === 'grid-game') {
            navigateGrid(direction);
            return;
        }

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

    // Grid navigation
    function navigateGrid(direction) {
        if (currentPhase !== 'grid-game') return;

        resetInactivityTimer();

        const gridOverlay = document.getElementById('grid-overlay');
        if (!gridOverlay) return;

        const cells = gridOverlay.querySelectorAll('.grid-cell');

        // Remove selected class from current position
        const oldPosition = selectedGridPosition;
        cells[oldPosition - 1].classList.remove('grid-cell--selected');

        // Grid is 4 columns x 3 rows (12 cells total)
        const cols = 4;
        const rows = 3;
        const currentRow = Math.floor((selectedGridPosition - 1) / cols);
        const currentCol = (selectedGridPosition - 1) % cols;

        switch (direction) {
            case 'up':
                if (currentRow > 0) {
                    selectedGridPosition -= cols;
                }
                break;
            case 'down':
                if (currentRow < rows - 1) {
                    selectedGridPosition += cols;
                }
                break;
            case 'left':
                if (currentCol > 0) {
                    selectedGridPosition -= 1;
                }
                break;
            case 'right':
                if (currentCol < cols - 1) {
                    selectedGridPosition += 1;
                }
                break;
        }

        // Add selected class to new position
        cells[selectedGridPosition - 1].classList.add('grid-cell--selected');
    }

    // Submit grid answer
    function submitGridAnswer() {
        if (currentPhase !== 'grid-game') return;
        if (gridAnswerCooldown) return;

        resetInactivityTimer();

        gridAnswerCooldown = true;

        const gridOverlay = document.getElementById('grid-overlay');
        if (!gridOverlay) return;

        const cells = gridOverlay.querySelectorAll('.grid-cell');
        const selectedCell = cells[selectedGridPosition - 1];

        // Check if gridPosition is an array or a single number
        let isCorrect = false;
        if (Array.isArray(currentQuiz.gridPosition)) {
            isCorrect = currentQuiz.gridPosition.includes(selectedGridPosition);
        } else {
            isCorrect = currentQuiz.gridPosition === selectedGridPosition;
        }

        if (isCorrect) {
            console.log('Correct grid position!');
            selectedCell.classList.add('grid-cell--correct');

            // Turn LED strip green for correct answer
            fetch('/ledstrip/color', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ color: 96 })
            }).then(r => r.json())
                .then(data => console.log('LED strip green:', data));

            // Stop hint and sound timers
            if (window.HintButton && window.HintButton.stopHintTimer) {
                window.HintButton.stopHintTimer();
            }
            if (window.SoundButton && window.SoundButton.stopSoundTimer) {
                window.SoundButton.stopSoundTimer();
            }

            // Wait a moment, then transition to quiz phase
            setTimeout(() => {
                // Turn off LED strip
                fetch('/ledstrip/off', { method: 'POST' })
                    .then(r => r.json())
                    .then(data => console.log('LED strip off:', data));

                // Hide grid overlay
                if (gridOverlay) {
                    gridOverlay.style.display = 'none';
                }
                // Stop the grid game timer before starting quiz phase
                clearInterval(timerInterval);
                setPhase('quiz');
                // Start a new 2-minute timer for the quiz phase
                startTimer(120);
            }, 2000);
        } else {
            console.log('Incorrect grid position');
            selectedCell.classList.add('grid-cell--incorrect');

            // Turn LED strip red for incorrect answer
            fetch('/ledstrip/color', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ color: 0 })
            }).then(r => r.json())
                .then(data => console.log('LED strip red:', data));

            setTimeout(() => {
                // Turn off LED strip
                fetch('/ledstrip/off', { method: 'POST' })
                    .then(r => r.json())
                    .then(data => console.log('LED strip off:', data));

                selectedCell.classList.remove('grid-cell--incorrect');
                // Don't add selected class back - just leave it transparent
                gridAnswerCooldown = false;
            }, 1500);
        }
    }

    // Submit answer
    function submitAnswer() {
        if (currentPhase !== 'answer') return;
        if (answerCooldown) return; // Prevent multiple submissions

        resetInactivityTimer();

        answerCooldown = true;
        clearInterval(timerInterval);

        const selectedChoiceName = quizChoices[selectedChoiceIndex];
        const isCorrect = selectedChoiceName === currentQuiz.animalName;

        const choicesContainer = document.getElementById('quiz-choices');
        const choiceElements = choicesContainer.querySelectorAll('.quiz__choice');

        if (isCorrect) {
            setPhase('highlight-animal');

            // Turn LED strip green for correct answer
            fetch('/ledstrip/color', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ color: 96 })
            }).then(r => r.json())
                .then(data => console.log('LED strip green:', data));

            // Stop hint timer
            if (window.HintButton && window.HintButton.stopHintTimer) {
                window.HintButton.stopHintTimer();
            }

            // Mark the selected choice as correct
            choiceElements[selectedChoiceIndex].classList.add('quiz__choice--correct');

            // Image is already showing the highlight, just wait before showing result
            setTimeout(() => {
                // Turn off LED strip
                fetch('/ledstrip/off', { method: 'POST' })
                    .then(r => r.json())
                    .then(data => console.log('LED strip off:', data));

                showResult();
                // Cooldown will be reset when new game starts
            }, 3000);
        } else {
            choiceElements[selectedChoiceIndex].classList.add('quiz__choice--incorrect');

            // Turn LED strip red for incorrect answer
            fetch('/ledstrip/color', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ color: 0 })
            }).then(r => r.json())
                .then(data => console.log('LED strip red:', data));

            setTimeout(() => {
                // Turn off LED strip
                fetch('/ledstrip/off', { method: 'POST' })
                    .then(r => r.json())
                    .then(data => console.log('LED strip off:', data));

                choiceElements.forEach(el => {
                    el.classList.remove('quiz__choice--incorrect', 'quiz__choice--correct');
                });

                choiceElements[selectedChoiceIndex].classList.add('quiz__choice--selected');

                setPhase('answer');
                answerCooldown = false; // Reset cooldown after animation
                // Restart timer with remaining time
                startTimer(currentTimeLeft);
            }, 1500);
        }
    }

    // Show result
    function showResult() {
        const resultTitle = document.getElementById('result-title');
        const resultImage = document.getElementById('result-animal-image');
        const resultDescription = document.getElementById('result-description');

        resultTitle.textContent = currentQuiz.animalName;

        resultImage.src = currentQuiz.animalImage;
        resultDescription.innerHTML = currentQuiz.description;

        setPhase('result');
    }

    // End game
    function endGame(targetPhase = 'main-menu', keepContinent = false) {
        gameActive = false;
        clearInterval(timerInterval);
        clearInactivityTimer();

        if (window.HintButton) {
            window.HintButton.stopHintTimer();
        }

        if (window.SoundButton) {
            window.SoundButton.stopSoundTimer();
        }

        if (window.Continents) {
            window.Continents.deactivate();
        }

        // Reset grid overlay
        const gridOverlay = document.getElementById('grid-overlay');
        if (gridOverlay) {
            gridOverlay.style.display = 'none';
        }

        currentQuiz = null;
        quizChoices = [];
        selectedGridPosition = 1;
        gridAnswerCooldown = false;

        if (!keepContinent) {
            currentContinentKey = null;
        }

        setPhase(targetPhase);
    }

    // Handle menu selection
    function handleMenuSelection() {
        resetInactivityTimer();

        const menuOptions = document.querySelectorAll('.menu__option');
        const selectedOption = menuOptions[selectedMenuIndex];
        const action = selectedOption.getAttribute('data-action');

        switch (action) {
            case 'continue':
                // Check if all quizzes have been played
                if (currentContinentKey && allQuizzesPlayed(currentContinentKey)) {
                    console.log('All quizzes played, cannot continue');
                    return;
                }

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
                playedQuizIds = []; // Reset played quizzes when changing continent
                endGame('continents');
                break;
            case 'stop':
                playedQuizIds = []; // Reset played quizzes when stopping
                endGame();
                break;
        }
    }

    // Handle main menu selection
    function handleMainMenuSelection() {
        resetInactivityTimer();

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

    // Handle info screen selection (select button pressed)
    function handleInfoSelection() {
        resetInactivityTimer();

        console.log('Info screen - starting game with continent:', currentContinentKey);
        if (!gameActive && currentContinentKey) {
            const quiz = getRandomQuiz(currentContinentKey);
            if (quiz) {
                startGame(quiz, currentContinentKey);
            }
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
        submitGridAnswer,
        handleMainMenuSelection,
        handleMenuSelection,
        handleInfoSelection,
        handleSelectedContinentJoystick,
        handleSelectedContinentSelection,
        handleContinentSelection: continentSelection,
        resetInactivityTimer
    };
})();
