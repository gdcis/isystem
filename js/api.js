import { GAS_URL, store } from './config.js';
import { showAlert } from './utils.js';

export async function loginGAS(username, pin) {
  const res = await fetch(GAS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action: 'login', username, pin })
  });
  return res.json();
}

export async function loadData(projectIdOverride = null) {
  const targetProj = projectIdOverride || store.selectedProjectId || 'DEFAULT';
  try {
    const res = await fetch(`${GAS_URL}?action=getAllData&projectId=${encodeURIComponent(targetProj)}`);
    const json = await res.json();
    if (json.status === 'success') {
      store.selectedProjectId = targetProj;
      store.appState = json;
      localStorage.setItem('isystem_mcu_project', targetProj);
      if (typeof store.onStateUpdated === 'function') store.onStateUpdated();
    }
    return json;
  } catch (err) {
    showAlert('Gagal memuat data proyek MCU terbaru.', 'bg-red-100 text-red-800');
    return { status: 'error' };
  }
}

export async function postGAS(payload) {
  try {
    const bodyPayload = {
      ...payload,
      projectId: store.selectedProjectId || 'DEFAULT'
    };
    const res = await fetch(GAS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(bodyPayload)
    });
    const json = await res.json();
    const cls = json.status === 'success' ? 'bg-emerald-100 text-emerald-800'
              : json.status === 'warning' ? 'bg-amber-100 text-amber-800'
              : 'bg-red-100 text-red-800';
    if (json.message) showAlert(json.message, cls);
    if (json.projects) {
      store.availableProjects = json.projects;
    }
    if (json.data) {
      store.appState = json.data;
      if (typeof store.onStateUpdated === 'function') store.onStateUpdated();
    }
    return json;
  } catch (err) {
    showAlert('Gagal menghubungi server GAS.', 'bg-red-100 text-red-800');
    return { status: 'error' };
  }
}