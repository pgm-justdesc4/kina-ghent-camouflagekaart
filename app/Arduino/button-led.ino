int buttonPin = 2;   
int ledPin = 13;   
bool lastButtonState = HIGH;
 
void setup() {
  pinMode(buttonPin, INPUT_PULLUP);
  pinMode(ledPin, OUTPUT);
  digitalWrite(ledPin, LOW);
  Serial.begin(9600);            
}
 
void loop() {
  bool currentButtonState = digitalRead(buttonPin);
  
  if (currentButtonState == LOW && lastButtonState == HIGH) { 
    Serial.println("BUTTON_PRESSED");
    delay(50); 
  }
  
  lastButtonState = currentButtonState;
  
  if (Serial.available() > 0) {
    String command = Serial.readStringUntil('\n');
    command.trim();
    
    if (command == "LED_ON") {
      digitalWrite(ledPin, HIGH);
    } else if (command == "LED_OFF") {
      digitalWrite(ledPin, LOW);
    }
  }
}