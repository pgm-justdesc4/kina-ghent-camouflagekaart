import * as Globals from './globalVariables.js';
import * as Inactivity from './inactivity.js';
import * as Phases from './phases.js';
import * as Data from './data.js';
import * as GameGrid from './variants/gridGame.js';
import * as Joystick from '../makey/joystick.js';

// Callbacks will be set by main.js
let startGameCallback = null;
let endGameCallback = null;

export function setCallbacks(startGame, endGame) {
    startGameCallback = startGame;
    endGameCallback = endGame;
}

export function joystickSelection(direction) {
    Inactivity.reset();

    const currentPhase = Globals.get('currentPhase');

    if (currentPhase === 'grid-game') {
        GameGrid.navigate(direction);
        return;
    }

    const selectedMainMenuIndex = Globals.get('selectedMainMenuIndex');
    const selectedChoiceIndex = Globals.get('selectedChoiceIndex');
    const selectedMenuIndex = Globals.get('selectedMenuIndex');

    const result = Joystick.moveSelection(
        direction,
        currentPhase,
        selectedMainMenuIndex,
        selectedChoiceIndex,
        selectedMenuIndex
    );

    Globals.set('selectedMainMenuIndex', result.selectedMainMenuIndex);
    Globals.set('selectedChoiceIndex', result.selectedChoiceIndex);
    Globals.set('selectedMenuIndex', result.selectedMenuIndex);
}

export function handleSelectedContinentJoystick(direction) {
    Inactivity.reset();

    const options = document.querySelectorAll('.selected-continent__option');
    if (options.length === 0) return;

    let selectedContinentOptionIndex = Globals.get('selectedContinentOptionIndex');
    options[selectedContinentOptionIndex].classList.remove('selected-continent__option--selected');

    if (direction === 'left') {
        selectedContinentOptionIndex = Math.max(0, selectedContinentOptionIndex - 1);
    } else if (direction === 'right') {
        selectedContinentOptionIndex = Math.min(options.length - 1, selectedContinentOptionIndex + 1);
    }

    Globals.set('selectedContinentOptionIndex', selectedContinentOptionIndex);
    options[selectedContinentOptionIndex].classList.add('selected-continent__option--selected');
}

export function handleSelectedContinentSelection() {
    Inactivity.reset();

    const selectedContinentOptionIndex = Globals.get('selectedContinentOptionIndex');
    const options = document.querySelectorAll('.selected-continent__option');
    const selectedOption = options[selectedContinentOptionIndex];
    const action = selectedOption.getAttribute('data-action');

    fetch('/ledstrip/off', { method: 'POST' })
        .then(r => r.json())
        .then(data => console.log('LED strip turned off:', data))
        .catch(err => console.error('Failed to turn off LED strip:', err));

    switch (action) {
        case 'back':
            console.log('Going back to continent selection');
            Globals.set('currentContinentKey', null);
            Phases.setPhase('continents');
            break;
        case 'start':
            fetch('/select/led/off', { method: 'POST' })
                .then(r => r.json())
                .then(data => console.log('Select LED turned off:', data))
                .catch(err => console.error('Failed to turn off select LED:', err));
            Phases.setPhase('info');
            break;
    }
}

export function handleMainMenuSelection() {
    Inactivity.reset();

    const selectedMainMenuIndex = Globals.get('selectedMainMenuIndex');
    const menuOptions = document.querySelectorAll('.main-menu__option');
    const selectedOption = menuOptions[selectedMainMenuIndex];
    const action = selectedOption.getAttribute('data-action');

    switch (action) {
        case 'start':
            console.log('Starting game - going to continents');
            Phases.setPhase('continents');
            break;
        case 'info':
            console.log('Opening info screen');
            Phases.setPhase('info');
            break;
    }
}

export function handleMenuSelection() {
    Inactivity.reset();

    const selectedMenuIndex = Globals.get('selectedMenuIndex');
    const menuOptions = document.querySelectorAll('.menu__option');
    const selectedOption = menuOptions[selectedMenuIndex];
    const action = selectedOption.getAttribute('data-action');

    const currentContinentKey = Globals.get('currentContinentKey');

    switch (action) {
        case 'continue':
            if (currentContinentKey && Data.allQuizzesPlayed(currentContinentKey)) {
                console.log('All quizzes played, cannot continue');
                return;
            }

            Globals.set('gameActive', false);
            const timerInterval = Globals.get('timerInterval');
            clearInterval(timerInterval);
            document.dispatchEvent(new CustomEvent('game:end'));
            Globals.set('currentQuiz', null);
            Globals.set('quizChoices', []);

            setTimeout(() => {
                const quiz = Data.getRandomQuiz(currentContinentKey);
                if (quiz && startGameCallback) {
                    startGameCallback(quiz, currentContinentKey);
                }
            }, 100);
            break;
        case 'change':
            Globals.set('playedQuizIds', []);
            if (endGameCallback) {
                endGameCallback('continents');
            }
            break;
        case 'stop':
            Globals.set('playedQuizIds', []);
            if (endGameCallback) {
                endGameCallback();
            }
            break;
    }
}

export function handleInfoSelection() {
    Inactivity.reset();

    const currentContinentKey = Globals.get('currentContinentKey');
    const gameActive = Globals.get('gameActive');

    console.log('Info screen - starting game with continent:', currentContinentKey);
    if (!gameActive && currentContinentKey) {
        const quiz = Data.getRandomQuiz(currentContinentKey);
        if (quiz && startGameCallback) {
            startGameCallback(quiz, currentContinentKey);
        }
    }
}

export function continentSelection(continentKey) {
    const gameActive = Globals.get('gameActive');
    if (!gameActive) {
        Inactivity.reset();
        Globals.set('currentContinentKey', continentKey);
        Globals.set('playedQuizIds', []);
        Phases.setPhase('selected-continent');
    }
}
