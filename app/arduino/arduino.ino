#include <FastLED.h>

int buttonPin1 = 2;
int ledPin1 = 13;
bool lastButtonState1 = HIGH;
bool led1Blinking = false;
unsigned long led1BlinkStart = 0;
unsigned long led1LastToggle = 0;

int buttonPin2 = 4;
int ledPin2 = 5;
bool lastButtonState2 = HIGH;
bool led2Blinking = false;
unsigned long led2BlinkStart = 0;
unsigned long led2LastToggle = 0;

int buttonPin3 = 7;
int ledPin3 = 6;
bool lastButtonState3 = HIGH;
bool led3Blinking = false;
unsigned long led3BlinkStart = 0;
unsigned long led3LastToggle = 0;

const int LED_BLINK_DURATION = 3000;
const int LED_BLINK_INTERVAL = 250;
const int LEDSTRIP_PAUSE_DURATION = 2000;

#define NUM_LEDS 144
#define DATA_PIN_1 12
#define DATA_PIN_2 8

CRGB leds1[NUM_LEDS];
CRGB leds2[NUM_LEDS];

uint8_t currentHue = 0;
bool useWhite = false;
bool ledsEnabled = false;
uint8_t lastHue = 0;
bool lastUseWhite = false;
bool lastLedsEnabled = false;

bool ledstripBlinking = false;
unsigned long ledstripBlinkStart = 0;
unsigned long ledstripLastToggle = 0;
bool ledstripState = false;
bool ledstripContinuousBlink = false;
bool ledstripInPause = false;

void setup() {
  Serial.begin(115200);

  pinMode(buttonPin1, INPUT_PULLUP);
  pinMode(buttonPin2, INPUT_PULLUP);
  pinMode(buttonPin3, INPUT_PULLUP);

  pinMode(ledPin1, OUTPUT);
  digitalWrite(ledPin1, HIGH);

  pinMode(ledPin2, OUTPUT);
  digitalWrite(ledPin2, HIGH);

  pinMode(ledPin3, OUTPUT);
  digitalWrite(ledPin3, LOW);

  FastLED.addLeds<WS2812B, DATA_PIN_1, GRB>(leds1, NUM_LEDS);
  FastLED.addLeds<WS2812B, DATA_PIN_2, GRB>(leds2, NUM_LEDS);

  FastLED.clear();
  FastLED.show();
}

void loop() {
  unsigned long currentTime = millis();

  if (led1Blinking) {
    if (currentTime - led1BlinkStart >= LED_BLINK_DURATION) {
      led1Blinking = false;
      digitalWrite(ledPin1, HIGH);
    } else if (currentTime - led1LastToggle >= LED_BLINK_INTERVAL) {
      digitalWrite(ledPin1, !digitalRead(ledPin1));
      led1LastToggle = currentTime;
    }
  }

  if (led2Blinking) {
    if (currentTime - led2BlinkStart >= LED_BLINK_DURATION) {
      led2Blinking = false;
      digitalWrite(ledPin2, HIGH);
    } else if (currentTime - led2LastToggle >= LED_BLINK_INTERVAL) {
      digitalWrite(ledPin2, !digitalRead(ledPin2));
      led2LastToggle = currentTime;
    }
  }

  if (led3Blinking) {
    if (currentTime - led3BlinkStart >= LED_BLINK_DURATION) {
      led3Blinking = false;
      digitalWrite(ledPin3, LOW);
    } else if (currentTime - led3LastToggle >= LED_BLINK_INTERVAL) {
      digitalWrite(ledPin3, !digitalRead(ledPin3));
      led3LastToggle = currentTime;
    }
  }

  if (ledstripBlinking) {
    if (!ledstripContinuousBlink && currentTime - ledstripBlinkStart >= LED_BLINK_DURATION) {
      ledstripBlinking = false;
      ledsEnabled = true;
      ledstripState = true;
    } else if (ledstripContinuousBlink) {
      if (ledstripInPause) {
        if (currentTime - ledstripBlinkStart >= LEDSTRIP_PAUSE_DURATION) {
          ledstripInPause = false;
          ledstripBlinkStart = currentTime;
          ledstripLastToggle = currentTime;
          ledstripState = true;
          ledsEnabled = true;
        }
      } else {
        if (currentTime - ledstripBlinkStart >= LED_BLINK_DURATION) {
          ledstripInPause = true;
          ledstripBlinkStart = currentTime;
          ledsEnabled = false;
          ledstripState = false;
        } else if (currentTime - ledstripLastToggle >= LED_BLINK_INTERVAL) {
          ledstripState = !ledstripState;
          ledsEnabled = ledstripState;
          ledstripLastToggle = currentTime;
        }
      }
    } else if (currentTime - ledstripLastToggle >= LED_BLINK_INTERVAL) {
      ledstripState = !ledstripState;
      ledsEnabled = ledstripState;
      ledstripLastToggle = currentTime;
    }
  }

  bool currentButtonState1 = digitalRead(buttonPin1);
  if (currentButtonState1 == LOW && lastButtonState1 == HIGH) {
    Serial.println("BUTTON1_PRESSED");
    delay(50);
  }
  lastButtonState1 = currentButtonState1;

  bool currentButtonState2 = digitalRead(buttonPin2);
  if (currentButtonState2 == LOW && lastButtonState2 == HIGH) {
    Serial.println("BUTTON2_PRESSED");
    delay(50);
  }
  lastButtonState2 = currentButtonState2;

  bool currentButtonState3 = digitalRead(buttonPin3);
  if (currentButtonState3 == LOW && lastButtonState3 == HIGH) {
    Serial.println("BUTTON3_PRESSED");
    delay(50);
  }
  lastButtonState3 = currentButtonState3;

  if (Serial.available() > 0) {
    String cmd = Serial.readStringUntil('\n');
    cmd.trim();

    if      (cmd == "LED1_ON")   { led1Blinking = false; digitalWrite(ledPin1, HIGH); }
    else if (cmd == "LED1_OFF")  { led1Blinking = false; digitalWrite(ledPin1, LOW); }
    else if (cmd == "LED1_BLINK"){ led1Blinking = true; led1BlinkStart = currentTime; led1LastToggle = currentTime; digitalWrite(ledPin1, HIGH); }

    else if (cmd == "LED2_ON")   { led2Blinking = false; digitalWrite(ledPin2, HIGH); }
    else if (cmd == "LED2_OFF")  { led2Blinking = false; digitalWrite(ledPin2, LOW); }
    else if (cmd == "LED2_BLINK"){ led2Blinking = true; led2BlinkStart = currentTime; led2LastToggle = currentTime; digitalWrite(ledPin2, HIGH); }

    else if (cmd == "LED3_ON")   { led3Blinking = false; digitalWrite(ledPin3, LOW); }
    else if (cmd == "LED3_OFF")  { led3Blinking = false; digitalWrite(ledPin3, HIGH); }
    else if (cmd == "LED3_BLINK"){ led3Blinking = true; led3BlinkStart = currentTime; led3LastToggle = currentTime; digitalWrite(ledPin3, LOW); }

    else if (cmd.startsWith("SET_HUE")) {
      int spaceIndex = cmd.indexOf(' ');
      if (spaceIndex > 0) {
        int value = cmd.substring(spaceIndex + 1).toInt();
        currentHue = constrain(value, 0, 255);
        useWhite = false;
        ledsEnabled = true;
        ledstripBlinking = false;
        ledstripContinuousBlink = false;
        ledstripInPause = false;
      }
    }

    else if (cmd == "SET_WHITE") {
      useWhite = true;
      ledsEnabled = true;
      ledstripBlinking = false;
      ledstripContinuousBlink = false;
      ledstripInPause = false;
    }

    else if (cmd == "LEDSTRIP_OFF") {
      ledsEnabled = false;
      ledstripBlinking = false;
      ledstripContinuousBlink = false;
      ledstripInPause = false;
    }

    else if (cmd == "LEDSTRIP_BLINK_WHITE") {
      useWhite = true;
      ledsEnabled = true;
      ledstripBlinking = true;
      ledstripContinuousBlink = true;
      ledstripInPause = false;
      ledstripBlinkStart = currentTime;
      ledstripLastToggle = currentTime;
      ledstripState = true;
    }
  }

  if (ledsEnabled != lastLedsEnabled || currentHue != lastHue || useWhite != lastUseWhite) {
    if (ledsEnabled) {
      for (int i = 0; i < NUM_LEDS; i++) {
        if (useWhite) {
          leds1[i] = CHSV(0, 0, 150);
          leds2[i] = CHSV(0, 0, 150);
        } else {
          leds1[i] = CHSV(currentHue, 255, 150);
          leds2[i] = CHSV(currentHue, 255, 150);
        }
      }
    } else {
      FastLED.clear();
    }
    
    FastLED.show();
    
    lastHue = currentHue;
    lastUseWhite = useWhite;
    lastLedsEnabled = ledsEnabled;
  }
}
