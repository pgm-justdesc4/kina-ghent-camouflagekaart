(function () {
    let isActive = false;
    let autoCloseTimer = null;

    function initialize(onContinentSelected) {
        document.addEventListener("keydown", (event) => {
            handleContinentKeys(event, onContinentSelected);
        });

        // Initialize guide popup
        initializeGuidePopup();
    }

    function initializeGuidePopup() {
        const popup = document.getElementById('guide-popup');
        const closeBtn = popup?.querySelector('.guide-popup__close');
        const overlay = popup?.querySelector('.guide-popup__overlay');
        const closeButton = popup?.querySelector('.popup-close-button');

        if (!popup) return;

        // Close popup function
        const closePopup = () => {
            popup.classList.remove('guide-popup--active');
            // Clear auto-close timer if popup is manually closed
            if (autoCloseTimer) {
                clearTimeout(autoCloseTimer);
                autoCloseTimer = null;
            }

            // Only start LED strip blinking if still on continents screen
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

        // Close on button click
        closeBtn?.addEventListener('click', closePopup);

        // Close on new close button click
        closeButton?.addEventListener('click', closePopup);

        // Close on overlay click
        overlay?.addEventListener('click', closePopup);

        // Close on Escape key
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && popup.classList.contains('guide-popup--active')) {
                closePopup();
            }
        });

        // Store closePopup function for use in other functions
        window._closeGuidePopup = closePopup;
    }

    function activate() {
        isActive = true;
        // Show guide popup immediately when screen becomes active
        const popup = document.getElementById('guide-popup');
        if (popup) {
            if (isActive) {
                popup.classList.add('guide-popup--active');
                // Geen auto-close timer meer
            }
        }
    }

    function deactivate() {
        isActive = false;
        // Hide guide popup when screen becomes inactive
        const popup = document.getElementById('guide-popup');
        if (popup) {
            popup.classList.remove('guide-popup--active');
        }
        // Clear auto-close timer
        if (autoCloseTimer) {
            clearTimeout(autoCloseTimer);
            autoCloseTimer = null;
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

    window.Continents = {
        initialize,
        activate,
        deactivate,
        isActive: () => isActive
    };
})();
