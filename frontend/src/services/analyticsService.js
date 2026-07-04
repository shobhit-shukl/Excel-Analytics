import api from './api';

export async function getDashboard() {
  const { data } = await api.get('/analytics/dashboard');
  return data;
}

export async function getFileAnalytics(id) {
  const { data } = await api.get(`/analytics/${id}`);
  return data;
}
