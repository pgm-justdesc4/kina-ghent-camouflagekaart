import * as Globals from './globalVariables.js';
import * as Data from './data.js';
import * as Phases from './phases.js';
import * as Inactivity from './inactivity.js';
import * as GameGrid from './variants/gridGame.js';
import * as GameChoices from './variants/choicesGame.js';
import * as Timer from './timer.js';
import * as Joystick from '../makey/joystick.js';
import * as Continents from '../makey/continents.js';
import { stopHintTimer } from '../buttons/hintButton.js';
import { stopSoundTimer } from '../buttons/soundButton.js';

export function startGame(quiz, continentKey) {
    const gameActive = Globals.get('gameActive');
    if (gameActive || !quiz) return;

    Globals.set('gameActive', true);
    Globals.set('answerCooldown', false);
    Globals.set('gridAnswerCooldown', false);
    Globals.set('currentQuiz', quiz);
    Globals.set('currentContinentKey', continentKey);

    console.log('Starting game with quiz:', quiz);

    const quizChoices = Data.generateQuizChoices(quiz, continentKey);
    if (!quizChoices) {
        console.error('Failed to generate quiz choices');
        return;
    }
    Globals.set('quizChoices', quizChoices);

    Phases.setPhase('grid-game');
}

export function endGame(targetPhase = 'main-menu', keepContinent = false) {
    Globals.set('gameActive', false);

    const timerInterval = Globals.get('timerInterval');
    clearInterval(timerInterval);
    Inactivity.clear();

    stopHintTimer();
    stopSoundTimer();
    Continents.deactivate();

    const gridOverlay = document.getElementById('grid-overlay');
    if (gridOverlay) {
        gridOverlay.style.display = 'none';
    }

    Globals.set('currentQuiz', null);
    Globals.set('quizChoices', []);
    Globals.set('selectedGridPosition', 1);
    Globals.set('gridAnswerCooldown', false);

    if (!keepContinent) {
        Globals.set('currentContinentKey', null);
    }

    Phases.setPhase(targetPhase);
}

export async function initialize() {
    // Set up circular dependency callbacks
    Inactivity.setEndGameCallback(endGame);
    Timer.setCallbacks(Phases.setPhase, GameChoices.handleTimeout, GameGrid.handleTimeout);
    GameGrid.setPhaseCallback(Phases.setPhase);
    GameChoices.setPhaseCallback(Phases.setPhase);

    await Data.load();

    const GameNavigation = await import('./navigation.js');
    GameNavigation.setCallbacks(startGame, endGame);

    Joystick.initialize(GameNavigation.joystickSelection);
    Continents.initialize(GameNavigation.continentSelection);

    Phases.setPhase('main-menu');
}

export function isActive() {
    return Globals.get('gameActive');
}

export function getCurrentQuiz() {
    return Globals.get('currentQuiz');
}

export function getCurrentPhase() {
    return Globals.get('currentPhase');
}

// Initialize the game when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        initialize();
    });
} else {
    initialize();
}
