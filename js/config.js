export const GAS_URL = 'https://script.google.com/macros/s/AKfycbxHllrhgvUCPnsIQ86OGVQbfgYIxPl4bmujFlCfYRQGIShevCX8U6dslmbb9iEAT0lacQ/exec';

export const ROLE_MENUS = {
  ADMIN: [
    { id: 'scan', label: 'Scan' },
    { id: 'sudah-reg', label: 'Sudah REG' },
    { id: 'sudah-qc', label: 'Sudah QC' },
    { id: 'pemfis', label: 'Pemfis' },
    { id: 'pos-sampel', label: 'Pos Sampel' },
    { id: 'belum-mcu', label: 'Belum MCU' },
    { id: 'qc-belum', label: 'QC Blm Kembali' },
    { id: 'rekap', label: 'Rekap Harian' },
    { id: 'config', label: 'Config' }
  ],
  KLINIK: [
    { id: 'sudah-reg', label: 'Sudah REG (Klinik)' }
  ],
  PETUGAS: [
    { id: 'scan', label: 'Scan REG/QC' },
    { id: 'sudah-reg', label: 'Sudah REG' },
    { id: 'sudah-qc', label: 'Sudah QC' },
    { id: 'belum-mcu', label: 'Belum MCU' },
    { id: 'qc-belum', label: 'QC Blm Kembali' },
    { id: 'rekap', label: 'Rekap Harian' }
  ],
  REG: [
    { id: 'scan', label: 'ScanREG' },
    { id: 'sudah-reg', label: 'Sudah REG' },
    { id: 'sudah-qc', label: 'Sudah QC' },
    { id: 'belum-mcu', label: 'Belum MCU' },
    { id: 'rekap', label: 'Rekap Harian' }
  ],
  DOKTER: [
    { id: 'pemfis', label: 'Pemfis Dokter' },
    { id: 'sudah-reg', label: 'Sudah REG' },
    { id: 'rekap', label: 'Rekap Harian' }
  ],
  POS_SAMPEL: [
    { id: 'pos-sampel', label: 'Input Pos Sampel' },
    { id: 'sudah-reg', label: 'Sudah REG' },
    { id: 'rekap', label: 'Rekap Harian' }
  ],
  QC: [
    { id: 'scan', label: 'Scan QC' },
    { id: 'sudah-reg', label: 'Sudah REG' },
    { id: 'sudah-qc', label: 'Sudah QC' },
    { id: 'qc-belum', label: 'QC Blm Kembali' },
    { id: 'rekap', label: 'Rekap Harian' }
  ]
};

export const store = {
  currentUser: null,
  availableProjects: [],
  selectedProjectId: 'DEFAULT',
  appState: null,
  activeTab: 'scan',
  onStateUpdated: null
};
