from flask import Blueprint, render_template, jsonify, current_app, session, redirect, url_for
from app.services.arduinoButtons import play_with_duration, stop_playing, playing_state, set_button_callback, set_button2_callback, set_button3_callback, initialize_hardware, hint_led_on, hint_led_off, hint_led_blink, select_led_on, select_led_off, select_led_blink
from app.services.makeyButtons import start_game, stop_game, game_state, initialize_makey
from app import socketio
import wave
import time
import json
import random

AUDIO_FILE = 'animal-sound.wav'

bp = Blueprint('main', __name__)

# Load game data
def load_game_data():
    data_path = current_app.root_path + '/static/data/data.json'
    with open(data_path, 'r') as f:
        return json.load(f)

def get_random_quiz(continent_key):
    game_data = load_game_data()
    if continent_key not in game_data['continents']:
        return None
    quizzes = game_data['continents'][continent_key]['quizzes']
    return random.choice(quizzes) if quizzes else None

def generate_quiz_choices(correct_quiz, continent_key):
    game_data = load_game_data()
    all_quizzes = game_data['continents'][continent_key]['quizzes']
    
    if len(all_quizzes) < 3:
        return None
    
    # Get 2 wrong answers
    wrong_choices = [q for q in all_quizzes if q['id'] != correct_quiz['id']]
    wrong_choices = random.sample(wrong_choices, 2)
    
    # Combine with correct answer and shuffle
    choices = wrong_choices + [correct_quiz]
    random.shuffle(choices)
    
    return choices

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
    """Single page application - all game screens in one HTML"""
    return render_template('index.html', audio_file=AUDIO_FILE)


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


@bp.post('/hint/led/on')
def hint_led_on_route():
    hint_led_on()
    return jsonify(state='on')


@bp.post('/hint/led/off')
def hint_led_off_route():
    hint_led_off()
    return jsonify(state='off')


@bp.post('/hint/led/blink')
def hint_led_blink_route():
    hint_led_blink()
    return jsonify(state='blink')


@bp.post('/sound/led/on')
def sound_led_on_route():
    from app.services.arduinoButtons import sound_led_on
    sound_led_on()
    return jsonify(state='on')


@bp.post('/sound/led/off')
def sound_led_off_route():
    from app.services.arduinoButtons import sound_led_off
    sound_led_off()
    return jsonify(state='off')


@bp.post('/sound/led/blink')
def sound_led_blink_route():
    from app.services.arduinoButtons import sound_led_blink
    sound_led_blink()
    return jsonify(state='blink')


@bp.post('/select/led/on')
def select_led_on_route():
    select_led_on()
    return jsonify(state='on')


@bp.post('/select/led/off')
def select_led_off_route():
    select_led_off()
    return jsonify(state='off')


@bp.post('/select/led/blink')
def select_led_blink_route():
    select_led_blink()
    return jsonify(state='blink')


@bp.post('/ledstrip/color')
def ledstrip_color():
    """Set LED strip color based on hue value or white"""
    from flask import request
    data = request.get_json()
    color_value = data.get('color')
    
    from app.services.arduinoButtons import set_ledstrip_color
    set_ledstrip_color(color_value)
    return jsonify(state='color_set', color=color_value)


@bp.post('/ledstrip/off')
def ledstrip_off():
    """Turn off LED strips"""
    from app.services.arduinoButtons import turn_off_ledstrip
    turn_off_ledstrip()
    return jsonify(state='off')