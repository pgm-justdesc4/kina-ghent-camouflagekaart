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
    """Find the ATMEL Arduino port (Sound Button)"""
    import subprocess
    ports = sorted(glob.glob('/dev/ttyUSB*') + glob.glob('/dev/ttyACM*'))
    print(f"Available ports: {ports}")
    
    # Look for ATMEL device (Sound Button Arduino)
    for port in ports:
        try:
            result = subprocess.run(['udevadm', 'info', '-q', 'property', '-n', port], 
                                  capture_output=True, text=True, timeout=2)
            if 'ID_VENDOR=ATMEL' in result.stdout or 'ID_VENDOR=Atmel' in result.stdout:
                print(f"Sound Button Arduino (ATMEL) found on: {port}")
                return port
        except Exception as e:
            print(f"Error checking {port}: {e}")
    
    print("No ATMEL Arduino found for Sound Button!")
    return None


class ArduinoController:
    def __init__(self, port: str = None, baudrate: int = 115200):
        self.port = port or _find_arduino_port()
        self.baudrate = baudrate
        self.serial = None
        self._is_playing = False 
        self._button_callback: Callable[[], None] | None = None
        self._button2_callback: Callable[[], None] | None = None
        self._button3_callback: Callable[[], None] | None = None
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
                    elif line == "BUTTON3_PRESSED" and self._button3_callback:
                        self._button3_callback()
            except Exception as e:
                print(f"Serial read error: {e}")
                time.sleep(0.1)
    
    def start_playing(self):
        """Sound started - track state only"""
        self._is_playing = True
    
    def stop_playing(self):
        """Sound stopped - track state only"""
        self._is_playing = False
    
    def hint_led_on(self):
        """Turn hint LED (LED2) ON"""
        if self.serial:
            try:
                self.serial.write(b"LED2_ON\n")
            except Exception as e:
                print(f"Failed to send LED2_ON: {e}")
    
    def hint_led_off(self):
        """Turn hint LED (LED2) OFF"""
        if self.serial:
            try:
                self.serial.write(b"LED2_OFF\n")
            except Exception as e:
                print(f"Failed to send LED2_OFF: {e}")
    
    def hint_led_blink(self):
        """Blink hint LED (LED2)"""
        if self.serial:
            try:
                self.serial.write(b"LED2_BLINK\n")
            except Exception as e:
                print(f"Failed to send LED2_BLINK: {e}")
    
    def sound_led_on(self):
        """Turn sound LED (LED1) ON"""
        if self.serial:
            try:
                self.serial.write(b"LED1_ON\n")
            except Exception as e:
                print(f"Failed to send LED1_ON: {e}")
    
    def sound_led_off(self):
        """Turn sound LED (LED1) OFF"""
        if self.serial:
            try:
                self.serial.write(b"LED1_OFF\n")
            except Exception as e:
                print(f"Failed to send LED1_OFF: {e}")
    
    def sound_led_blink(self):
        """Blink sound LED (LED1)"""
        if self.serial:
            try:
                self.serial.write(b"LED1_BLINK\n")
            except Exception as e:
                print(f"Failed to send LED1_BLINK: {e}")
    
    def select_led_on(self):
        """Turn select LED (LED3) ON"""
        if self.serial:
            try:
                self.serial.write(b"LED3_ON\n")
            except Exception as e:
                print(f"Failed to send LED3_ON: {e}")
    
    def select_led_off(self):
        """Turn select LED (LED3) OFF"""
        if self.serial:
            try:
                self.serial.write(b"LED3_OFF\n")
            except Exception as e:
                print(f"Failed to send LED3_OFF: {e}")
    
    def select_led_blink(self):
        """Blink select LED (LED3)"""
        if self.serial:
            try:
                self.serial.write(b"LED3_BLINK\n")
            except Exception as e:
                print(f"Failed to send LED3_BLINK: {e}")

    def set_ledstrip_color(self, color_value: str):
        """Set LED strip color - can be hue value (0-255) or 'SET_WHITE'"""
        if self.serial:
            try:
                if color_value == "SET_WHITE":
                    self.serial.write(b"SET_WHITE\n")
                    print(f"LED strip set to white")
                else:
                    # Send hue value
                    cmd = f"SET_HUE {color_value}\n"
                    self.serial.write(cmd.encode())
                    print(f"LED strip set to hue: {color_value}")
            except Exception as e:
                print(f"Failed to set LED strip color: {e}")

    def turn_off_ledstrip(self):
        """Turn off LED strips"""
        if self.serial:
            try:
                self.serial.write(b"LEDSTRIP_OFF\n")
                print(f"LED strip turned off")
            except Exception as e:
                print(f"Failed to turn off LED strip: {e}")

    @property
    def is_playing(self) -> bool:
        return self._is_playing    
    
    def set_button_callback(self, callback: Callable[[], None]):
        """Set callback function for button press events"""
        self._button_callback = callback
    
    def set_button2_callback(self, callback: Callable[[], None]):
        """Set callback function for button 2 (hint button) press events"""
        self._button2_callback = callback
    
    def set_button3_callback(self, callback: Callable[[], None]):
        """Set callback function for button 3 (select button) press events"""
        self._button3_callback = callback
    
    def close(self):
        """Clean up serial connection"""
        self._running = False
        if self.serial:
            self.serial.close()


_arduino = None
_button_callback: Callable[[], None] | None = None
_button2_callback: Callable[[], None] | None = None
_button3_callback: Callable[[], None] | None = None


def initialize_hardware() -> None:
    global _arduino
    if _arduino is None:
        _arduino = ArduinoController()
        if _button_callback:
            _arduino.set_button_callback(_button_callback)
        if _button2_callback:
            _arduino.set_button2_callback(_button2_callback)
        if _button3_callback:
            _arduino.set_button3_callback(_button3_callback)


def start_playing() -> None:
    """Start sound playback - no LED control"""
    if _arduino:
        _arduino._is_playing = True


def stop_playing() -> None:
    """Stop sound playback - no LED control"""
    if _arduino:
        _arduino._is_playing = False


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


def set_button3_callback(callback: Callable[[], None]) -> None:
    global _button3_callback
    _button3_callback = callback
    if _arduino:
        _arduino.set_button3_callback(callback)


def hint_led_on() -> None:
    """Turn hint LED ON"""
    if _arduino:
        _arduino.hint_led_on()


def hint_led_off() -> None:
    """Turn hint LED OFF"""
    if _arduino:
        _arduino.hint_led_off()


def hint_led_blink() -> None:
    """Blink hint LED"""
    if _arduino:
        _arduino.hint_led_blink()


def sound_led_on() -> None:
    """Turn sound LED ON"""
    if _arduino:
        _arduino.sound_led_on()


def sound_led_off() -> None:
    """Turn sound LED OFF"""
    if _arduino:
        _arduino.sound_led_off()


def sound_led_blink() -> None:
    """Blink sound LED"""
    if _arduino:
        _arduino.sound_led_blink()


def select_led_on() -> None:
    """Turn select LED ON"""
    if _arduino:
        _arduino.select_led_on()


def select_led_off() -> None:
    """Turn select LED OFF"""
    if _arduino:
        _arduino.select_led_off()


def select_led_blink() -> None:
    """Blink select LED"""
    if _arduino:
        _arduino.select_led_blink()


def set_ledstrip_color(color_value: str) -> None:
    """Set LED strip color - can be hue value (0-255) or 'SET_WHITE'"""
    if _arduino:
        _arduino.set_ledstrip_color(color_value)


def turn_off_ledstrip() -> None:
    """Turn off LED strips"""
    if _arduino:
        _arduino.turn_off_ledstrip()