#include <SPI.h>
#include <MFRC522.h>

#define SS_PIN 16
#define RST_PIN 17
MFRC522 rfid(SS_PIN, RST_PIN);

// Cấu hình chân ngoại vi
const int btnIO = 15;
const int ledIO = 4;
const int buzzer = 5;

// Biến trạng thái
bool btnIOState = HIGH;
bool InOutState = 0; // 0: IN (Xe vào), 1: OUT (Xe ra)

unsigned long lastBtnTime = 0;
unsigned long lastScanTime = 0;
String lastUID = "";

// Khai báo hàm
void readUID();
void checkButton();
void beep(int n, int d);

void setup() {
  Serial.begin(115200);

  pinMode(buzzer, OUTPUT);
  digitalWrite(buzzer, LOW);
  pinMode(btnIO, INPUT_PULLUP);
  pinMode(ledIO, OUTPUT);
  digitalWrite(ledIO, InOutState);

  SPI.begin();
  rfid.PCD_Init();

  // Phát 2 tiếng bíp báo hiệu hệ thống đã sẵn sàng
  beep(2, 80);
  Serial.println("SYSTEM_READY");
}

void loop() {
  // 1. Kiểm tra nút bấm chuyển chế độ VÀO / RA
  checkButton();

  // 2. Quét thẻ RFID liên tục
  readUID();
}

// Hàm kiểm tra nút bấm đổi chế độ IN/OUT
void checkButton() {
  if (digitalRead(btnIO) == LOW) {
    if (btnIOState == HIGH && (millis() - lastBtnTime > 300)) {
      InOutState = !InOutState;
      digitalWrite(ledIO, InOutState);

      // Phản hồi âm thanh: 1 bíp = VÀO, 2 bíp = RA
      if (InOutState == 0) {
        beep(1, 100);
      } else {
        beep(2, 100);
      }

      // Thông báo trạng thái cổng mới cho Node.js (nếu cần)
      Serial.print("MODE_CHANGE:");
      Serial.println(InOutState == 0 ? "IN" : "OUT");

      lastBtnTime = millis();
      btnIOState = LOW;
    }
  } else {
    btnIOState = HIGH;
  }
}

// Hàm đọc thẻ RFID
void readUID() {
  // Kiểm tra có thẻ mới không
  if (!rfid.PICC_IsNewCardPresent()) return;
  if (!rfid.PICC_ReadCardSerial()) return;

  // Lấy mã UID định dạng HEX in hoa
  String uidString = "";
  for (byte i = 0; i < rfid.uid.size; i++) {
    uidString += (rfid.uid.uidByte[i] < 0x10 ? "0" : "");
    uidString += String(rfid.uid.uidByte[i], HEX);
  }
  uidString.toUpperCase();

  // CƠ CHẾ CHỐNG QUÉT LẶP: Giữ cùng 1 thẻ trong 2 giây chỉ tính 1 lần quét
  if (uidString == lastUID && (millis() - lastScanTime < 2000)) {
    rfid.PICC_HaltA();
    rfid.PCD_StopCrypto1();
    return;
  }

  lastUID = uidString;
  lastScanTime = millis();

  // Gửi dữ liệu định dạng CSV về Node.js (Ví dụ: A1B2C3D4,IN)
  String mode = (InOutState == 0) ? "IN" : "OUT";
  Serial.print(uidString);
  Serial.print(",");
  Serial.println(mode);

  // Kêu 1 tiếng bíp xác nhận đã đọc thẻ thành công
  beep(1, 150);

  // Dừng đọc thẻ hiện tại để chờ lượt quét tiếp theo
  rfid.PICC_HaltA();
  rfid.PCD_StopCrypto1();
}

// Hàm phát tiếng bíp còi báo
void beep(int n, int d) {
  for (int i = 0; i < n; i++) {
    digitalWrite(buzzer, HIGH);
    delay(d);
    digitalWrite(buzzer, LOW);
    if (i < n - 1) delay(d);
  }
}
