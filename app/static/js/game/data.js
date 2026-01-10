import * as Globals from './globalVariables.js';

export async function load() {
    try {
        const response = await fetch('/static/data/data.json');
        const Data = await response.json();
        Globals.set('Data', Data);
        console.log('Game data loaded:', Data);
    } catch (error) {
        console.error('Error loading game data:', error);
    }
}

export function allQuizzesPlayed(continentKey) {
    const Data = Globals.get('Data');
    const playedQuizIds = Globals.get('playedQuizIds');

    if (!Data || !Data.continents[continentKey]) {
        return false;
    }
    const quizzes = Data.continents[continentKey].quizzes;
    return playedQuizIds.length >= quizzes.length;
}

export function getRandomQuiz(continentKey) {
    const Data = Globals.get('Data');
    let playedQuizIds = Globals.get('playedQuizIds');

    if (!Data || !Data.continents[continentKey]) {
        console.error('Game data not loaded or continent not found');
        return null;
    }

    const quizzes = Data.continents[continentKey].quizzes;
    if (quizzes.length === 0) {
        console.error('No quizzes available for continent:', continentKey);
        return null;
    }

    if (quizzes.length === 1) {
        return quizzes[0];
    }

    let availableQuizzes = quizzes.filter(q => !playedQuizIds.includes(q.id));

    if (availableQuizzes.length === 0) {
        console.log('All quizzes played, resetting for new round');
        playedQuizIds = [];
        Globals.set('playedQuizIds', playedQuizIds);
        availableQuizzes = quizzes;
    }

    const selectedQuiz = availableQuizzes[Math.floor(Math.random() * availableQuizzes.length)];
    playedQuizIds.push(selectedQuiz.id);
    Globals.set('playedQuizIds', playedQuizIds);
    console.log('Selected quiz:', selectedQuiz.id, 'Played so far:', playedQuizIds);
    return selectedQuiz;
}

export function generateQuizChoices(correctQuiz, continentKey) {
    if (!correctQuiz.choices || correctQuiz.choices.length < 3) {
        console.error('Quiz does not have valid choices defined');
        return null;
    }

    return correctQuiz.choices
        .slice()
        .sort(() => Math.random() - 0.5);
}
