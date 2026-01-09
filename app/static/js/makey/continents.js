(function () {
    let isActive = false;

    function initializeGuidePopup() {
        const popup = document.getElementById('guide-popup');
        const closeButton = popup?.querySelector('.popup-close-button');

        if (!popup) return;

        const closePopup = () => {
            popup.classList.remove('guide-popup--active');

            if (isActive && window.Game && window.Game.getCurrentPhase() === 'continents') {
                setTimeout(() => {
                    fetch('/ledstrip/blink', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({})
                    })
                        .then(r => r.json())
                        .then(data => console.log('LED strip blinking white after guide close:', data))
                        .catch(err => console.error('Failed to blink LED strip:', err));
                }, 300);
            }
        };

        closeButton?.addEventListener('click', closePopup);

        window._closeGuidePopup = closePopup;
    }

    function activate() {
        isActive = true;
        const popup = document.getElementById('guide-popup');
        if (popup) {
            if (isActive) {
                popup.classList.add('guide-popup--active');
            }
        }
    }

    function deactivate() {
        isActive = false;
        const popup = document.getElementById('guide-popup');
        if (popup) {
            popup.classList.remove('guide-popup--active');
        }
    }

    function handleContinentKeys(event, onContinentSelected) {
        if (!isActive || !onContinentSelected) {
            return;
        }

        console.log('Continent key pressed:', event.code);

        let continentKey = null;

        switch (event.code) {
            case "Space":
                continentKey = "afrika";
                break;
            case "ArrowUp":
                continentKey = "azie";
                break;
            case "ArrowLeft":
                continentKey = "europa";
                break;
            case "ArrowRight":
                continentKey = "noord-amerika";
                break;
            case "ArrowDown":
                continentKey = "zuid-amerika";
                break;
            case "KeyF":
                continentKey = "oceanie";
                break;
            case "KeyG":
                continentKey = "antarctica";
                break;
            default:
                return;
        }

        if (continentKey) {
            onContinentSelected(continentKey);
        }
    }

    function initialize(onContinentSelected) {
        document.addEventListener("keydown", (event) => {
            handleContinentKeys(event, onContinentSelected);
        });

        initializeGuidePopup();
    }

    window.Continents = {
        initialize,
        activate,
        deactivate,
        isActive: () => isActive
    };
})();
