# Backend Integration Guide

This document explains how to connect your React Native app with your existing backend API.

## 🏗️ Project Structure

```
mobile-frontend/
├── app/                    # Expo Router screens
│   ├── login.tsx          # Login screen
│   ├── register.tsx       # Registration screen
│   ├── home.tsx           # Home screen
│   └── _layout.tsx        # Root layout
├── services/
│   └── api.ts             # API service layer
├── config/
│   └── api.ts             # API configuration
└── package.json
```

## 🔧 Configuration

### 1. Update API URLs

Edit `config/api.ts` to match your backend:

```typescript
DEVELOPMENT: {
  BASE_URL: 'http://YOUR_PC_IP:5000', // Your backend URL
  TIMEOUT: 10000,
},
```

**Important IP Addresses:**
- **Your PC IP**: `192.168.1.23:5000` (from your api.js)
- **Android Emulator**: `10.0.2.2:5000` (special case)
- **iOS Simulator**: `localhost:5000` or your PC IP

### 2. Backend Requirements

Your backend should have these endpoints:

```
POST /login          - User login
POST /register       - User registration
GET  /user/profile   - Get user profile
PUT  /user/profile   - Update user profile
```

## 🚀 Usage

### Login
```typescript
import { authAPI } from '../services/api';

const handleLogin = async () => {
  try {
    const data = await authAPI.login(email, password);
    if (data.token) {
      // Store token and navigate
      await AsyncStorage.setItem('token', data.token);
      router.push('./home');
    }
  } catch (error) {
    // Handle error
  }
};
```

### Register
```typescript
const handleRegister = async () => {
  try {
    await authAPI.register({ name, email, password });
    // Navigate to login
    router.push('./login');
  } catch (error) {
    // Handle error
  }
};
```

## 🔐 Authentication

The app automatically:
- Sends the auth token with each request
- Handles 401 errors (token expired)
- Clears storage on logout

## 📱 Testing

### Android Emulator
- Use `10.0.2.2:5000` in config
- This maps to `localhost:5000` on your PC

### iOS Simulator
- Use `localhost:5000` or your PC IP
- Make sure backend is accessible

### Physical Device
- Use your PC's IP address
- Ensure both devices are on same network

## 🚨 Common Issues

1. **Connection Refused**: Check if backend is running
2. **Network Error**: Verify IP address and port
3. **CORS Error**: Backend needs to allow mobile app origin
4. **Token Issues**: Check token format and storage

## 🔄 Adding New API Endpoints

1. Add to `services/api.ts`:
```typescript
export const newAPI = {
  getData: async () => {
    const response = await api.get('/new-endpoint');
    return response.data;
  },
};
```

2. Use in your components:
```typescript
import { newAPI } from '../services/api';
const data = await newAPI.getData();
```

## 📋 Next Steps

1. ✅ Update API URLs in `config/api.ts`
2. ✅ Ensure backend is running on correct port
3. ✅ Test login/register functionality
4. ✅ Add more API endpoints as needed
5. ✅ Implement error handling and loading states
