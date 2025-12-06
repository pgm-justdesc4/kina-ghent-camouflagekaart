(function () {

    // WebSocket for arduino button events
    const socket = io({
        reconnection: true,
        reconnectionDelay: 500,
        reconnectionAttempts: 5
    });

    socket.on('connect', () => {
        console.log('WebSocket connected');
    });

    socket.on('disconnect', () => {
        console.log('WebSocket disconnected');
    });

    socket.on('button_pressed', (data) => {
        if (window.SoundButton) {
            window.SoundButton.handleButtonPress(data);
        }
    });

    socket.on('hint-button_pressed', (data) => {
        if (window.HintButton) {
            window.HintButton.handleButtonPress(data);
        }
    });

    socket.on('select-button_pressed', (data) => {
        console.log('Select button pressed via websocket:', data);

        // Route to Game handler
        if (window.Game) {
            window.Game.handleSelectButton(data);
        } else {
            console.log('Game object not found!');
        }
    });

    // Export socket for other scripts to use
    window.AppSocket = socket;
})();
