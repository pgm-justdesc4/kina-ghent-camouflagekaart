"""
GP2 = Button
GP17 = LED
"""

from typing import Callable
import threading
import time

try:
    from gpiozero import LED, Button
    GPIO_AVAILABLE = True
except Exception as e:
    GPIO_AVAILABLE = False
    LED = None
    Button = None


class _DummyLED:
    def __init__(self) -> None:
        self._is_lit = False

    def on(self) -> None:
        self._is_lit = True

    def off(self) -> None:
        self._is_lit = False

    def blink(self, on_time: float = 1, off_time: float = 1, n: int | None = None, background: bool = True) -> None:
        def _blink():
            count = 0
            while n is None or count < n:
                self._is_lit = True
                time.sleep(on_time)
                self._is_lit = False
                time.sleep(off_time)
                count += 1
        
        if background:
            threading.Thread(target=_blink, daemon=True).start()
        else:
            _blink()

    @property
    def is_lit(self) -> bool:
        return self._is_lit


class _DummyButton:
    def __init__(self) -> None:
        self._callback: Callable[[], None] | None = None
    
    @property
    def when_pressed(self):
        return self._callback
    
    @when_pressed.setter
    def when_pressed(self, callback: Callable[[], None]) -> None:
        self._callback = callback


_led = None
_button = None
_button_callback: Callable[[], None] | None = None


def initialize_hardware() -> None:
    _get_led()
    _get_button()


def _get_led():
    global _led
    if _led is not None:
        return _led

    if not GPIO_AVAILABLE:
        _led = _DummyLED()
        return _led
    
    try:
        _led = LED(17)
    except Exception as e:
        _led = _DummyLED()
    
    return _led


def _get_button():
    global _button
    if _button is not None:
        return _button

    if not GPIO_AVAILABLE:
        _button = _DummyButton()
        return _button
    
    try:
        _button = Button(2, pull_up=True)
        
        if _button_callback:
            _button.when_pressed = _button_callback
    except Exception as e:
        _button = _DummyButton()
    
    return _button


def led_on() -> None:
    _get_led().on()


def led_off() -> None:
    _get_led().off()


def led_blink(duration: float) -> None:
    led = _get_led()
    led.on()
    
    def _turn_off():
        time.sleep(duration)
        led.off()
    
    threading.Thread(target=_turn_off, daemon=True).start()


def led_state() -> str:
    return 'on' if _get_led().is_lit else 'off'


def set_button_callback(callback: Callable[[], None]) -> None:
    global _button_callback
    _button_callback = callback
    button = _get_button()
    button.when_pressed = callback