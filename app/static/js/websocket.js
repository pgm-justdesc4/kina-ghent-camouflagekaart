import { handleButtonPress as handleSoundButton } from './buttons/soundButton.js';
import { handleButtonPress as handleHintButton } from './buttons/hintButton.js';
import { handleButtonPress as handleSelectButton } from './buttons/selectButton.js';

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
    handleSoundButton(data);
});

socket.on('hint-button_pressed', (data) => {
    handleHintButton(data);
});

socket.on('select-button_pressed', (data) => {
    handleSelectButton(data);
});

export { socket };
