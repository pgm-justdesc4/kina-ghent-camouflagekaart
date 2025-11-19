(function () {

    // WebSocket for arduino button events
    const socket = io();

    socket.on('connect', () => {
        console.log('WebSocket connected');
    });

    socket.on('disconnect', () => {
        console.log('WebSocket disconnected');
    });

    socket.on('sound-button_pressed', (data) => {
        if (window.SoundButton) {
            window.SoundButton.handleButtonPress(data);
        }
    });
})();