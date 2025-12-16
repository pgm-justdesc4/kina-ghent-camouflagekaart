(function () {
    let isActive = false;

    function initialize(onContinentSelected) {
        document.addEventListener("keydown", (event) => {
            handleContinentKeys(event, onContinentSelected);
        });
    }

    function activate() {
        isActive = true;
    }

    function deactivate() {
        isActive = false;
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
