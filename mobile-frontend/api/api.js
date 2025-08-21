import axios from 'axios';

const API_URL = "http://192.168.1.23:5000"; // change to your PC IP

export const login = async (email, password) => {
  try {
    const res = await axios.post(`${API_URL}/login`, { email, password });
    return res.data; // e.g. { success: true, user: {...} }
  } catch (err) {
    throw err;
  }
};
