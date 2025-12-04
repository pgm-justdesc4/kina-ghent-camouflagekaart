(function () {

    // WebSocket for arduino button events
    const socket = io();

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
        if (window.Game) {
            window.Game.handleSelectButton(data);
        }
    });
})();