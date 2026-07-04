import api from './api';

export async function uploadFile(file, onProgress) {
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await api.post('/files/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (e) => {
      if (onProgress && e.total) onProgress(Math.round((e.loaded / e.total) * 100));
    },
  });
  return data;
}

export async function listFiles() {
  const { data } = await api.get('/files');
  return data.files;
}

export async function getFile(id) {
  const { data } = await api.get(`/files/${id}`);
  return data;
}

export async function getFileData(id, params) {
  const { data } = await api.get(`/files/${id}/data`, { params });
  return data;
}

export async function renameFile(id, displayName) {
  const { data } = await api.patch(`/files/${id}`, { displayName });
  return data.file;
}

export async function toggleFavorite(id, favorite) {
  const { data } = await api.patch(`/files/${id}`, { favorite });
  return data.file;
}

export async function deleteFile(id) {
  const { data } = await api.delete(`/files/${id}`);
  return data;
}
