int buttonPin1 = 2;
int ledPin1 = 13;
bool lastButtonState1 = HIGH;

int buttonPin2 = 4;
int ledPin2 = 12;
bool lastButtonState2 = HIGH;

int buttonPin3 = 7;
int ledPin3 = 8;
bool lastButtonState3 = HIGH;

void setup() {
  pinMode(buttonPin1, INPUT_PULLUP);
  pinMode(ledPin1, OUTPUT);
  digitalWrite(ledPin1, LOW);

  pinMode(buttonPin2, INPUT_PULLUP);
  pinMode(ledPin2, OUTPUT);
  digitalWrite(ledPin2, LOW);

  pinMode(buttonPin3, INPUT_PULLUP);
  pinMode(ledPin3, OUTPUT);
  digitalWrite(ledPin3, LOW);

  Serial.begin(9600);
}

void loop() {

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
      digitalWrite(ledPin1, HIGH);
    } else if (command == "LED1_OFF") {
      digitalWrite(ledPin1, LOW);
    } else if (command == "LED2_ON") {
      digitalWrite(ledPin2, HIGH);
    } else if (command == "LED2_OFF") {
      digitalWrite(ledPin2, LOW);
    } else if (command == "LED3_ON") {
      digitalWrite(ledPin3, HIGH);
    } else if (command == "LED3_OFF") {
      digitalWrite(ledPin3, LOW);
    }
  }
}
