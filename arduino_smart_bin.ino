/*
  EcoTrack AI - Smart Bin Arduino Firmware
  Hardware: Arduino Uno/Nano, HC-SR04 Ultrasonic Sensor
  
  Connections:
  HC-SR04 VCC -> 5V
  HC-SR04 GND -> GND
  HC-SR04 TRIG -> Pin 9
  HC-SR04 ECHO -> Pin 10
*/

const int trigPin = 9;
const int echoPin = 10;
const int binHeight = 30; // Height of the bin in cm (Change this according to your bin)

void setup() {
  Serial.begin(9600);
  pinMode(trigPin, OUTPUT);
  pinMode(echoPin, INPUT);
  
  Serial.println("{\"status\": \"initialized\", \"msg\": \"EcoTrack Smart Bin Active\"}");
}

void loop() {
  long duration;
  int distance;
  int fillPercentage;

  // Clear the trigger pin
  digitalWrite(trigPin, LOW);
  delayMicroseconds(2);

  // Send a 10 microsecond pulse
  digitalWrite(trigPin, HIGH);
  delayMicroseconds(10);
  digitalWrite(trigPin, LOW);

  // Read the echo pin
  duration = pulseIn(echoPin, HIGH);

  // Calculate distance (speed of sound is 0.034 cm/microsecond)
  distance = duration * 0.034 / 2;

  // Calculate fill percentage
  // If distance is greater than binHeight, it's empty (0%)
  if (distance >= binHeight) {
    fillPercentage = 0;
  } else if (distance <= 2) {
    // If distance is very small, it's full (100%)
    fillPercentage = 100;
  } else {
    fillPercentage = map(distance, binHeight, 2, 0, 100);
  }

  // Constrain percentage between 0 and 100
  fillPercentage = constrain(fillPercentage, 0, 100);

  // Send data to software in JSON format via Serial
  Serial.print("{\"bin_id\": \"HW-001\", \"fill\": ");
  Serial.print(fillPercentage);
  Serial.print(", \"distance_cm\": ");
  Serial.print(distance);
  
  if (fillPercentage >= 90) {
    Serial.println(", \"alert\": \"OVERFLOW_CRITICAL\"}");
  } else {
    Serial.println(", \"alert\": \"NONE\"}");
  }

  delay(2000); // Wait for 2 seconds before next reading
}
