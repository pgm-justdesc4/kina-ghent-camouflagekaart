import * as Globals from './globalVariables.js';

// Will be set by main.js to avoid circular dependency
let endGameCallback = null;

export function setEndGameCallback(callback) {
    endGameCallback = callback;
}

export function reset() {
    const inactivityTimer = Globals.get('inactivityTimer');
    clearTimeout(inactivityTimer);

    const currentPhase = Globals.get('currentPhase');
    if (currentPhase === 'main-menu') {
        return;
    }

    const INACTIVITY_TIMEOUT = Globals.get('INACTIVITY_TIMEOUT');
    const newTimer = setTimeout(() => {
        console.log('Inactivity timeout - returning to main menu');
        if (endGameCallback) {
            endGameCallback('main-menu', false);
        }
    }, INACTIVITY_TIMEOUT);

    Globals.set('inactivityTimer', newTimer);
}

export function clear() {
    const inactivityTimer = Globals.get('inactivityTimer');
    clearTimeout(inactivityTimer);
    Globals.set('inactivityTimer', null);
}
