import { ROLE_MENUS, store } from './config.js';
import { loginGAS, loadData, postGAS } from './api.js';
import { hideAlert, showAlert } from './utils.js';

import * as scanPage from './pages/scan.js';
import * as sudahRegPage from './pages/sudahReg.js';
import * as sudahQcPage from './pages/sudahQc.js';
import * as pemfisPage from './pages/pemfis.js';
import * as posSampelPage from './pages/posSampel.js';
import * as monitoringPage from './pages/monitoring.js';
import * as rekapPage from './pages/rekap.js';
import * as adminConfigPage from './pages/adminConfig.js';

const PAGES = {
  'scan': scanPage,
  'sudah-reg': sudahRegPage,
  'sudah-qc': sudahQcPage,
  'pemfis': pemfisPage,
  'pos-sampel': posSampelPage,
  'belum-mcu': monitoringPage,
  'qc-belum': monitoringPage,
  'rekap': rekapPage,
  'config': adminConfigPage
};

window.addEventListener('DOMContentLoaded', () => {
  // Pasang kerangka HTML seluruh tab ke #pageContainer
  const container = document.getElementById('pageContainer');
  container.innerHTML = [
    scanPage.getTemplate(),
    sudahRegPage.getTemplate(),
    sudahQcPage.getTemplate(),
    pemfisPage.getTemplate(),
    posSampelPage.getTemplate(),
    monitoringPage.getTemplate(),
    rekapPage.getTemplate(),
    adminConfigPage.getTemplate()
  ].join('');

  // Inisialisasi event listener tiap modul halaman
  Object.values(PAGES).forEach(mod => {
    if (typeof mod.init === 'function') mod.init({ switchTab, openNewParticipantModal });
  });

  bindGlobalEvents();
  store.onStateUpdated = renderAll;

  // Pulihkan sesi login jika tersimpan
  const savedUser = localStorage.getItem('isystem_mcu_user');
  const savedProjects = localStorage.getItem('isystem_mcu_projects');
  const savedProjectId = localStorage.getItem('isystem_mcu_project');

  if (savedUser) {
    store.currentUser = JSON.parse(savedUser);
    store.availableProjects = savedProjects ? JSON.parse(savedProjects) : [];
    store.selectedProjectId = savedProjectId || 'DEFAULT';

    if (store.availableProjects.length > 1 && !savedProjectId) {
      showProjectPicker();
    } else {
      initWorkspace();
      loadData(store.selectedProjectId);
    }
  }
});

function bindGlobalEvents() {
  document.getElementById('loginForm').addEventListener('submit', handleLogin);
  document.getElementById('btnPickerLogout').addEventListener('click', logout);
  document.getElementById('btnLogoutApp').addEventListener('click', logout);
  document.getElementById('btnRefreshApp').addEventListener('click', () => loadData());
  document.getElementById('btnCloseAlert').addEventListener('click', hideAlert);

  document.getElementById('headerProjectSelect').addEventListener('change', async (e) => {
    const newProjId = e.target.value;
    showAlert(`Berpindah ke proyek MCU: ${newProjId}...`, 'bg-blue-100 text-blue-900', 3000);
    await loadData(newProjId);
  });

  // Modal Peserta Baru
  document.getElementById('btnCloseNewParticipant').addEventListener('click', closeNewParticipantModal);
  document.getElementById('btnCancelNewParticipant').addEventListener('click', closeNewParticipantModal);
  document.getElementById('formNewParticipant').addEventListener('submit', submitNewParticipant);
}

async function handleLogin(e) {
  e.preventDefault();
  const btn = document.getElementById('btnLogin');
  const errBox = document.getElementById('loginError');
  errBox.classList.add('hidden');
  btn.textContent = 'Memeriksa akun...';
  btn.disabled = true;

  try {
    const json = await loginGAS(
      document.getElementById('loginUsername').value,
      document.getElementById('loginPin').value
    );

    if (json.status === 'success') {
      store.currentUser = json.user;
      store.availableProjects = json.projects || [];
      store.selectedProjectId = json.selectedProjectId || 'DEFAULT';
      store.appState = json.data;

      localStorage.setItem('isystem_mcu_user', JSON.stringify(store.currentUser));
      localStorage.setItem('isystem_mcu_projects', JSON.stringify(store.availableProjects));

      // Jika user memiliki lebih dari 1 lokasi/proyek aktif, tampilkan pemilih proyek terlebih dahulu
      if (store.availableProjects.length > 1) {
        showProjectPicker();
      } else {
        localStorage.setItem('isystem_mcu_project', store.selectedProjectId);
        initWorkspace();
        renderAll();
      }
    } else {
      errBox.textContent = json.message || 'Login gagal.';
      errBox.classList.remove('hidden');
    }
  } catch (err) {
    errBox.textContent = 'Gagal terhubung ke server GAS.';
    errBox.classList.remove('hidden');
  } finally {
    btn.textContent = 'Masuk ke Sistem';
    btn.disabled = false;
  }
}

function showProjectPicker() {
  document.getElementById('loginScreen').classList.add('hidden');
  document.getElementById('mainApp').classList.add('hidden');
  document.getElementById('projectPickerScreen').classList.remove('hidden');
  document.getElementById('pickerUserLabel').textContent = `Petugas: ${store.currentUser.nama} (${store.currentUser.role})`;

  const listEl = document.getElementById('projectCardsList');
  listEl.innerHTML = store.availableProjects.map(p => `
    <button type="button" data-proj-id="${p.projectId}"
      class="proj-pick-btn w-full text-left p-3.5 rounded-xl border-2 border-slate-200 hover:border-blue-600 hover:bg-blue-50 transition-all space-y-1">
      <div class="flex items-center justify-between">
        <span class="font-extrabold text-sm text-slate-900">${p.namaProject}</span>
        <span class="px-2 py-0.5 rounded text-[10px] font-bold ${p.status === 'AKTIF' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'}">
          ${p.status}
        </span>
      </div>
      <div class="text-xs text-slate-600">Klien: <b>${p.klien || '-'}</b> | Lokasi Default: <b>${p.lokasiDefault || '-'}</b></div>
      <div class="text-[11px] font-mono text-slate-400">Kode: ${p.projectId} ${p.tglMulai ? `• Mulai: ${p.tglMulai}` : ''}</div>
    </button>
  `).join('');

  listEl.querySelectorAll('.proj-pick-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const chosenId = btn.getAttribute('data-proj-id');
      store.selectedProjectId = chosenId;
      localStorage.setItem('isystem_mcu_project', chosenId);
      initWorkspace();
      await loadData(chosenId);
    });
  });
}

function initWorkspace() {
  document.getElementById('loginScreen').classList.add('hidden');
  document.getElementById('projectPickerScreen').classList.add('hidden');
  document.getElementById('mainApp').classList.remove('hidden');
  document.getElementById('badgeRole').textContent = store.currentUser.role;

  // Isi dropdown switcher proyek di header
  const projSelect = document.getElementById('headerProjectSelect');
  const projs = store.availableProjects.length > 0
    ? store.availableProjects
    : [{ projectId: store.selectedProjectId, namaProject: store.selectedProjectId }];

  projSelect.innerHTML = projs.map(p =>
    `<option value="${p.projectId}">${p.namaProject} (${p.projectId})</option>`
  ).join('');
  projSelect.value = store.selectedProjectId;
  projSelect.disabled = projs.length <= 1;

  const allowedMenus = ROLE_MENUS[store.currentUser.role] || ROLE_MENUS.PETUGAS;
  const navContainer = document.getElementById('bottomNavContainer');
  navContainer.innerHTML = allowedMenus.map(m => `
    <button type="button" data-tab="${m.id}" id="nav-${m.id}" class="nav-btn flex-1 py-2.5 text-center truncate px-1">
      ${m.label}
    </button>
  `).join('');

  navContainer.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab')));
  });

  if (navContainer.parentElement) {
    navContainer.parentElement.classList.toggle('hidden', allowedMenus.length <= 1);
  }

  if (store.currentUser.role === 'QC') {
    scanPage.configureRoleMode('qc');
  } else if (store.currentUser.role === 'REG') {
    scanPage.configureRoleMode('reg');
  }

  switchTab(allowedMenus[0].id);
}

export function switchTab(tabId) {
  hideAlert();
  store.activeTab = tabId;
  document.querySelectorAll('.tab-panel').forEach(el => el.classList.add('hidden'));
  const target = document.getElementById(`tab-${tabId}`);
  if (target) target.classList.remove('hidden');

  document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('text-blue-600', 'border-t-2', 'border-blue-600'));
  const navBtn = document.getElementById(`nav-${tabId}`);
  if (navBtn) navBtn.classList.add('text-blue-600', 'border-t-2', 'border-blue-600');
}

function renderAll() {
  const { appState, currentUser } = store;
  if (!appState || !currentUser) return;

  // Sinkronkan daftar proyek jika admin baru menambah proyek
  if (Array.isArray(appState.projects) && appState.projects.length > 0) {
    const allowedRaw = String(currentUser.allowedProjects || 'ALL').toUpperCase();
    store.availableProjects = (allowedRaw === 'ALL' || currentUser.role === 'ADMIN')
      ? appState.projects
      : appState.projects.filter(p => allowedRaw.split(',').map(s => s.trim()).includes(p.projectId));

    const projSelect = document.getElementById('headerProjectSelect');
    projSelect.innerHTML = store.availableProjects.map(p =>
      `<option value="${p.projectId}">${p.namaProject} (${p.projectId})</option>`
    ).join('');
    projSelect.value = store.selectedProjectId;
    projSelect.disabled = store.availableProjects.length <= 1;
  }

  document.getElementById('headerUserInfo').textContent = `${currentUser.nama} | ${appState.today}`;
  document.getElementById('statReg').textContent = appState.stats.totalScanReg;
  document.getElementById('statBelumMCU').textContent = appState.stats.totalBelumMCU;
  document.getElementById('statQCBelum').textContent = appState.stats.totalQCBelumKembali;
  document.getElementById('statQCHariIni').textContent = appState.stats.totalQCHariIni;

  const pkgSelect = document.getElementById('newPaket');
  const pkgs = appState.config.packages || [{ paket: 'A' }];
  pkgSelect.innerHTML = pkgs.map(p => `<option value="${p.paket}">${p.paket}</option>`).join('');

  // Render seluruh modul halaman
  scanPage.render();
  sudahRegPage.render();
  sudahQcPage.render();
  pemfisPage.render();
  posSampelPage.render();
  monitoringPage.render();
  rekapPage.render();
  adminConfigPage.render();
}

export function openNewParticipantModal(prefillRaw = '') {
  document.getElementById('modalNewParticipant').classList.replace('hidden', 'flex');
  const defLoc = store.appState?.currentProject?.lokasiDefault || '';
  if (defLoc) document.getElementById('newLokasi').value = defLoc;

  if (prefillRaw) {
    if (/^\d+$/.test(prefillRaw)) {
      document.getElementById('newNIK').value = prefillRaw;
      document.getElementById('newNama').value = '';
    } else {
      document.getElementById('newNama').value = prefillRaw.toUpperCase();
      document.getElementById('newNIK').value = '';
    }
  }
}

function closeNewParticipantModal() {
  document.getElementById('modalNewParticipant').classList.replace('flex', 'hidden');
}

async function submitNewParticipant(e) {
  e.preventDefault();
  closeNewParticipantModal();
  showAlert('Menyimpan peserta baru ke DataKary & ScanREG...', 'bg-slate-200 text-slate-800');
  const res = await postGAS({
    action: 'addNewParticipantAndScan',
    nik: document.getElementById('newNIK').value.trim(),
    nama: document.getElementById('newNama').value.trim().toUpperCase(),
    jk: document.getElementById('newJK').value,
    tglLahir: document.getElementById('newTglLahir').value,
    paket: document.getElementById('newPaket').value,
    lokasi: document.getElementById('newLokasi').value.trim().toUpperCase(),
    departement: document.getElementById('newDept').value.trim().toUpperCase(),
    noReg: document.getElementById('newNoReg').value.trim().toUpperCase(),
    statusMCU: document.getElementById('newStatusMCU').value,
    keteranganMCU: document.getElementById('newKeterangan').value.trim(),
    petugas: store.currentUser.nama
  });
  if (res.status === 'success') {
    e.target.reset();
    scanPage.resetFormAfterSuccess();
  }
}

function logout() {
  localStorage.removeItem('isystem_mcu_user');
  localStorage.removeItem('isystem_mcu_projects');
  localStorage.removeItem('isystem_mcu_project');
  location.reload();
}