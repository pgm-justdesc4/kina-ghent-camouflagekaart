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

        let continentKey = null;

        switch (event.code) {
            case "Space":
                continentKey = "afrika";
                break;
            case "ArrowUp":
                // TODO: Other continents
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
