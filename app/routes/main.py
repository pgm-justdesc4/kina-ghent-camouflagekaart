from flask import Blueprint, render_template, jsonify, current_app
from app.services.arduinoButtons import play_with_duration, stop_playing, playing_state, set_button_callback, set_button2_callback, set_button3_callback, initialize_hardware
from app.services.makeyButtons import start_game, stop_game, game_state, initialize_makey
from app import socketio
import wave
import time

AUDIO_FILE = 'animal-sound.wav'

bp = Blueprint('main', __name__)

_app = None
_last_button_press = 0
_last_hint_press = 0
_last_select_press = 0 


def get_audio_duration() -> float:
    try:
        audio_path = current_app.root_path + f'/static/audio/{AUDIO_FILE}'
        with wave.open(audio_path, 'rb') as wav:
            frames = wav.getnframes()
            rate = wav.getframerate()
            duration = frames / float(rate)
            return duration
    except Exception:
        return 3.0


def _on_button_press():
    global _last_button_press
    _last_button_press = time.time()
    
    # Emit WebSocket event to all connected clients
    socketio.emit('button_pressed', {'pressed': True, 'timestamp': _last_button_press})
    
    if _app:
        with _app.app_context():
            duration = get_audio_duration()
            play_with_duration(duration)
    else:
        play_with_duration(3.0)


def _on_hint_button_press():
    global _last_hint_press
    _last_hint_press = time.time()
    
    # Emit WebSocket event to all connected clients
    socketio.emit('hint-button_pressed', {'pressed': True, 'timestamp': _last_hint_press})
    print(f"Hint button pressed at {_last_hint_press}")


def _on_select_button_press():
    global _last_select_press
    _last_select_press = time.time()
    
    # Emit WebSocket event to all connected clients
    socketio.emit('select-button_pressed', {'pressed': True, 'timestamp': _last_select_press})
    print(f"Select button pressed at {_last_select_press}")


def initialize_gpio():
    global _app
    _app = current_app._get_current_object()
    initialize_hardware()
    initialize_makey()
    set_button_callback(_on_button_press)
    set_button2_callback(_on_hint_button_press)
    set_button3_callback(_on_select_button_press)


@bp.get('/')
def index():
    return render_template('index.html', state=playing_state(), audio_file=AUDIO_FILE)


@bp.get('/button_status')
def button_status():
    global _last_button_press
    current_time = time.time()

    # button pressed in last 0.5 seconds, notify browser
    if current_time - _last_button_press < 0.5:
        return jsonify(pressed=True, timestamp=_last_button_press)
    return jsonify(pressed=False)


@bp.post('/play')
def play_sound():
    duration = get_audio_duration()
    play_with_duration(duration)
    return jsonify(state='playing', duration=duration)


@bp.post('/stop')
def stop_sound():
    stop_playing()
    return jsonify(state='stopped')


@bp.post('/makey/start')
def makey_start():
    start_game()
    return jsonify(state='active', game_state=game_state())


@bp.post('/makey/stop')
def makey_stop():
    stop_game()
    return jsonify(state='idle', game_state=game_state())