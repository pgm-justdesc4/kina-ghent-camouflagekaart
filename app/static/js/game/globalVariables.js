const state = {
    gameActive: false,
    currentPhase: 'main-menu',
    currentQuiz: null,
    quizChoices: [],
    currentContinentKey: null,
    timerInterval: null,
    selectedChoiceIndex: 0,
    selectedMenuIndex: 0,
    selectedMainMenuIndex: 0,
    selectedContinentOptionIndex: 1,
    Data: null,
    playedQuizIds: [],
    answerCooldown: false,
    inactivityTimer: null,
    selectedGridPosition: 1,
    gridAnswerCooldown: false,
    currentTimeLeft: 0,
    INACTIVITY_TIMEOUT: 120000
};

export function get(key) {
    return state[key];
}

export function set(key, value) {
    state[key] = value;
}

export function getAll() {
    return { ...state };
}

export function reset() {
    state.gameActive = false;
    state.currentQuiz = null;
    state.quizChoices = [];
    state.selectedGridPosition = 1;
    state.gridAnswerCooldown = false;
    state.answerCooldown = false;
}
