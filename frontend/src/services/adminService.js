import api from './api';

export async function listUsers() {
  const { data } = await api.get('/admin/users');
  return data.users;
}

export async function deleteUser(id) {
  const { data } = await api.delete(`/admin/users/${id}`);
  return data;
}

export async function listAllFiles() {
  const { data } = await api.get('/admin/files');
  return data.files;
}

export async function deleteAnyFile(id) {
  const { data } = await api.delete(`/admin/files/${id}`);
  return data;
}

export async function getPlatformAnalytics() {
  const { data } = await api.get('/admin/analytics');
  return data.analytics;
}
