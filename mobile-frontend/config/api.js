import { Platform } from "react-native";

let API_BASE_URL;

// Android Emulator
if (Platform.OS === "android") {
  API_BASE_URL = "http://10.0.2.2:5001";
}
// iOS Simulator
else if (Platform.OS === "ios") {
  API_BASE_URL = "http://localhost:5001";
}
// Physical device (Android/iOS)
else {
  API_BASE_URL = "http://192.168.1.50:5001"; // ⚡ replace with your PC’s local IP
}

export default API_BASE_URL;
