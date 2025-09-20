import axios from 'axios';

const API_BASE_URL = process.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

export const createProfile = async (profileData: {
  name: string;
  email: string;
  gender: string;
  location: string;
  ageGroup: 'child' | 'teen' | 'adult';
  lifestyle: string;
  lifestyleSummary?: string;
}) => {
  const response = await axios.post(`${API_BASE_URL}/profile`, profileData);
  
  if (response.data.token) {
    sessionStorage.setItem('access_token', response.data.token);
  }
  
  return response.data;
};