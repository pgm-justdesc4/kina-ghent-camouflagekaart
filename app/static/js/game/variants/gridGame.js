import * as Globals from '../globalVariables.js';
import * as Screens from '../screens.js';
import * as Inactivity from '../inactivity.js';
import * as Timer from '../timer.js';
import { resetHints, stopHintTimer } from '../../buttons/hintButton.js';
import { resetSounds, stopSoundTimer } from '../../buttons/soundButton.js';

// Callback will be set by phases module
let phaseCallback = null;

export function setPhaseCallback(callback) {
    phaseCallback = callback;
}

export function initPhase() {
    Screens.show('screen-quiz');

    const gridSection = document.getElementById('grid-game-section');
    const choiceSection = document.getElementById('choice-game-section');
    if (gridSection) gridSection.style.display = 'flex';
    if (choiceSection) choiceSection.style.display = 'none';

    const currentQuiz = Globals.get('currentQuiz');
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
        const cells = gridOverlay.querySelectorAll('.grid-cell');
        cells.forEach(cell => {
            cell.classList.remove('grid-cell--selected', 'grid-cell--correct', 'grid-cell--incorrect');
        });
        Globals.set('selectedGridPosition', 1);
        cells[0].classList.add('grid-cell--selected');
    }

    const timer = document.getElementById('timer');
    if (timer) timer.style.display = 'inline-block';

    const hintCounter = document.getElementById('hint-counter');
    if (hintCounter) hintCounter.style.display = 'block';

    const soundCounter = document.getElementById('sound-counter');
    if (soundCounter) soundCounter.style.display = 'block';

    resetHints();
    resetSounds();

    Globals.set('gridAnswerCooldown', false);

    fetch('/select/led/on', { method: 'POST' })
        .then(r => r.json())
        .then(data => console.log('Select LED on:', data));

    Timer.start(120);
}

export function navigate(direction) {
    const currentPhase = Globals.get('currentPhase');
    if (currentPhase !== 'grid-game') return;

    Inactivity.reset();

    const gridOverlay = document.getElementById('grid-overlay');
    if (!gridOverlay) return;

    const cells = gridOverlay.querySelectorAll('.grid-cell');
    let selectedGridPosition = Globals.get('selectedGridPosition');

    cells[selectedGridPosition - 1].classList.remove('grid-cell--selected');

    const cols = 4;
    const rows = 3;
    const currentRow = Math.floor((selectedGridPosition - 1) / cols);
    const currentCol = (selectedGridPosition - 1) % cols;

    switch (direction) {
        case 'up':
            if (currentRow > 0) selectedGridPosition -= cols;
            break;
        case 'down':
            if (currentRow < rows - 1) selectedGridPosition += cols;
            break;
        case 'left':
            if (currentCol > 0) selectedGridPosition -= 1;
            break;
        case 'right':
            if (currentCol < cols - 1) selectedGridPosition += 1;
            break;
    }

    Globals.set('selectedGridPosition', selectedGridPosition);
    cells[selectedGridPosition - 1].classList.add('grid-cell--selected');
}

export function submitAnswer() {
    const currentPhase = Globals.get('currentPhase');
    if (currentPhase !== 'grid-game') return;

    const gridAnswerCooldown = Globals.get('gridAnswerCooldown');
    if (gridAnswerCooldown) return;

    Inactivity.reset();
    Globals.set('gridAnswerCooldown', true);

    const gridOverlay = document.getElementById('grid-overlay');
    if (!gridOverlay) return;

    const selectedGridPosition = Globals.get('selectedGridPosition');
    const currentQuiz = Globals.get('currentQuiz');
    const cells = gridOverlay.querySelectorAll('.grid-cell');
    const selectedCell = cells[selectedGridPosition - 1];

    let isCorrect = false;
    if (Array.isArray(currentQuiz.gridPosition)) {
        isCorrect = currentQuiz.gridPosition.includes(selectedGridPosition);
    } else {
        isCorrect = currentQuiz.gridPosition === selectedGridPosition;
    }

    if (isCorrect) {
        console.log('Correct grid position!');
        selectedCell.classList.add('grid-cell--correct');

        fetch('/ledstrip/color', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ color: 96 })
        }).then(r => r.json())
            .then(data => console.log('LED strip green:', data));

        stopHintTimer();
        stopSoundTimer();

        setTimeout(() => {
            fetch('/ledstrip/off', { method: 'POST' })
                .then(r => r.json())
                .then(data => console.log('LED strip off:', data));

            if (gridOverlay) {
                gridOverlay.style.display = 'none';
            }

            const timerInterval = Globals.get('timerInterval');
            clearInterval(timerInterval);

            if (phaseCallback) {
                phaseCallback('quiz');
            }
            Timer.start(120);
        }, 2000);
    } else {
        console.log('Incorrect grid position');
        selectedCell.classList.add('grid-cell--incorrect');

        fetch('/ledstrip/color', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ color: 0 })
        }).then(r => r.json())
            .then(data => console.log('LED strip red:', data));

        setTimeout(() => {
            fetch('/ledstrip/off', { method: 'POST' })
                .then(r => r.json())
                .then(data => console.log('LED strip off:', data));

            selectedCell.classList.remove('grid-cell--incorrect');
            Globals.set('gridAnswerCooldown', false);
        }, 1500);
    }
}

export function handleTimeout() {
    console.log('Grid game timeout - showing correct answer');

    const currentQuiz = Globals.get('currentQuiz');
    const gridOverlay = document.getElementById('grid-overlay');
    if (!gridOverlay) return;

    const cells = gridOverlay.querySelectorAll('.grid-cell');

    if (Array.isArray(currentQuiz.gridPosition)) {
        currentQuiz.gridPosition.forEach(pos => {
            cells[pos - 1].classList.add('grid-cell--correct');
        });
    } else {
        cells[currentQuiz.gridPosition - 1].classList.add('grid-cell--correct');
    }

    stopHintTimer();
    stopSoundTimer();

    setTimeout(() => {
        if (gridOverlay) {
            gridOverlay.style.display = 'none';
        }
        if (phaseCallback) {
            phaseCallback('quiz');
        }
        Timer.start(120);
    }, 3000);
}
