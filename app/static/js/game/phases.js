import * as Globals from './globalVariables.js';
import * as Screens from './screens.js';
import * as Inactivity from './inactivity.js';
import * as Data from './data.js';
import * as GameGrid from './variants/gridGame.js';
import * as GameChoices from './variants/choicesGame.js';
import * as Continents from '../makey/continents.js';
import { startMainMenuLED, stopMainMenuLED } from '../buttons/selectButton.js';
import { stopHintTimer } from '../buttons/hintButton.js';
import { stopSoundTimer } from '../buttons/soundButton.js';

export function setPhase(phase) {
    Globals.set('currentPhase', phase);
    console.log('Phase changed to:', phase);

    Inactivity.reset();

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
            GameGrid.initPhase();
            break;
        case 'quiz':
            GameChoices.initPhase();
            break;
        case 'answer':
            Screens.show('screen-quiz');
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
    Screens.show('screen-main-menu');
    Inactivity.clear();

    Continents.deactivate();

    const menuOptions = document.querySelectorAll('.main-menu__option');
    Globals.set('selectedMainMenuIndex', 0);

    menuOptions.forEach((option, index) => {
        option.classList.remove('main-menu__option--selected');
        if (index === 0) {
            option.classList.add('main-menu__option--selected');
        }
    });

    startMainMenuLED();
}

function infoPhase() {
    Screens.show('screen-info');

    fetch('/select/led/on', { method: 'POST' })
        .then(r => r.json())
        .then(data => console.log('Select LED on:', data));
}

function continentsPhase() {
    Screens.show('screen-continents');

    Continents.activate();
    stopMainMenuLED();

    fetch('/select/led/off', { method: 'POST' })
        .then(r => r.json())
        .then(data => console.log('Select LED off:', data));

    fetch('/ledstrip/off', { method: 'POST' })
        .then(r => r.json())
        .then(data => console.log('LED strip off:', data))
        .catch(err => console.error('Failed to turn off LED strip:', err));
}

function selectedContinentPhase() {
    Globals.set('selectedContinentOptionIndex', 1);
    Screens.show('screen-selected-continent');

    Continents.deactivate();

    const currentContinentKey = Globals.get('currentContinentKey');
    const Data = Globals.get('Data');

    const continentNameEl = document.getElementById('selected-continent-name');
    if (continentNameEl && currentContinentKey && Data.continents[currentContinentKey]) {
        continentNameEl.textContent = Data.continents[currentContinentKey].name;
    }

    const continentSvgEl = document.getElementById('selected-continent-svg');
    if (continentSvgEl && currentContinentKey) {
        const continentSvgMap = {
            'afrika': '/static/images/ui/Continents-AF.png',
            'azie': '/static/images/ui/Continents-AS.png',
            'europa': '/static/images/ui/Continents-EU.png',
            'noord-amerika': '/static/images/ui/Continents-NA.png',
            'zuid-amerika': '/static/images/ui/Continents-SA.png',
            'oceanie': '/static/images/ui/Continents-AU.png',
            'antarctica': '/static/images/ui/Antartica.svg'
        };
        continentSvgEl.src = continentSvgMap[currentContinentKey] || '';
    }

    const options = document.querySelectorAll('.selected-continent__option');
    const selectedContinentOptionIndex = Globals.get('selectedContinentOptionIndex');

    options.forEach((option, index) => {
        option.classList.remove('selected-continent__option--selected');
        if (index === selectedContinentOptionIndex) {
            option.classList.add('selected-continent__option--selected');
        }
    });

    if (currentContinentKey && Data.continents[currentContinentKey]) {
        const color = Data.continents[currentContinentKey].color;
        fetch('/ledstrip/color', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ color: color })
        })
            .then(r => r.json())
            .then(data => console.log('LED strip color set:', data));
    }

    fetch('/select/led/on', { method: 'POST' })
        .then(r => r.json())
        .then(data => console.log('Select LED on (selected continent):', data));
}

function resultPhase() {
    Screens.show('screen-result');

    stopHintTimer();
    stopSoundTimer();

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
    Screens.show('screen-menu');

    const menuOptions = document.querySelectorAll('.menu__option');
    const continueButton = document.querySelector('.menu__option[data-action="continue"]');
    const currentContinentKey = Globals.get('currentContinentKey');

    if (continueButton && currentContinentKey && Data.allQuizzesPlayed(currentContinentKey)) {
        continueButton.disabled = true;
        continueButton.classList.add('menu__option--disabled');
        continueButton.innerHTML = `
            <img src="/static/images/ui/continentpin.png" alt="Continent" class="continent-icon-endpage" />
            Werelddeel voltooid!
        `;
        Globals.set('selectedMenuIndex', 1);
    } else {
        if (continueButton) {
            continueButton.disabled = false;
            continueButton.classList.remove('menu__option--disabled');
            continueButton.innerHTML = `
                <img src="/static/images/ui/continentpin.png" alt="Continent" class="continent-icon-endpage" />
                <span style="font-size: 1.4rem; margin-top: 0.5rem;">Verder spelen in hetzelfde werelddeel?</span>
            `;
        }
        Globals.set('selectedMenuIndex', 0);
    }

    const selectedMenuIndex = Globals.get('selectedMenuIndex');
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
