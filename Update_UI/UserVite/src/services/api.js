import axios from '../customize/axios';

const API_BASE_URL = 'http://localhost:3001'; // Thay bằng URL của server Node.js nếu cần

export const fetchUID = async () => {
  return axios.get(`${API_BASE_URL}/uid`);
};

export const fetchLogs = async () => {
  return axios.get(`${API_BASE_URL}/logs`);
};

export const handleSaveInfoWhenIn = (data) => {
  try {
    return axios.post('/save-detail/', data)
  } catch (error) {
    console.log('error at handleSaveInfoWhenIn: ', error);

  }
}

export const handleCheckInfoWhenOut = (data) => {
  try {
    return axios.post('/check-out/', data)
  } catch (error) {
    console.log('error at handleSaveInfoWhenIn: ', error);
  }
}

export const recognizePlate = async (data) => {
  try {
    console.log('data in reg: ', data);

    return await axios.post('/recognize-plate/', data, {
      headers: {
        "Content-Type": "multipart/form-data"
      }
    });
  } catch (error) {
    console.error('Lỗi tại recognizePlate:', error);
    throw error;
  }
};
