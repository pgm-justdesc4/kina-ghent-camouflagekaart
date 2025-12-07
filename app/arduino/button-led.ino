int buttonPin1 = 2;
int ledPin1 = 13;
bool lastButtonState1 = HIGH;
bool led1Blinking = false;
unsigned long led1BlinkStart = 0;
unsigned long led1LastToggle = 0;

int buttonPin2 = 4;
int ledPin2 = 12;
bool lastButtonState2 = HIGH;
bool led2Blinking = false;
unsigned long led2BlinkStart = 0;
unsigned long led2LastToggle = 0;

int buttonPin3 = 7;
int ledPin3 = 8;
bool lastButtonState3 = HIGH;
bool led3Blinking = false;
unsigned long led3BlinkStart = 0;
unsigned long led3LastToggle = 0;

const int LED_BLINK_DURATION = 3000; 
const int LED_BLINK_INTERVAL = 250;

void setup() {
  pinMode(buttonPin1, INPUT_PULLUP);
  pinMode(ledPin1, OUTPUT);
  digitalWrite(ledPin1, HIGH);

  pinMode(buttonPin2, INPUT_PULLUP);
  pinMode(ledPin2, OUTPUT);
  digitalWrite(ledPin2, HIGH);

  pinMode(buttonPin3, INPUT_PULLUP);
  pinMode(ledPin3, OUTPUT);
  digitalWrite(ledPin3, HIGH);

  Serial.begin(9600);
}

void loop() {
  unsigned long currentTime = millis();
  
  // Handle LED1 blinking
  if (led1Blinking) {
    if (currentTime - led1BlinkStart >= LED_BLINK_DURATION) {
      led1Blinking = false;
      digitalWrite(ledPin1, HIGH); 
    } 
    else if (currentTime - led1LastToggle >= LED_BLINK_INTERVAL) {
      digitalWrite(ledPin1, !digitalRead(ledPin1));
      led1LastToggle = currentTime;
    }
  }
  
  // Handle LED2 blinking
  if (led2Blinking) {
    if (currentTime - led2BlinkStart >= LED_BLINK_DURATION) {
      led2Blinking = false;
      digitalWrite(ledPin2, HIGH);
    } 
    else if (currentTime - led2LastToggle >= LED_BLINK_INTERVAL) {
      digitalWrite(ledPin2, !digitalRead(ledPin2));
      led2LastToggle = currentTime;
    }
  }
  
  // Handle LED3 blinking
  if (led3Blinking) {
    if (currentTime - led3BlinkStart >= LED_BLINK_DURATION) {
      led3Blinking = false;
      digitalWrite(ledPin3, HIGH);
    } 
    else if (currentTime - led3LastToggle >= LED_BLINK_INTERVAL) {
      digitalWrite(ledPin3, !digitalRead(ledPin3));
      led3LastToggle = currentTime;
    }
  }

  // Button 1
  bool currentButtonState1 = digitalRead(buttonPin1);
  if (currentButtonState1 == LOW && lastButtonState1 == HIGH) {
    Serial.println("BUTTON1_PRESSED");
    delay(50);
  }
  lastButtonState1 = currentButtonState1;

  // Button 2
  bool currentButtonState2 = digitalRead(buttonPin2);
  if (currentButtonState2 == LOW && lastButtonState2 == HIGH) {
    Serial.println("BUTTON2_PRESSED");
    delay(50);
  }
  lastButtonState2 = currentButtonState2;

  // Button 3 (Select button)
  bool currentButtonState3 = digitalRead(buttonPin3);
  if (currentButtonState3 == LOW && lastButtonState3 == HIGH) {
    Serial.println("BUTTON3_PRESSED");
    delay(50);
  }
  lastButtonState3 = currentButtonState3;

  // Serial
  if (Serial.available() > 0) {
    String command = Serial.readStringUntil('\n');
    command.trim();

    if (command == "LED1_ON") {
      led1Blinking = false;
      digitalWrite(ledPin1, HIGH);
    } else if (command == "LED1_OFF") {
      led1Blinking = false;
      digitalWrite(ledPin1, LOW);
    } else if (command == "LED1_BLINK") {
      led1Blinking = true;
      led1BlinkStart = millis();
      led1LastToggle = millis();
      digitalWrite(ledPin1, HIGH);
    } else if (command == "LED2_ON") {
      led2Blinking = false;
      digitalWrite(ledPin2, HIGH);
    } else if (command == "LED2_OFF") {
      led2Blinking = false;
      digitalWrite(ledPin2, LOW);
    } else if (command == "LED2_BLINK") {
      led2Blinking = true;
      led2BlinkStart = millis();
      led2LastToggle = millis();
      digitalWrite(ledPin2, HIGH);
    } else if (command == "LED3_ON") {
      led3Blinking = false;
      digitalWrite(ledPin3, HIGH);
    } else if (command == "LED3_OFF") {
      led3Blinking = false;
      digitalWrite(ledPin3, LOW);
    } else if (command == "LED3_BLINK") {
      led3Blinking = true;
      led3BlinkStart = millis();
      led3LastToggle = millis();
      digitalWrite(ledPin3, HIGH);
    }
  }
}
