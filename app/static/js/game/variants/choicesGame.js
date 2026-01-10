import * as Globals from '../globalVariables.js';
import * as Screens from '../screens.js';
import * as Inactivity from '../inactivity.js';
import * as Timer from '../timer.js'; import { stopHintTimer } from '../../buttons/hintButton.js';
// Callback will be set by phases module
let phaseCallback = null;

export function setPhaseCallback(callback) {
    phaseCallback = callback;
}

export function initPhase() {
    Screens.show('screen-quiz');

    const gridSection = document.getElementById('grid-game-section');
    const choiceSection = document.getElementById('choice-game-section');
    if (gridSection) gridSection.style.display = 'none';
    if (choiceSection) choiceSection.style.display = 'flex';

    const currentQuiz = Globals.get('currentQuiz');
    const animalImg = document.getElementById("photoCamouflageChoice");
    const highlightImg = document.getElementById("highlight-image");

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
    if (timer) timer.style.display = 'inline-block';

    const hintCounter = document.getElementById('hint-counter');
    if (hintCounter) hintCounter.style.display = 'none';

    const soundCounter = document.getElementById('sound-counter');
    if (soundCounter) soundCounter.style.display = 'none';

    displayChoices();

    fetch('/select/led/on', { method: 'POST' })
        .then(r => r.json())
        .then(data => console.log('Select LED on:', data));
}

export function displayChoices() {
    const quizChoices = Globals.get('quizChoices');
    const choicesContainer = document.getElementById('quiz-choices');
    const choiceElements = choicesContainer.querySelectorAll('.quiz__choice');

    quizChoices.forEach((choiceName, index) => {
        const choiceEl = choiceElements[index];
        const textEl = choiceEl.querySelector('.quiz__choice-text');
        textEl.textContent = choiceName;
        choiceEl.classList.remove('quiz__choice--selected', 'quiz__choice--correct', 'quiz__choice--incorrect');
    });

    Globals.set('selectedChoiceIndex', 0);
    choiceElements[0].classList.add('quiz__choice--selected');
    choicesContainer.style.display = 'flex';
}


export function submitAnswer() {
    const currentPhase = Globals.get('currentPhase');
    if (currentPhase !== 'answer') return;

    const answerCooldown = Globals.get('answerCooldown');
    if (answerCooldown) return;

    Inactivity.reset();
    Globals.set('answerCooldown', true);

    const timerInterval = Globals.get('timerInterval');
    clearInterval(timerInterval);

    const quizChoices = Globals.get('quizChoices');
    const selectedChoiceIndex = Globals.get('selectedChoiceIndex');
    const currentQuiz = Globals.get('currentQuiz');
    const selectedChoiceName = quizChoices[selectedChoiceIndex];
    const isCorrect = selectedChoiceName === currentQuiz.animalName;

    const choicesContainer = document.getElementById('quiz-choices');
    const choiceElements = choicesContainer.querySelectorAll('.quiz__choice');

    if (isCorrect) {
        if (phaseCallback) {
            phaseCallback('highlight-animal');
        }

        fetch('/ledstrip/color', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ color: 96 })
        }).then(r => r.json())
            .then(data => console.log('LED strip green:', data));

        stopHintTimer();

        choiceElements[selectedChoiceIndex].classList.add('quiz__choice--correct');

        setTimeout(() => {
            fetch('/ledstrip/off', { method: 'POST' })
                .then(r => r.json())
                .then(data => console.log('LED strip off:', data));

            showResult();
        }, 3000);
    } else {
        choiceElements[selectedChoiceIndex].classList.add('quiz__choice--incorrect');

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

            choiceElements.forEach(el => {
                el.classList.remove('quiz__choice--incorrect', 'quiz__choice--correct');
            });

            choiceElements[selectedChoiceIndex].classList.add('quiz__choice--selected');

            if (phaseCallback) {
                phaseCallback('answer');
            }
            Globals.set('answerCooldown', false);

            const currentTimeLeft = Globals.get('currentTimeLeft');
            Timer.start(currentTimeLeft);
        }, 1500);
    }
}

export function handleTimeout() {
    console.log('Quiz timeout - showing correct answer');

    const quizChoices = Globals.get('quizChoices');
    const currentQuiz = Globals.get('currentQuiz');
    const choicesContainer = document.getElementById('quiz-choices');
    const choiceElements = choicesContainer.querySelectorAll('.quiz__choice');

    quizChoices.forEach((choiceName, index) => {
        if (choiceName === currentQuiz.animalName) {
            choiceElements[index].classList.add('quiz__choice--correct');
        }
    });

    if (phaseCallback) {
        phaseCallback('highlight-animal');
    }

    setTimeout(() => {
        showResult();
    }, 3000);
}

export function showResult() {
    const currentQuiz = Globals.get('currentQuiz');
    const resultTitle = document.getElementById('result-title');
    const resultImage = document.getElementById('result-animal-image');
    const resultDescription = document.getElementById('result-description');

    resultTitle.textContent = currentQuiz.animalName;
    resultImage.src = currentQuiz.animalImage;
    resultDescription.innerHTML = currentQuiz.description;

    if (phaseCallback) {
        phaseCallback('result');
    }
}
