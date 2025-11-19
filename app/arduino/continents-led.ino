#include <FastLED.h>
 
#define LED_PIN     6
#define NUM_LEDS    8
#define BRIGHTNESS  100
#define LED_TYPE    WS2812B
#define COLOR_ORDER GRB
 
CRGB leds[NUM_LEDS];
 
void setup() {
  Serial.begin(9600);
  FastLED.addLeds<LED_TYPE, LED_PIN, COLOR_ORDER>(leds, NUM_LEDS);
  FastLED.setBrightness(BRIGHTNESS);
 
  // LED standaard rood
  fill_solid(leds, NUM_LEDS, CRGB::Red);
  FastLED.show();
}
 
void loop() {
  if (Serial.available() > 0) {
    String command = Serial.readStringUntil('\n');
    command.trim();
 
    if (command == "BUTTON_DOWN") {
      fill_solid(leds, NUM_LEDS, CRGB::White); // knop ingedrukt → wit
      FastLED.show();
    }
    else if (command == "BUTTON_UP") {
      fill_solid(leds, NUM_LEDS, CRGB::Red); // knop losgelaten → rood
      FastLED.show();
    }
  }
}
