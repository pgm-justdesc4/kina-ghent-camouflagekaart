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
    import subprocess
    ports = sorted(glob.glob('/dev/ttyUSB*') + glob.glob('/dev/ttyACM*'))
    print(f"Available ports: {ports}")
    
    # Look for ATMEL device (arduino)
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
        self._button_callback: Callable[[], None] | None = None
        self._button2_callback: Callable[[], None] | None = None
        self._button3_callback: Callable[[], None] | None = None
        self._reader_thread = None
        self._running = False
        
        if self.port and SERIAL_AVAILABLE:
            try:
                self.serial = serial.Serial(self.port, self.baudrate, timeout=1)
                time.sleep(2)
                print(f"Arduino connected on {self.port}")
                self._start_reader()
            except Exception as e:
                print(f"Failed to connect to Arduino on {self.port}: {e}")
                self.serial = None
        else:
            print(f"Arduino: No port or serial not available")
    
    def _start_reader(self):
        """read button presses from Arduino"""
        self._running = True
        self._reader_thread = threading.Thread(target=self._read_serial, daemon=True)
        self._reader_thread.start()
    
    def _read_serial(self):
        """reads serial messages from Arduino"""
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
    
# Hint button LED
    def hint_led_on(self):
        if self.serial:
            try:
                self.serial.write(b"LED2_ON\n")
            except Exception as e:
                print(f"Failed to send LED2_ON: {e}")
    
    def hint_led_off(self):
        if self.serial:
            try:
                self.serial.write(b"LED2_OFF\n")
            except Exception as e:
                print(f"Failed to send LED2_OFF: {e}")
    
    def hint_led_blink(self):
        if self.serial:
            try:
                self.serial.write(b"LED2_BLINK\n")
            except Exception as e:
                print(f"Failed to send LED2_BLINK: {e}")

# Sound button LED
    def sound_led_on(self):
        if self.serial:
            try:
                self.serial.write(b"LED1_ON\n")
            except Exception as e:
                print(f"Failed to send LED1_ON: {e}")
    
    def sound_led_off(self):
        if self.serial:
            try:
                self.serial.write(b"LED1_OFF\n")
            except Exception as e:
                print(f"Failed to send LED1_OFF: {e}")
    
    def sound_led_blink(self):
        if self.serial:
            try:
                self.serial.write(b"LED1_BLINK\n")
            except Exception as e:
                print(f"Failed to send LED1_BLINK: {e}")

# Select button LED    
    def select_led_on(self):
        if self.serial:
            try:
                self.serial.write(b"LED3_ON\n")
            except Exception as e:
                print(f"Failed to send LED3_ON: {e}")
    
    def select_led_off(self):
        if self.serial:
            try:
                self.serial.write(b"LED3_OFF\n")
            except Exception as e:
                print(f"Failed to send LED3_OFF: {e}")
    
    def select_led_blink(self):
        if self.serial:
            try:
                self.serial.write(b"LED3_BLINK\n")
            except Exception as e:
                print(f"Failed to send LED3_BLINK: {e}")

# LED Strip
    def set_ledstrip_color(self, color_value: str):
        """Set LED strip color - can be hue value (0-255) or 'SET_WHITE'"""
        if self.serial:
            try:
                if color_value == "SET_WHITE":
                    self.serial.write(b"SET_WHITE\n")
                    print(f"LED strip set to white")
                else:
                    cmd = f"SET_HUE {color_value}\n"
                    self.serial.write(cmd.encode())
                    print(f"LED strip set to hue: {color_value}")
            except Exception as e:
                print(f"Failed to set LED strip color: {e}")

    def turn_off_ledstrip(self):
        if self.serial:
            try:
                self.serial.write(b"LEDSTRIP_OFF\n")
                print(f"LED strip turned off")
            except Exception as e:
                print(f"Failed to turn off LED strip: {e}")

    def blink_ledstrip(self, color_value: str = None):
        """Blink LED strip - can be hue value (0-255) or None for white"""
        if self.serial:
            try:
                if color_value is None or color_value == "white":
                    self.serial.write(b"LEDSTRIP_BLINK_WHITE\n")
                    print(f"LED strip blinking white")
                else:
                    cmd = f"LEDSTRIP_BLINK_HUE {color_value}\n"
                    self.serial.write(cmd.encode())
                    print(f"LED strip blinking hue: {color_value}")
            except Exception as e:
                print(f"Failed to blink LED strip: {e}")
    
    def set_button_callback(self, callback: Callable[[], None]):
        self._button_callback = callback
    
    def set_button2_callback(self, callback: Callable[[], None]):
        self._button2_callback = callback
    
    def set_button3_callback(self, callback: Callable[[], None]):
        self._button3_callback = callback
    
    def close(self):
        """Close serial connection"""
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
    if _arduino:
        _arduino.hint_led_on()


def hint_led_off() -> None:
    if _arduino:
        _arduino.hint_led_off()


def hint_led_blink() -> None:
    if _arduino:
        _arduino.hint_led_blink()


def sound_led_on() -> None:
    if _arduino:
        _arduino.sound_led_on()


def sound_led_off() -> None:
    if _arduino:
        _arduino.sound_led_off()


def sound_led_blink() -> None:
    if _arduino:
        _arduino.sound_led_blink()


def select_led_on() -> None:
    if _arduino:
        _arduino.select_led_on()


def select_led_off() -> None:
    if _arduino:
        _arduino.select_led_off()


def select_led_blink() -> None:
    if _arduino:
        _arduino.select_led_blink()


def set_ledstrip_color(color_value: str) -> None:
    """color_value = (0-255) or 'SET_WHITE'"""
    if _arduino:
        _arduino.set_ledstrip_color(color_value)


def turn_off_ledstrip() -> None:
    if _arduino:
        _arduino.turn_off_ledstrip()


def blink_ledstrip(color_value: str = None) -> None:
    """color_value = (0-255) or None for white"""
    if _arduino:
        _arduino.blink_ledstrip(color_value)