"""
Arduino Serial Communication
Button and LED are now controlled via Arduino connected to Raspberry Pi serial port
"""

from typing import Callable
import threading
import time
import serial
import glob

SERIAL_AVAILABLE = True
try:
    import serial
except ImportError:
    SERIAL_AVAILABLE = False


def _find_arduino_port():
    """Find the Arduino serial port automatically"""
    ports = sorted(glob.glob('/dev/ttyUSB*') + glob.glob('/dev/ttyACM*'))
    print(f"Available ports: {ports}")
    if ports:
        print(f"Sound Button Arduino using: {ports[0]}")
        return ports[0]
    print("No ports found for Sound Button Arduino!")
    return None


class ArduinoController:
    def __init__(self, port: str = None, baudrate: int = 9600):
        self.port = port or _find_arduino_port()
        self.baudrate = baudrate
        self.serial = None
        self._is_playing = False 
        self._button_callback: Callable[[], None] | None = None
        self._button2_callback: Callable[[], None] | None = None
        self._reader_thread = None
        self._running = False
        
        if self.port and SERIAL_AVAILABLE:
            try:
                self.serial = serial.Serial(self.port, self.baudrate, timeout=1)
                time.sleep(2)
                print(f"Sound Button Arduino connected on {self.port}")
                self._start_reader()
            except Exception as e:
                print(f"Failed to connect to Sound Button Arduino on {self.port}: {e}")
                self.serial = None
        else:
            print(f"Sound Button Arduino: No port or serial not available")
    
    def _start_reader(self):
        """Start background thread to read button presses from Arduino"""
        self._running = True
        self._reader_thread = threading.Thread(target=self._read_serial, daemon=True)
        self._reader_thread.start()
    
    def _read_serial(self):
        """Background thread that reads serial messages from Arduino"""
        while self._running and self.serial:
            try:
                if self.serial.in_waiting > 0:
                    line = self.serial.readline().decode('utf-8').strip()
                    if line == "BUTTON1_PRESSED" and self._button_callback:
                        self._button_callback()
                    elif line == "BUTTON2_PRESSED" and self._button2_callback:
                        self._button2_callback()
            except Exception as e:
                print(f"Serial read error: {e}")
                time.sleep(0.1)
    
    def start_playing(self):
        """Sound started - turn LED ON"""
        self._is_playing = True
        if self.serial:
            try:
                self.serial.write(b"LED_ON\n")
            except Exception as e:
                print(f"Failed to send LED_ON: {e}")
    
    def stop_playing(self):
        """Sound stopped - turn LED OFF"""
        self._is_playing = False
        if self.serial:
            try:
                self.serial.write(b"LED_OFF\n")
            except Exception as e:
                print(f"Failed to send LED_OFF: {e}")
    
    @property
    def is_playing(self) -> bool:
        return self._is_playing
    
    def set_button_callback(self, callback: Callable[[], None]):
        """Set callback function for button press events"""
        self._button_callback = callback
    
    def set_button2_callback(self, callback: Callable[[], None]):
        """Set callback function for button 2 (hint button) press events"""
        self._button2_callback = callback
    
    def close(self):
        """Clean up serial connection"""
        self._running = False
        if self.serial:
            self.serial.close()


_arduino = None
_button_callback: Callable[[], None] | None = None
_button2_callback: Callable[[], None] | None = None


def initialize_hardware() -> None:
    global _arduino
    if _arduino is None:
        _arduino = ArduinoController()
        if _button_callback:
            _arduino.set_button_callback(_button_callback)
        if _button2_callback:
            _arduino.set_button2_callback(_button2_callback)


def start_playing() -> None:
    """Start sound playback - LED turns OFF"""
    if _arduino:
        _arduino.start_playing()


def stop_playing() -> None:
    """Stop sound playback - LED turns ON"""
    if _arduino:
        _arduino.stop_playing()


def play_with_duration(duration: float) -> None:
    """Play sound for a duration, then stop"""
    if _arduino:
        _arduino.start_playing()
        
        def _stop_after_duration():
            time.sleep(duration)
            _arduino.stop_playing()
        
        threading.Thread(target=_stop_after_duration, daemon=True).start()


def playing_state() -> str:
    """Get current playing state"""
    if _arduino:
        return 'playing' if _arduino.is_playing else 'idle'
    return 'idle'


def set_button_callback(callback: Callable[[], None]) -> None:
    global _button_callback
    _button_callback = callback
    if _arduino:
        _arduino.set_button_callback(callback)


def set_button2_callback(callback: Callable[[], None]) -> None:
    global _button2_callback
    _button2_callback = callback
    if _arduino:
        _arduino.set_button2_callback(callback)