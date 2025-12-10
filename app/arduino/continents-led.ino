#include <FastLED.h>

#define NUM_LEDS 144

#define DATA_PIN_1 12
#define DATA_PIN_2 8

CRGB leds1[NUM_LEDS];
CRGB leds2[NUM_LEDS];

uint8_t currentHue = 0;
bool useWhite = false;

void setup() {
  Serial.begin(115200);

  FastLED.addLeds<WS2812B, DATA_PIN_1, GRB>(leds1, NUM_LEDS);
  FastLED.addLeds<WS2812B, DATA_PIN_2, GRB>(leds2, NUM_LEDS);

  FastLED.clear();
  FastLED.show();
}

void loop() {

  // ---------- RECEIVE COLOR CODE ----------
  if (Serial.available() > 0) {
    int received = Serial.parseInt();

    if (received == 255) {      // white
      useWhite = true;
    } 
    else if (received >= 0 && received <= 255) {
      currentHue = received;
      useWhite = false;
    }
  }

  // ---------- APPLY COLOR ----------
  for (int i = 0; i < NUM_LEDS; i++) {
    if (useWhite) {
      leds1[i] = CHSV(0, 0, 255);   // pure white
      leds2[i] = CHSV(0, 0, 255);
    } else {
      leds1[i] = CHSV(currentHue, 255, 255);
      leds2[i] = CHSV(currentHue, 255, 255);
    }
  }

  FastLED.show();
}
