(function () {
    let keysPressed = {};

    function moveSelection(direction, currentPhase, selectedMainMenuIndex, selectedChoiceIndex, selectedMenuIndex) {
        switch (currentPhase) {
            case 'main-menu': {
                const menuOptions = document.querySelectorAll('.main-menu__option');
                const length = menuOptions.length || 2;

                menuOptions[selectedMainMenuIndex].classList.remove('main-menu__option--selected');

                switch (direction) {
                    case 'up':
                        selectedMainMenuIndex = (selectedMainMenuIndex - 1 + length) % length;
                        break;
                    case 'down':
                        selectedMainMenuIndex = (selectedMainMenuIndex + 1) % length;
                        break;
                    default:
                        break;
                }

                menuOptions[selectedMainMenuIndex].classList.add('main-menu__option--selected');

                return { selectedMainMenuIndex, selectedChoiceIndex, selectedMenuIndex };
            }

            case 'answer': {
                const choicesContainer = document.getElementById('quiz-choices');
                const choiceElements = choicesContainer.querySelectorAll('.quiz__choice');
                const length = choiceElements.length || 3;

                choiceElements[selectedChoiceIndex].classList.remove('quiz__choice--selected');

                switch (direction) {
                    case 'left':
                        selectedChoiceIndex = (selectedChoiceIndex - 1 + length) % length;
                        break;
                    case 'right':
                        selectedChoiceIndex = (selectedChoiceIndex + 1) % length;
                        break;
                    default:
                        break;
                }

                choiceElements[selectedChoiceIndex].classList.add('quiz__choice--selected');

                return { selectedMainMenuIndex, selectedChoiceIndex, selectedMenuIndex };
            }

            case 'menu': {
                const menuOptions = document.querySelectorAll('.menu__option');
                const length = menuOptions.length || 3;

                menuOptions[selectedMenuIndex].classList.remove('menu__option--selected');

                let newIndex = selectedMenuIndex;
                switch (direction) {
                    case 'left':
                        newIndex = (selectedMenuIndex - 1 + length) % length;
                        break;
                    case 'right':
                        newIndex = (selectedMenuIndex + 1) % length;
                        break;
                    default:
                        break;
                }

                // Skip disabled options
                let attempts = 0;
                while (menuOptions[newIndex].disabled && attempts < length) {
                    if (direction === 'left') {
                        newIndex = (newIndex - 1 + length) % length;
                    } else if (direction === 'right') {
                        newIndex = (newIndex + 1) % length;
                    }
                    attempts++;
                }

                selectedMenuIndex = newIndex;
                menuOptions[selectedMenuIndex].classList.add('menu__option--selected');

                return { selectedMainMenuIndex, selectedChoiceIndex, selectedMenuIndex };
            }

            case 'selected-continent': {
                if (window.Game && window.Game.handleSelectedContinentJoystick) {
                    window.Game.handleSelectedContinentJoystick(direction);
                }
                return { selectedMainMenuIndex, selectedChoiceIndex, selectedMenuIndex };
            }

            default:
                return { selectedMainMenuIndex, selectedChoiceIndex, selectedMenuIndex };
        }
    }

    function handleKeyDown(event, callback) {
        let direction = null;
        switch (event.code) {
            case 'KeyW':
                if (keysPressed[event.code]) return;
                keysPressed[event.code] = true;
                direction = 'up';
                break;
            case 'KeyS':
                if (keysPressed[event.code]) return;
                keysPressed[event.code] = true;
                direction = 'down';
                break;
            case 'KeyA':
                if (keysPressed[event.code]) return;
                keysPressed[event.code] = true;
                direction = 'left';
                break;
            case 'KeyD':
                if (keysPressed[event.code]) return;
                keysPressed[event.code] = true;
                direction = 'right';
                break;
            default:
                break;
        }

        if (direction && callback) {
            callback(direction);
            event.preventDefault();
        }
    }

    function handleKeyUp(event) {
        if (event.code === 'KeyW' || event.code === 'KeyA' ||
            event.code === 'KeyS' || event.code === 'KeyD') {
            keysPressed[event.code] = false;
        }
    }

    function initialize(onKeyPress) {
        document.addEventListener("keydown", (event) => handleKeyDown(event, onKeyPress));
        document.addEventListener("keyup", handleKeyUp);
    }

    window.Joystick = {
        initialize,
        moveSelection,
        isKeyPressed: (code) => keysPressed[code]
    };
})();
