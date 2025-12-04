from typing import Callable
import time
import serial
import glob

try:
    import serial
    SERIAL_AVAILABLE = True
except ImportError:
    SERIAL_AVAILABLE = False


def _find_makey_port():
    """Find the Makey Makey Arduino port"""
    import subprocess
    ports = sorted(glob.glob('/dev/ttyUSB*') + glob.glob('/dev/ttyACM*'))
    print(f"Available ports for Makey: {ports}")
    
    # Look for SparkFun MaKey MaKey device
    for port in ports:
        try:
            result = subprocess.run(['udevadm', 'info', '-q', 'property', '-n', port], 
                                  capture_output=True, text=True, timeout=2)
            if 'ID_VENDOR=SparkFun' in result.stdout or 'ID_MODEL=SparkFun_MaKey_MaKey' in result.stdout:
                print(f"Makey Makey (SparkFun) found on: {port}")
                return port
        except Exception as e:
            print(f"Error checking {port}: {e}")
    
    print("No SparkFun Makey Makey found!")
    return None


class MakeyMakeyController:
    def __init__(self, port: str = None, baudrate: int = 9600):
        self.port = port or _find_makey_port()
        self.baudrate = baudrate
        self.serial = None
        self._is_game_active = False
        
        if self.port and SERIAL_AVAILABLE:
            try:
                self.serial = serial.Serial(self.port, self.baudrate, timeout=1)
                time.sleep(2) 
                print(f"Makey Makey Arduino connected on {self.port}")
            except Exception as e:
                print(f"Failed to connect to Makey Makey on {self.port}: {e}")
                self.serial = None
        else:
            print(f"Makey Makey: No port or serial not available")
    
    def start_game(self):
        """Game started - LEDs turn white"""
        self._is_game_active = True
        if self.serial:
            try:
                self.serial.write(b"BUTTON_DOWN\n")
            except Exception as e:
                print(f"Failed to send BUTTON_DOWN: {e}")
    
    def stop_game(self):
        """Game stopped - LEDs turn red"""
        self._is_game_active = False
        if self.serial:
            try:
                self.serial.write(b"BUTTON_UP\n")
            except Exception as e:
                print(f"Failed to send BUTTON_UP: {e}")
    
    @property
    def is_game_active(self) -> bool:
        return self._is_game_active
    
    def close(self):
        """Clean up serial connection"""
        if self.serial:
            self.serial.close()


_makey = None


def initialize_makey() -> None:
    global _makey
    if _makey is None:
        _makey = MakeyMakeyController()


def start_game() -> None:
    """Start game - LEDs white"""
    if _makey:
        _makey.start_game()


def stop_game() -> None:
    """Stop game - LEDs red"""
    if _makey:
        _makey.stop_game()


def game_state() -> str:
    """Get current game state"""
    if _makey:
        return 'active' if _makey.is_game_active else 'idle'
    return 'idle'
