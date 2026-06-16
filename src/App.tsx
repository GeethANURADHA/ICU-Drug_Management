import React, { useState, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { 
  Activity, 
  Users, 
  Pill, 
  ShoppingCart, 
  FileText, 
  Database, 
  ShieldAlert, 
  FileSpreadsheet, 
  Printer, 
  LogOut, 
  Sun, 
  Moon, 
  Search, 
  Plus, 
  Edit, 
  Trash2, 
  History, 
  CheckCircle, 
  AlertCircle, 
  ChevronLeft,
  ChevronRight,
  Shield,
  Upload,
  Calendar,
  Layers
} from 'lucide-react';

// TypeScript interfaces for Electron IPC
declare global {
  interface Window {
    ipcRenderer: {
      on: (channel: string, listener: (...args: any[]) => void) => void;
      off: (channel: string, listener: (...args: any[]) => void) => void;
      send: (channel: string, ...args: any[]) => void;
      invoke: (channel: string, ...args: any[]) => Promise<any>;
    };
  }
}

// Data models
interface User {
  id: number;
  username: string;
  role: 'admin' | 'super_admin';
  created_at?: string;
}

interface Patient {
  id: string;
  name: string;
  age: number;
  gender: string;
  bed_number: string;
  admission_date: string;
  consultant_doctor: string;
  diagnosis: string;
  status: 'Active' | 'Discharged';
}

interface Drug {
  id: string;
  name: string;
  category: string;
  batch_number: string;
  expiry_date: string;
  unit_type: 'Vial' | 'Ampoule' | 'Tablet' | 'Bottle' | 'Syringe';
  current_stock: number;
  min_stock: number;
  supplier: string;
}

// Removed unused DrugIssue interface

interface AuditLog {
  id: number;
  username: string;
  action: string;
  details: string;
  timestamp: string;
}

export default function App() {
  // Session & UI Navigation State
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  
  // Dashboard & Alerts data
  const [stats, setStats] = useState<any>({
    totalPatients: 0,
    activePatients: 0,
    totalDrugs: 0,
    availableStock: 0,
    issuedToday: 0,
    lowStockCount: 0,
    expiringCount: 0,
    dailyUsage: [],
    weeklyUsage: [],
    mostUsed: [],
    stockTrends: []
  });
  
  // Global Notification Banner State
  const [notification, setNotification] = useState<{ type: 'success' | 'error' | 'warning'; text: string } | null>(null);

  // Common Dialog / Modal States
  const [confirmDelete, setConfirmDelete] = useState<{ show: boolean; title: string; text: string; onConfirm: () => void } | null>(null);

  // Load configuration on mount
  useEffect(() => {
    // Check initial dark mode from body class
    const isDark = document.body.classList.contains('dark-theme');
    setTheme(isDark ? 'dark' : 'light');
    
    // Check local storage for session
    const storedUser = localStorage.getItem('icu_session');
    if (storedUser) {
      try {
        setCurrentUser(JSON.parse(storedUser));
      } catch (e) {
        localStorage.removeItem('icu_session');
      }
    }
  }, []);

  // Sync dashboard counters whenever tab changes or a transaction happens
  useEffect(() => {
    if (currentUser) {
      loadDashboardStats();
    }
  }, [currentUser, activeTab]);

  const showNotification = (type: 'success' | 'error' | 'warning', text: string) => {
    setNotification({ type, text });
    setTimeout(() => setNotification(null), 5000);
  };

  const toggleTheme = () => {
    if (theme === 'light') {
      document.body.classList.add('dark-theme');
      setTheme('dark');
    } else {
      document.body.classList.remove('dark-theme');
      setTheme('light');
    }
  };

  const loadDashboardStats = async () => {
    try {
      const res = await window.ipcRenderer.invoke('db-action', { action: 'dashboard-stats', payload: {} });
      if (res) {
        setStats(res);
      }
    } catch (err) {
      console.error('Failed to load dashboard metrics', err);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('icu_session');
    setCurrentUser(null);
    showNotification('success', 'Logged out successfully');
  };

  // ------------------------- LOGIN MODULE -------------------------
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const executeLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    if (!loginUsername || !loginPassword) {
      setLoginError('Both username and password are required.');
      return;
    }

    try {
      const res = await window.ipcRenderer.invoke('db-action', { 
        action: 'login', 
        payload: { username: loginUsername, password: loginPassword } 
      });
      if (res && res.success) {
        setCurrentUser(res.user);
        localStorage.setItem('icu_session', JSON.stringify(res.user));
        setLoginUsername('');
        setLoginPassword('');
        showNotification('success', 'Access granted. Welcome back!');
      } else {
        setLoginError(res.message || 'Invalid credentials');
      }
    } catch (err) {
      setLoginError('Local service failure. Verify database connection.');
    }
  };

  if (!currentUser) {
    return (
      <div className="login-container">
        <div className="card login-card">
          <div className="login-header">
            <div className="login-brand">
              <Activity size={32} className="btn-primary" style={{ padding: '4px', borderRadius: '8px', color: 'white' }} />
              <div className="login-brand-logo">ICU <span>Drugs</span></div>
            </div>
            <h2 className="login-title">Staff Portal</h2>
            <p className="login-subtitle">ICU Drug Inventory & Patient Management</p>
          </div>
          
          <form className="login-form" onSubmit={executeLogin}>
            {loginError && (
              <div className="alert-banner alert-banner-danger" style={{ padding: '8px 12px', fontSize: '13px' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><AlertCircle size={16} />{loginError}</span>
              </div>
            )}
            <div className="form-group">
              <label>Username</label>
              <input 
                type="text" 
                placeholder="Enter username" 
                value={loginUsername} 
                onChange={(e) => setLoginUsername(e.target.value)} 
                required
              />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input 
                type="password" 
                placeholder="Enter password" 
                value={loginPassword} 
                onChange={(e) => setLoginPassword(e.target.value)} 
                required
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ marginTop: '10px' }}>
              Secure Login
            </button>
          </form>

<div
  style={{
    marginTop: '20px',
    textAlign: 'center',
    fontSize: '12px',
    color: 'var(--text-secondary)',
  }}
>
  Admin Privileged Mode
  <br />
  Powered by{' '}
  <a
    href="https://geethanuradha.github.io/"
    target="_blank"
    rel="noopener noreferrer"
    style={{
      color: 'var(--primary-color)',
      textDecoration: 'none',
      fontWeight: 'bold',
    }}
  >
    Anusys
  </a>
</div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* Sidebar Navigation */}
      <div className="sidebar no-print">
        <div className="sidebar-header">
          <Activity size={24} style={{ color: 'var(--primary)' }} />
          <div className="sidebar-logo">ICU <span>DrugManager</span></div>
        </div>

        <ul className="sidebar-menu">
          <li 
            className={`sidebar-item ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            <Layers size={18} />
            Dashboard
          </li>
          <li 
            className={`sidebar-item ${activeTab === 'patients' ? 'active' : ''}`}
            onClick={() => setActiveTab('patients')}
          >
            <Users size={18} />
            Patients
          </li>
          <li 
            className={`sidebar-item ${activeTab === 'drugs' ? 'active' : ''}`}
            onClick={() => setActiveTab('drugs')}
          >
            <Pill size={18} />
            Drug Store
          </li>
          <li 
            className={`sidebar-item ${activeTab === 'issuing' ? 'active' : ''}`}
            onClick={() => setActiveTab('issuing')}
          >
            <ShoppingCart size={18} />
            Drug Issuing
          </li>
          <li 
            className={`sidebar-item ${activeTab === 'reports' ? 'active' : ''}`}
            onClick={() => setActiveTab('reports')}
          >
            <FileText size={18} />
            Reports System
          </li>
          <li 
            className={`sidebar-item ${activeTab === 'audit-logs' ? 'active' : ''}`}
            onClick={() => setActiveTab('audit-logs')}
          >
            <History size={18} />
            Audit Logs
          </li>
          {(currentUser.role === 'admin' || currentUser.role === 'super_admin') && (
            <li 
              className={`sidebar-item ${activeTab === 'backup-import' ? 'active' : ''}`}
              onClick={() => setActiveTab('backup-import')}
            >
              <Database size={18} />
              Backup & CSV
            </li>
          )}
          {currentUser.role === 'super_admin' && (
            <li 
              className={`sidebar-item ${activeTab === 'admins' ? 'active' : ''}`}
              onClick={() => setActiveTab('admins')}
            >
              <Shield size={18} />
              Manage Admins
            </li>
          )}
        </ul>

        <div className="sidebar-footer">
          <div className="user-profile">
            <div className="user-avatar">
              {currentUser.username.substring(0,2).toUpperCase()}
            </div>
            <div className="user-info" style={{ flex: 1 }}>
              <span className="username">{currentUser.username}</span>
              <span className="user-role">{currentUser.role === 'super_admin' ? 'Super Admin' : 'Admin'}</span>
            </div>
            <button className="btn-icon" title="Log out" onClick={handleLogout}>
              <LogOut size={16} style={{ color: '#f87171' }} />
            </button>
          </div>
        </div>
      </div>

      {/* Main Panel */}
      <div className="main-content">
        <header className="app-header no-print">
          <h1 className="header-title" style={{ textTransform: 'capitalize', margin: 0, fontSize: '20px', letterSpacing: 'normal' }}>
            {activeTab.replace('-', ' ')}
          </h1>
          <div className="header-actions">
            {stats.lowStockCount > 0 && (
              <div 
                className="badge badge-warning" 
                style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                onClick={() => setActiveTab('drugs')}
              >
                <ShieldAlert size={14} />
                {stats.lowStockCount} Low Stock
              </div>
            )}
            
            <button className="btn-icon" onClick={toggleTheme}>
              {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 500 }}>
              {new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
            </div>
          </div>
        </header>

        {/* Global Alert Notification Banner */}
        {notification && (
          <div style={{ padding: '0 32px', marginTop: '16px' }} className="no-print">
            <div className={`alert-banner alert-banner-${notification.type === 'success' ? 'warning' : notification.type}`}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {notification.type === 'success' ? <CheckCircle size={18} style={{ color: 'var(--success)' }} /> : <AlertCircle size={18} />}
                {notification.text}
              </span>
              <button 
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', fontWeight: 'bold' }} 
                onClick={() => setNotification(null)}
              >
                ×
              </button>
            </div>
          </div>
        )}

        <div className="page-container">
          {activeTab === 'dashboard' && (
            <DashboardView stats={stats} setActiveTab={setActiveTab} />
          )}
          {activeTab === 'patients' && (
            <PatientsView currentUser={currentUser} showNotification={showNotification} setConfirmDelete={setConfirmDelete} />
          )}
          {activeTab === 'drugs' && (
            <DrugsView currentUser={currentUser} showNotification={showNotification} setConfirmDelete={setConfirmDelete} loadDashboardStats={loadDashboardStats} />
          )}
          {activeTab === 'issuing' && (
            <IssuingView currentUser={currentUser} showNotification={showNotification} loadDashboardStats={loadDashboardStats} />
          )}
          {activeTab === 'reports' && (
            <ReportsView currentUser={currentUser} showNotification={showNotification} />
          )}
          {activeTab === 'audit-logs' && (
            <AuditLogsView />
          )}
          {activeTab === 'backup-import' && (
            <BackupImportView currentUser={currentUser} showNotification={showNotification} loadDashboardStats={loadDashboardStats} />
          )}
          {activeTab === 'admins' && currentUser.role === 'super_admin' && (
            <AdminsView currentUser={currentUser} showNotification={showNotification} setConfirmDelete={setConfirmDelete} />
          )}
        </div>
      </div>

      {/* Confirmation Dialog Modal */}
      {confirmDelete && confirmDelete.show && (
        <div className="modal-overlay no-print">
          <div className="modal-content" style={{ maxWidth: '400px' }}>
            <div className="modal-header">
              <h3 className="modal-title">{confirmDelete.title}</h3>
            </div>
            <div className="modal-body">
              <p style={{ color: 'var(--text-secondary)' }}>{confirmDelete.text}</p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary btn-sm" onClick={() => setConfirmDelete(null)}>
                Cancel
              </button>
              <button 
                className="btn btn-danger btn-sm" 
                onClick={() => {
                  confirmDelete.onConfirm();
                  setConfirmDelete(null);
                }}
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ------------------------- VIEW COMPONENT: DASHBOARD -------------------------
function DashboardView({ stats, setActiveTab }: { stats: any; setActiveTab: (t: string) => void }) {
  // Safe helper to construct custom SVG charts safely
  const dailyData = stats.dailyUsage || [];
  const mostUsedData = stats.mostUsed || [];

  // Line chart coordinates calculator
  const lineChartWidth = 460;
  const lineChartHeight = 200;
  const padding = 30;
  const maxVal = Math.max(...dailyData.map((d: any) => d.total), 5);

  const getPoints = () => {
    if (dailyData.length === 0) return '';
    return dailyData.map((d: any, i: number) => {
      const x = padding + (i / (dailyData.length - 1 || 1)) * (lineChartWidth - padding * 2);
      const y = lineChartHeight - padding - (d.total / maxVal) * (lineChartHeight - padding * 2);
      return `${x},${y}`;
    }).join(' ');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Metrics Row */}
      <div className="stats-grid">
        <div className="card stat-card stat-teal" style={{ cursor: 'pointer' }} onClick={() => setActiveTab('patients')}>
          <div className="stat-info">
            <span className="stat-value">{stats.activePatients} <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-secondary)' }}>/ {stats.totalPatients}</span></span>
            <span className="stat-label">Active Patients</span>
          </div>
          <div className="stat-icon-box">
            <Users size={24} />
          </div>
        </div>

        <div className="card stat-card stat-blue" style={{ cursor: 'pointer' }} onClick={() => setActiveTab('drugs')}>
          <div className="stat-info">
            <span className="stat-value">{stats.totalDrugs}</span>
            <span className="stat-label">Total Unique Drugs</span>
          </div>
          <div className="stat-icon-box">
            <Pill size={24} />
          </div>
        </div>

        <div className="card stat-card stat-green">
          <div className="stat-info">
            <span className="stat-value">{stats.availableStock}</span>
            <span className="stat-label">Total Drug Stock</span>
          </div>
          <div className="stat-icon-box">
            <Layers size={24} />
          </div>
        </div>

        <div className="card stat-card stat-amber" style={{ cursor: 'pointer' }} onClick={() => setActiveTab('drugs')}>
          <div className="stat-info">
            <span className="stat-value" style={{ color: stats.lowStockCount > 0 ? 'var(--warning-text)' : 'inherit' }}>{stats.lowStockCount}</span>
            <span className="stat-label">Low Stock Warnings</span>
          </div>
          <div className="stat-icon-box">
            <ShieldAlert size={24} />
          </div>
        </div>

        <div className="card stat-card stat-red" style={{ cursor: 'pointer' }} onClick={() => setActiveTab('drugs')}>
          <div className="stat-info">
            <span className="stat-value" style={{ color: stats.expiringCount > 0 ? 'var(--danger-text)' : 'inherit' }}>{stats.expiringCount}</span>
            <span className="stat-label">Drugs Expiring (90d)</span>
          </div>
          <div className="stat-icon-box">
            <Calendar size={24} />
          </div>
        </div>
      </div>

      {/* Warning/Alert banners */}
      {(stats.lowStockCount > 0 || stats.expiringCount > 0) && (
        <div className="card" style={{ borderLeft: '4px solid var(--danger)', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <h4 style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--danger-text)', margin: 0 }}><ShieldAlert size={18} /> ICU Pharmacy Operations Alerts</h4>
          <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-secondary)' }}>
            There are current inventory issues requiring restocking or batch rotation:
            {stats.lowStockCount > 0 && ` • ${stats.lowStockCount} items have reached or fallen below minimum stock thresholds.`}
            {stats.expiringCount > 0 && ` • ${stats.expiringCount} drug batches are expiring in the next 90 days.`}
          </p>
        </div>
      )}

      {/* SVG Charts section */}
      <div className="charts-grid">
        {/* Usage Trend Line Chart */}
        <div className="card chart-card">
          <h3 className="chart-title">Daily Drug Issue Trend (Last 7 Days)</h3>
          <div className="chart-container">
            {dailyData.length === 0 ? (
              <div style={{ color: 'var(--text-muted)' }}>No drug issuance data for this period.</div>
            ) : (
              <svg width="100%" height="220" viewBox={`0 0 ${lineChartWidth} ${lineChartHeight}`} style={{ overflow: 'visible' }}>
                <defs>
                  <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.25"/>
                    <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.0"/>
                  </linearGradient>
                </defs>
                {/* Horizontal grid lines */}
                {[0, 0.25, 0.5, 0.75, 1].map((ratio, index) => {
                  const y = padding + ratio * (lineChartHeight - padding * 2);
                  const val = Math.round(maxVal - ratio * maxVal);
                  return (
                    <g key={index}>
                      <line x1={padding} y1={y} x2={lineChartWidth - padding} y2={y} stroke="var(--border-color)" strokeWidth="1" strokeDasharray="3,3" />
                      <text x={padding - 8} y={y + 4} fill="var(--text-secondary)" fontSize="10" textAnchor="end">{val}</text>
                    </g>
                  );
                })}
                {/* Dates labels on X axis */}
                {dailyData.map((d: any, i: number) => {
                  const x = padding + (i / (dailyData.length - 1 || 1)) * (lineChartWidth - padding * 2);
                  const splitDate = d.date.split('-');
                  const label = `${splitDate[1]}/${splitDate[2]}`;
                  return (
                    <text key={i} x={x} y={lineChartHeight - 10} fill="var(--text-secondary)" fontSize="9" textAnchor="middle">{label}</text>
                  );
                })}
                {/* Gradient area */}
                {dailyData.length > 0 && (
                  <path
                    d={`M ${padding} ${lineChartHeight - padding} 
                        L ${getPoints()} 
                        L ${padding + (dailyData.length - 1) * ((lineChartWidth - padding * 2) / (dailyData.length - 1 || 1))} ${lineChartHeight - padding} Z`}
                    fill="url(#chartGrad)"
                  />
                )}
                {/* Line */}
                <polyline
                  fill="none"
                  stroke="var(--primary)"
                  strokeWidth="3"
                  points={getPoints()}
                />
                {/* Data points */}
                {dailyData.map((d: any, i: number) => {
                  const x = padding + (i / (dailyData.length - 1 || 1)) * (lineChartWidth - padding * 2);
                  const y = lineChartHeight - padding - (d.total / maxVal) * (lineChartHeight - padding * 2);
                  return (
                    <circle key={i} cx={x} cy={y} r="4.5" fill="var(--bg-secondary)" stroke="var(--primary)" strokeWidth="2.5" />
                  );
                })}
              </svg>
            )}
          </div>
        </div>

        {/* Most Used Drugs Bar Chart */}
        <div className="card chart-card">
          <h3 className="chart-title">Top 5 Most Demanded Drugs</h3>
          <div className="chart-container" style={{ display: 'flex', flexDirection: 'column', gap: '14px', justifyContent: 'center', width: '100%' }}>
            {mostUsedData.length === 0 ? (
              <div style={{ color: 'var(--text-muted)' }}>No historical demand transactions recorded.</div>
            ) : (
              mostUsedData.map((item: any, index: number) => {
                const maxDemand = Math.max(...mostUsedData.map((x: any) => x.total), 1);
                const percent = (item.total / maxDemand) * 100;
                return (
                  <div key={index} style={{ width: '100%' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px', fontWeight: 500 }}>
                      <span style={{ color: 'var(--text-primary)' }}>{item.name}</span>
                      <span style={{ color: 'var(--primary)' }}>{item.total} units</span>
                    </div>
                    <div style={{ width: '100%', height: '14px', backgroundColor: 'var(--divider)', borderRadius: '6px', overflow: 'hidden' }}>
                      <div 
                        style={{ 
                          width: `${percent}%`, 
                          height: '100%', 
                          backgroundColor: 'var(--primary)', 
                          borderRadius: '6px',
                          transition: 'width 0.5s ease-out'
                        }} 
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ------------------------- VIEW COMPONENT: PATIENTS -------------------------
interface PatientsViewProps {
  currentUser: User;
  showNotification: (type: 'success' | 'error' | 'warning', text: string) => void;
  setConfirmDelete: (state: any) => void;
}

function PatientsView({ currentUser, showNotification, setConfirmDelete }: PatientsViewProps) {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Add/Edit Patient form fields
  const [modalOpen, setModalOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);

  const [patName, setPatName] = useState('');
  const [patAge, setPatAge] = useState('');
  const [patGender, setPatGender] = useState('Male');
  const [patBed, setPatBed] = useState('');
  const [patDoc, setPatDoc] = useState('');
  const [patDiagnosis, setPatDiagnosis] = useState('');
  const [patStatus, setPatStatus] = useState<'Active' | 'Discharged'>('Active');
  
  // Patient History view
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyPatient, setHistoryPatient] = useState<Patient | null>(null);
  const [historyList, setHistoryList] = useState<any[]>([]);

  useEffect(() => {
    loadPatients();
  }, []);

  const loadPatients = async () => {
    try {
      const list = await window.ipcRenderer.invoke('db-action', { action: 'patients-list', payload: {} });
      if (list) setPatients(list);
    } catch (e) {
      showNotification('error', 'Failed to read patients records');
    }
  };

  const openAddModal = () => {
    setEditMode(false);
    setSelectedPatientId(null);
    setPatName('');
    setPatAge('');
    setPatGender('Male');
    setPatBed('');
    setPatDoc('');
    setPatDiagnosis('');
    setPatStatus('Active');
    setModalOpen(true);
  };

  const openEditModal = (pat: Patient) => {
    setEditMode(true);
    setSelectedPatientId(pat.id);
    setPatName(pat.name);
    setPatAge(pat.age.toString());
    setPatGender(pat.gender);
    setPatBed(pat.bed_number);
    setPatDoc(pat.consultant_doctor);
    setPatDiagnosis(pat.diagnosis);
    setPatStatus(pat.status);
    setModalOpen(true);
  };

  const submitPatientForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patName || !patAge || !patBed || !patDoc || !patDiagnosis) {
      showNotification('error', 'Please fill in all mandatory fields.');
      return;
    }
    const ageNum = parseInt(patAge);
    if (isNaN(ageNum) || ageNum <= 0) {
      showNotification('error', 'Age must be a positive integer.');
      return;
    }

    const payload = {
      name: patName,
      age: ageNum,
      gender: patGender,
      bedNumber: patBed,
      admissionDate: new Date().toISOString().split('T')[0],
      consultantDoctor: patDoc,
      diagnosis: patDiagnosis,
      status: patStatus,
      user: currentUser.username
    };

    try {
      if (editMode && selectedPatientId) {
        const res = await window.ipcRenderer.invoke('db-action', { 
          action: 'patient-update', 
          payload: { ...payload, id: selectedPatientId } 
        });
        if (res && res.success) {
          showNotification('success', `Patient '${patName}' updated.`);
          setModalOpen(false);
          loadPatients();
        } else {
          showNotification('error', res.message || 'Update failed');
        }
      } else {
        const res = await window.ipcRenderer.invoke('db-action', { 
          action: 'patient-add', 
          payload 
        });
        if (res && res.success) {
          showNotification('success', `Patient record created successfully with ID: ${res.id}`);
          setModalOpen(false);
          loadPatients();
        } else {
          showNotification('error', res.message || 'Creation failed');
        }
      }
    } catch (err) {
      showNotification('error', 'Database execution failure');
    }
  };

  const executeDelete = (pat: Patient) => {
    setConfirmDelete({
      show: true,
      title: 'Delete Patient Record',
      text: `Are you sure you want to permanently delete patient '${pat.name}' (${pat.id})? This action will also delete all of their drug issue records.`,
      onConfirm: async () => {
        try {
          const res = await window.ipcRenderer.invoke('db-action', { 
            action: 'patient-delete', 
            payload: { id: pat.id, name: pat.name, user: currentUser.username } 
          });
          if (res && res.success) {
            showNotification('success', `Patient '${pat.name}' deleted.`);
            loadPatients();
          } else {
            showNotification('error', res.message || 'Failed to delete');
          }
        } catch (e) {
          showNotification('error', 'Failed to execute query');
        }
      }
    });
  };

  const viewHistory = async (pat: Patient) => {
    try {
      const res = await window.ipcRenderer.invoke('db-action', { 
        action: 'patient-history', 
        payload: { patientId: pat.id } 
      });
      setHistoryPatient(pat);
      setHistoryList(res || []);
      setHistoryOpen(true);
    } catch (e) {
      showNotification('error', 'Failed to load medication history');
    }
  };

  // Filter patients by search query
  const filteredPatients = patients.filter(pat => 
    pat.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    pat.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
    pat.bed_number.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Pagination bounds
  const totalPages = Math.ceil(filteredPatients.length / itemsPerPage) || 1;
  const paginatedPatients = filteredPatients.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="table-header-row">
        <div className="search-box">
          <Search size={18} className="search-icon" />
          <input 
            type="text" 
            placeholder="Search patients by ID, Name, or Bed..." 
            className="search-input" 
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>
        <button className="btn btn-primary" onClick={openAddModal}>
          <Plus size={18} />
          Register Patient
        </button>
      </div>

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Full Name</th>
              <th>Age</th>
              <th>Gender</th>
              <th>Bed Number</th>
              <th>Diagnosis</th>
              <th>Consultant</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {paginatedPatients.length === 0 ? (
              <tr>
                <td colSpan={9} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No patients found matching search parameters.</td>
              </tr>
            ) : (
              paginatedPatients.map((pat) => (
                <tr key={pat.id}>
                  <td style={{ fontWeight: 600 }}>{pat.id}</td>
                  <td>{pat.name}</td>
                  <td>{pat.age} yrs</td>
                  <td>{pat.gender}</td>
                  <td style={{ fontWeight: 500, color: 'var(--primary)' }}>{pat.bed_number}</td>
                  <td style={{ maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={pat.diagnosis}>
                    {pat.diagnosis}
                  </td>
                  <td>{pat.consultant_doctor}</td>
                  <td>
                    <span className={`badge badge-${pat.status === 'Active' ? 'success' : 'danger'}`}>
                      {pat.status}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: '4px', justifyContent: 'flex-end' }}>
                      <button className="btn-icon" title="View issued drugs" onClick={() => viewHistory(pat)}>
                        <History size={16} style={{ color: 'var(--accent)' }} />
                      </button>
                      <button className="btn-icon" title="Edit patient profile" onClick={() => openEditModal(pat)}>
                        <Edit size={16} />
                      </button>
                      <button className="btn-icon" title="Delete patient" onClick={() => executeDelete(pat)}>
                        <Trash2 size={16} style={{ color: '#f87171' }} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination component */}
      <div className="pagination">
        <span className="pagination-info">
          Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, filteredPatients.length)} of {filteredPatients.length} patients
        </span>
        <div className="pagination-buttons">
          <button 
            className="btn btn-secondary btn-sm"
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
          >
            <ChevronLeft size={16} />
          </button>
          <button 
            className="btn btn-secondary btn-sm"
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Patient Add/Edit Form Modal */}
      {modalOpen && (
        <div className="modal-overlay no-print">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">{editMode ? 'Edit Patient Record' : 'Register New ICU Patient'}</h3>
              <button className="btn-icon" style={{ fontSize: '20px' }} onClick={() => setModalOpen(false)}>×</button>
            </div>
            <form onSubmit={submitPatientForm}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label>Patient Full Name *</label>
                    <input 
                      type="text" 
                      placeholder="e.g. John Doe"
                      value={patName}
                      onChange={(e) => setPatName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Age *</label>
                    <input 
                      type="number" 
                      placeholder="Age in years"
                      value={patAge}
                      onChange={(e) => setPatAge(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Gender *</label>
                    <select value={patGender} onChange={(e) => setPatGender(e.target.value)}>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Bed Number (ICU) *</label>
                    <input 
                      type="text" 
                      placeholder="e.g. ICU-Bed 05"
                      value={patBed}
                      onChange={(e) => setPatBed(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Consultant Physician *</label>
                    <input 
                      type="text" 
                      placeholder="Dr. Name"
                      value={patDoc}
                      onChange={(e) => setPatDoc(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Status *</label>
                    <select value={patStatus} onChange={(e) => setPatStatus(e.target.value as any)}>
                      <option value="Active">Active</option>
                      <option value="Discharged">Discharged</option>
                    </select>
                  </div>
                  <div className="form-group form-group-full">
                    <label>ICU Diagnosis / Primary Complaint *</label>
                    <textarea 
                      rows={3} 
                      placeholder="Provide diagnosis details"
                      value={patDiagnosis}
                      onChange={(e) => setPatDiagnosis(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editMode ? 'Save Changes' : 'Register Patient'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Medication History Log Modal */}
      {historyOpen && historyPatient && (
        <div className="modal-overlay no-print">
          <div className="modal-content" style={{ maxWidth: '750px' }}>
            <div className="modal-header">
              <div>
                <h3 className="modal-title">Patient Medication Ledger</h3>
                <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-secondary)' }}>
                  Name: {historyPatient.name} • ID: {historyPatient.id} • Bed: {historyPatient.bed_number}
                </p>
              </div>
              <button className="btn-icon" style={{ fontSize: '20px' }} onClick={() => setHistoryOpen(false)}>×</button>
            </div>
            <div className="modal-body" style={{ maxHeight: '400px' }}>
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Transaction ID</th>
                      <th>Drug Name</th>
                      <th>Qty Issued</th>
                      <th>Unit Type</th>
                      <th>Date & Time</th>
                      <th>Issued By</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historyList.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No drug issues tracked for this patient.</td>
                      </tr>
                    ) : (
                      historyList.map((log) => (
                        <tr key={log.id}>
                          <td>#{log.id}</td>
                          <td style={{ fontWeight: 600 }}>{log.drug_name}</td>
                          <td>{log.quantity}</td>
                          <td><span className="badge badge-primary">{log.unit_type}</span></td>
                          <td>{log.issued_at}</td>
                          <td>{log.issued_by}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setHistoryOpen(false)}>
                Close Window
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ------------------------- VIEW COMPONENT: DRUG STORE -------------------------
interface DrugsViewProps {
  currentUser: User;
  showNotification: (type: 'success' | 'error' | 'warning', text: string) => void;
  setConfirmDelete: (state: any) => void;
  loadDashboardStats: () => void;
}

function DrugsView({ currentUser, showNotification, setConfirmDelete, loadDashboardStats }: DrugsViewProps) {
  const [drugs, setDrugs] = useState<Drug[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Add/Edit Drug form fields
  const [modalOpen, setModalOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [selectedDrugId, setSelectedDrugId] = useState<string | null>(null);

  const [drgName, setDrgName] = useState('');
  const [drgCategory, setDrgCategory] = useState('');
  const [drgBatch, setDrgBatch] = useState('');
  const [drgExpiry, setDrgExpiry] = useState('');
  const [drgUnit, setDrgUnit] = useState<'Vial' | 'Ampoule' | 'Tablet' | 'Bottle' | 'Syringe'>('Vial');
  const [drgStock, setDrgStock] = useState('');
  const [drgMin, setDrgMin] = useState('');
  const [drgSupplier, setDrgSupplier] = useState('');

  useEffect(() => {
    loadDrugs();
  }, []);

  const loadDrugs = async () => {
    try {
      const list = await window.ipcRenderer.invoke('db-action', { action: 'drugs-list', payload: {} });
      if (list) setDrugs(list);
    } catch (e) {
      showNotification('error', 'Failed to read drug store inventory');
    }
  };

  const openAddModal = () => {
    setEditMode(false);
    setSelectedDrugId(null);
    setDrgName('');
    setDrgCategory('');
    setDrgBatch('');
    setDrgExpiry('');
    setDrgUnit('Vial');
    setDrgStock('');
    setDrgMin('');
    setDrgSupplier('');
    setModalOpen(true);
  };

  const openEditModal = (drg: Drug) => {
    setEditMode(true);
    setSelectedDrugId(drg.id);
    setDrgName(drg.name);
    setDrgCategory(drg.category);
    setDrgBatch(drg.batch_number);
    setDrgExpiry(drg.expiry_date);
    setDrgUnit(drg.unit_type);
    setDrgStock(drg.current_stock.toString());
    setDrgMin(drg.min_stock.toString());
    setDrgSupplier(drg.supplier);
    setModalOpen(true);
  };

  const submitDrugForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!drgName || !drgCategory || !drgBatch || !drgExpiry || !drgStock || !drgMin || !drgSupplier) {
      showNotification('error', 'Please fill in all mandatory fields.');
      return;
    }
    const stockNum = parseInt(drgStock);
    const minNum = parseInt(drgMin);
    if (isNaN(stockNum) || stockNum < 0 || isNaN(minNum) || minNum < 0) {
      showNotification('error', 'Stock levels must be non-negative integers.');
      return;
    }

    const payload = {
      name: drgName,
      category: drgCategory,
      batchNumber: drgBatch,
      expiryDate: drgExpiry,
      unitType: drgUnit,
      currentStock: stockNum,
      minStock: minNum,
      supplier: drgSupplier,
      user: currentUser.username
    };

    try {
      if (editMode && selectedDrugId) {
        const res = await window.ipcRenderer.invoke('db-action', { 
          action: 'drug-update', 
          payload: { ...payload, id: selectedDrugId } 
        });
        if (res && res.success) {
          showNotification('success', `Drug stock '${drgName}' updated.`);
          setModalOpen(false);
          loadDrugs();
          loadDashboardStats();
        } else {
          showNotification('error', res.message || 'Update failed');
        }
      } else {
        const res = await window.ipcRenderer.invoke('db-action', { 
          action: 'drug-add', 
          payload 
        });
        if (res && res.success) {
          showNotification('success', `Drug added to inventory. Assigned ID: ${res.id}`);
          setModalOpen(false);
          loadDrugs();
          loadDashboardStats();
        } else {
          showNotification('error', res.message || 'Insertion failed');
        }
      }
    } catch (err) {
      showNotification('error', 'Database execution failure');
    }
  };

  const executeDelete = (drg: Drug) => {
    setConfirmDelete({
      show: true,
      title: 'Remove Drug from Inventory',
      text: `Are you sure you want to delete '${drg.name}' (${drg.id})? This will wipe the stock balances and transaction ledger entries relating to this drug.`,
      onConfirm: async () => {
        try {
          const res = await window.ipcRenderer.invoke('db-action', { 
            action: 'drug-delete', 
            payload: { id: drg.id, name: drg.name, user: currentUser.username } 
          });
          if (res && res.success) {
            showNotification('success', `Drug '${drg.name}' removed.`);
            loadDrugs();
            loadDashboardStats();
          } else {
            showNotification('error', res.message || 'Failed to remove');
          }
        } catch (e) {
          showNotification('error', 'Failed to execute query');
        }
      }
    });
  };

  // Check if a drug is expiring in 90 days or less
  const checkExpiryStatus = (dateStr: string) => {
    const expiry = new Date(dateStr).getTime();
    const today = new Date().getTime();
    const ninetyDays = 90 * 24 * 60 * 60 * 1000;
    
    if (expiry <= today) return 'expired';
    if (expiry - today <= ninetyDays) return 'near';
    return 'safe';
  };

  // Filter drugs by search query
  const filteredDrugs = drugs.filter(drg => 
    drg.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    drg.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
    drg.batch_number.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalPages = Math.ceil(filteredDrugs.length / itemsPerPage) || 1;
  const paginatedDrugs = filteredDrugs.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="table-header-row">
        <div className="search-box">
          <Search size={18} className="search-icon" />
          <input 
            type="text" 
            placeholder="Search by Drug Name, Category, or Batch..." 
            className="search-input" 
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>
        <button className="btn btn-primary" onClick={openAddModal}>
          <Plus size={18} />
          Add Drug Item
        </button>
      </div>

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Drug Name</th>
              <th>Category</th>
              <th>Batch No.</th>
              <th>Expiry Date</th>
              <th>Unit Type</th>
              <th>Stock Qty</th>
              <th>Min Limit</th>
              <th>Supplier</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {paginatedDrugs.length === 0 ? (
              <tr>
                <td colSpan={10} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No drugs found matching criteria.</td>
              </tr>
            ) : (
              paginatedDrugs.map((drg) => {
                const isLow = drg.current_stock <= drg.min_stock;
                const expStatus = checkExpiryStatus(drg.expiry_date);
                
                return (
                  <tr key={drg.id}>
                    <td style={{ fontWeight: 600 }}>{drg.id}</td>
                    <td style={{ fontWeight: 600 }}>{drg.name}</td>
                    <td>{drg.category}</td>
                    <td><code style={{ fontSize: '12.5px' }}>{drg.batch_number}</code></td>
                    <td>
                      <span className={`badge badge-${
                        expStatus === 'expired' ? 'danger' : expStatus === 'near' ? 'warning' : 'success'
                      }`}>
                        {drg.expiry_date} {expStatus === 'expired' && '(Expired)'} {expStatus === 'near' && '(Expiring)'}
                      </span>
                    </td>
                    <td><span className="badge badge-primary">{drg.unit_type}</span></td>
                    <td>
                      <span className={isLow ? 'badge badge-danger' : ''} style={{ fontWeight: isLow ? 700 : 'normal' }}>
                        {drg.current_stock}
                      </span>
                    </td>
                    <td>{drg.min_stock}</td>
                    <td>{drg.supplier}</td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: '4px', justifyContent: 'flex-end' }}>
                        <button className="btn-icon" title="Edit inventory drug" onClick={() => openEditModal(drg)}>
                          <Edit size={16} />
                        </button>
                        <button className="btn-icon" title="Delete drug" onClick={() => executeDelete(drg)}>
                          <Trash2 size={16} style={{ color: '#f87171' }} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="pagination">
        <span className="pagination-info">
          Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, filteredDrugs.length)} of {filteredDrugs.length} drugs
        </span>
        <div className="pagination-buttons">
          <button 
            className="btn btn-secondary btn-sm"
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
          >
            <ChevronLeft size={16} />
          </button>
          <button 
            className="btn btn-secondary btn-sm"
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Drug Add/Edit Modal */}
      {modalOpen && (
        <div className="modal-overlay no-print">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">{editMode ? 'Edit Inventory Drug Details' : 'Add New Drug Stock'}</h3>
              <button className="btn-icon" style={{ fontSize: '20px' }} onClick={() => setModalOpen(false)}>×</button>
            </div>
            <form onSubmit={submitDrugForm}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label>Drug Generic/Brand Name *</label>
                    <input 
                      type="text" 
                      placeholder="e.g. Propofol 10mg/mL"
                      value={drgName}
                      onChange={(e) => setDrgName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Drug Category *</label>
                    <input 
                      type="text" 
                      placeholder="e.g. Sedative"
                      value={drgCategory}
                      onChange={(e) => setDrgCategory(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Batch Number *</label>
                    <input 
                      type="text" 
                      placeholder="e.g. B-XY992"
                      value={drgBatch}
                      onChange={(e) => setDrgBatch(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Expiry Date *</label>
                    <input 
                      type="date" 
                      value={drgExpiry}
                      onChange={(e) => setDrgExpiry(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Unit Type *</label>
                    <select value={drgUnit} onChange={(e) => setDrgUnit(e.target.value as any)}>
                      <option value="Vial">Vial</option>
                      <option value="Ampoule">Ampoule</option>
                      <option value="Tablet">Tablet</option>
                      <option value="Bottle">Bottle</option>
                      <option value="Syringe">Syringe</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Opening Stock Quantity *</label>
                    <input 
                      type="number" 
                      placeholder="e.g. 50"
                      value={drgStock}
                      onChange={(e) => setDrgStock(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Minimum Stock Warning Level *</label>
                    <input 
                      type="number" 
                      placeholder="e.g. 10"
                      value={drgMin}
                      onChange={(e) => setDrgMin(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Manufacturer / Supplier *</label>
                    <input 
                      type="text" 
                      placeholder="Company details"
                      value={drgSupplier}
                      onChange={(e) => setDrgSupplier(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editMode ? 'Save Details' : 'Add to Store'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// ------------------------- VIEW COMPONENT: DRUG ISSUING -------------------------
interface IssuingViewProps {
  currentUser: User;
  showNotification: (type: 'success' | 'error' | 'warning', text: string) => void;
  loadDashboardStats: () => void;
}

function IssuingView({ currentUser, showNotification, loadDashboardStats }: IssuingViewProps) {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [drugs, setDrugs] = useState<Drug[]>([]);
  const [recentIssues, setRecentIssues] = useState<any[]>([]);

  // Selection Inputs & Autocompletes
  const [patientQuery, setPatientQuery] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [showPatientDropdown, setShowPatientDropdown] = useState(false);

  const [drugQuery, setDrugQuery] = useState('');
  const [selectedDrug, setSelectedDrug] = useState<Drug | null>(null);
  const [showDrugDropdown, setShowDrugDropdown] = useState(false);

  const [issueQty, setIssueQty] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadPatientsAndDrugs();
    loadRecentIssues();
  }, []);

  const loadPatientsAndDrugs = async () => {
    try {
      const pList = await window.ipcRenderer.invoke('db-action', { action: 'patients-list', payload: {} });
      const dList = await window.ipcRenderer.invoke('db-action', { action: 'drugs-list', payload: {} });
      if (pList) setPatients(pList.filter((p: Patient) => p.status === 'Active'));
      // Show only drugs that currently have stock > 0
      if (dList) setDrugs(dList);
    } catch (e) {
      showNotification('error', 'Initialization error reading patient or drug tables');
    }
  };

  const loadRecentIssues = async () => {
    try {
      // Just fetch daily report data for today as "recent issues"
      const today = new Date().toISOString().split('T')[0];
      const res = await window.ipcRenderer.invoke('db-action', { action: 'report-daily', payload: { date: today } });
      if (res) setRecentIssues(res);
    } catch (e) {
      console.error(e);
    }
  };

  const executeDrugIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatient) {
      showNotification('error', 'A registered active ICU patient must be selected.');
      return;
    }
    if (!selectedDrug) {
      showNotification('error', 'A drug from pharmacy inventory must be selected.');
      return;
    }
    const qty = parseInt(issueQty);
    if (isNaN(qty) || qty <= 0) {
      showNotification('error', 'Quantity issued must be a positive integer.');
      return;
    }
    if (selectedDrug.current_stock < qty) {
      showNotification('error', `Cannot issue ${qty} units. Available stock is only ${selectedDrug.current_stock} ${selectedDrug.unit_type}(s).`);
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await window.ipcRenderer.invoke('db-action', {
        action: 'drug-issue',
        payload: {
          patientId: selectedPatient.id,
          drugId: selectedDrug.id,
          quantity: qty,
          user: currentUser.username
        }
      });

      if (res && res.success) {
        showNotification('success', `Issued ${qty} unit(s) of '${selectedDrug.name}' to Patient '${selectedPatient.name}'.`);
        // Reset state
        setSelectedPatient(null);
        setPatientQuery('');
        setSelectedDrug(null);
        setDrugQuery('');
        setIssueQty('');
        // Reload tables
        loadPatientsAndDrugs();
        loadRecentIssues();
        loadDashboardStats();
      } else {
        showNotification('error', res.message || 'Transaction processing failed.');
      }
    } catch (err) {
      showNotification('error', 'IPC database connection error.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filter lists based on input queries
  const filteredPatients = patients.filter(p => 
    p.name.toLowerCase().includes(patientQuery.toLowerCase()) || 
    p.id.toLowerCase().includes(patientQuery.toLowerCase()) ||
    p.bed_number.toLowerCase().includes(patientQuery.toLowerCase())
  );

  const filteredDrugs = drugs.filter(d => 
    d.name.toLowerCase().includes(drugQuery.toLowerCase()) || 
    d.id.toLowerCase().includes(drugQuery.toLowerCase()) ||
    d.batch_number.toLowerCase().includes(drugQuery.toLowerCase())
  );

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '350px 1fr', gap: '24px' }}>
      
      {/* Transaction Form Card */}
      <div className="card" style={{ height: 'fit-content' }}>
        <h3 style={{ marginBottom: '16px', fontSize: '16px', fontWeight: 600 }}>Create Issuance Voucher</h3>
        <form onSubmit={executeDrugIssue} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          
          {/* Patient Autocomplete Input */}
          <div className="form-group autocomplete-wrapper">
            <label>Select Active Patient *</label>
            <input 
              type="text" 
              placeholder="Type Patient Name, Bed, or ID..."
              value={patientQuery}
              onChange={(e) => {
                setPatientQuery(e.target.value);
                setSelectedPatient(null);
                setShowPatientDropdown(true);
              }}
              onFocus={() => setShowPatientDropdown(true)}
              onBlur={() => setTimeout(() => setShowPatientDropdown(false), 250)}
              required
            />
            {showPatientDropdown && patientQuery !== '' && (
              <ul className="suggestions-dropdown">
                {filteredPatients.slice(0, 5).map(p => (
                  <li 
                    key={p.id} 
                    className="suggestion-item"
                    onMouseDown={() => {
                      setSelectedPatient(p);
                      setPatientQuery(`${p.name} (${p.id}) - ${p.bed_number}`);
                      setShowPatientDropdown(false);
                    }}
                  >
                    <strong>{p.name}</strong> ({p.id}) <span style={{ color: 'var(--primary)' }}>{p.bed_number}</span>
                  </li>
                ))}
                {filteredPatients.length === 0 && (
                  <li className="suggestion-item" style={{ color: 'var(--text-muted)' }}>No active patient found.</li>
                )}
              </ul>
            )}
            {selectedPatient && (
              <div style={{ fontSize: '12px', color: 'var(--success-text)', marginTop: '4px', fontWeight: 500 }}>
                Selected: {selectedPatient.name} | Bed: {selectedPatient.bed_number}
              </div>
            )}
          </div>

          {/* Drug Autocomplete Input */}
          <div className="form-group autocomplete-wrapper">
            <label>Select Drug Batch *</label>
            <input 
              type="text" 
              placeholder="Type Generic Name or Batch..."
              value={drugQuery}
              onChange={(e) => {
                setDrugQuery(e.target.value);
                setSelectedDrug(null);
                setShowDrugDropdown(true);
              }}
              onFocus={() => setShowDrugDropdown(true)}
              onBlur={() => setTimeout(() => setShowDrugDropdown(false), 250)}
              required
            />
            {showDrugDropdown && drugQuery !== '' && (
              <ul className="suggestions-dropdown">
                {filteredDrugs.slice(0, 5).map(d => (
                  <li 
                    key={d.id} 
                    className="suggestion-item"
                    onMouseDown={() => {
                      setSelectedDrug(d);
                      setDrugQuery(`${d.name} (${d.id}) - Bal: ${d.current_stock}`);
                      setShowDrugDropdown(false);
                    }}
                  >
                    <strong>{d.name}</strong> ({d.id}) - <span style={{ color: d.current_stock <= d.min_stock ? 'red' : 'green' }}>Stock: {d.current_stock}</span>
                  </li>
                ))}
                {filteredDrugs.length === 0 && (
                  <li className="suggestion-item" style={{ color: 'var(--text-muted)' }}>No matching drug in inventory.</li>
                )}
              </ul>
            )}
            {selectedDrug && (
              <div style={{ fontSize: '12px', color: selectedDrug.current_stock <= selectedDrug.min_stock ? 'var(--danger-text)' : 'var(--primary-text)', marginTop: '4px', fontWeight: 500 }}>
                Available: {selectedDrug.current_stock} {selectedDrug.unit_type}(s) | Batch: {selectedDrug.batch_number}
              </div>
            )}
          </div>

          {/* Quantity Input */}
          <div className="form-group">
            <label>Quantity to Issue *</label>
            <input 
              type="number" 
              placeholder="e.g. 5"
              value={issueQty}
              onChange={(e) => setIssueQty(e.target.value)}
              disabled={!selectedDrug}
              required
            />
            {selectedDrug && issueQty !== '' && parseInt(issueQty) > selectedDrug.current_stock && (
              <div style={{ fontSize: '12px', color: 'var(--danger-text)', fontWeight: 500 }}>
                Stock limit exceeded! Maximum allowed is {selectedDrug.current_stock}.
              </div>
            )}
          </div>

          <button 
            type="submit" 
            className="btn btn-primary"
            disabled={isSubmitting || !selectedPatient || !selectedDrug || issueQty === '' || parseInt(issueQty) > selectedDrug.current_stock}
            style={{ marginTop: '8px' }}
          >
            {isSubmitting ? 'Issuing...' : 'Authorize Issuance'}
          </button>
        </form>
      </div>

      {/* Daily Transaction Ledger List */}
      <div className="card">
        <h3 style={{ marginBottom: '16px', fontSize: '16px', fontWeight: 600 }}>Issued Today (Transactions Ledger)</h3>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Voucher ID</th>
                <th>Patient</th>
                <th>Drug Issued</th>
                <th>Quantity</th>
                <th>Unit</th>
                <th>Timestamp</th>
                <th>Authorized By</th>
              </tr>
            </thead>
            <tbody>
              {recentIssues.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No drug issuance vouchers recorded today.</td>
                </tr>
              ) : (
                recentIssues.map((item) => (
                  <tr key={item.id}>
                    <td>#{item.id}</td>
                    <td style={{ fontWeight: 600 }}>{item.patient_name} <div style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 'normal' }}>{item.patient_id}</div></td>
                    <td style={{ fontWeight: 600 }}>{item.drug_name} <div style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: 'normal' }}>{item.drug_id}</div></td>
                    <td>{item.quantity}</td>
                    <td><span className="badge badge-primary">{item.unit_type}</span></td>
                    <td>{item.issued_at}</td>
                    <td><code>{item.issued_by}</code></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ------------------------- VIEW COMPONENT: REPORTS -------------------------
function ReportsView({ currentUser, showNotification }: { currentUser: User; showNotification: (t: 'success'|'error'|'warning', s: string) => void }) {
  const [reportType, setReportType] = useState<'daily' | 'monthly' | 'patient' | 'inventory'>('daily');
  
  // Selection filters
  const [filterDate, setFilterDate] = useState(new Date().toISOString().split('T')[0]);
  const [filterMonth, setFilterMonth] = useState(new Date().toISOString().slice(0, 7)); // YYYY-MM
  
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState('');
  
  // Output report datasets
  const [dailyData, setDailyData] = useState<any[]>([]);
  const [monthlyData, setMonthlyData] = useState<any>({ totalIssued: 0, drugsBreakdown: [] });
  const [patientData, setPatientData] = useState<any>(null);
  const [inventoryData, setInventoryData] = useState<any>({ currentStock: [], lowStock: [], expiring: [] });

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // If patient report selected, load active/all patients for dropdown selection
    loadPatients();
  }, [reportType]);

  const loadPatients = async () => {
    try {
      const list = await window.ipcRenderer.invoke('db-action', { action: 'patients-list', payload: {} });
      if (list) {
        setPatients(list);
        if (list.length > 0) setSelectedPatientId(list[0].id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const generateReport = async () => {
    setLoading(true);
    try {
      if (reportType === 'daily') {
        const data = await window.ipcRenderer.invoke('db-action', { action: 'report-daily', payload: { date: filterDate } });
        setDailyData(data || []);
      } else if (reportType === 'monthly') {
        const data = await window.ipcRenderer.invoke('db-action', { action: 'report-monthly', payload: { yearMonth: filterMonth } });
        setMonthlyData(data || { totalIssued: 0, drugsBreakdown: [] });
      } else if (reportType === 'patient') {
        if (!selectedPatientId) {
          showNotification('error', 'Select a patient from the dropdown list.');
          setLoading(false);
          return;
        }
        const data = await window.ipcRenderer.invoke('db-action', { action: 'report-patient', payload: { patientId: selectedPatientId } });
        setPatientData(data);
      } else if (reportType === 'inventory') {
        const data = await window.ipcRenderer.invoke('db-action', { action: 'report-inventory', payload: {} });
        setInventoryData(data || { currentStock: [], lowStock: [], expiring: [] });
      }
      showNotification('success', 'Report generated successfully.');
    } catch (err) {
      showNotification('error', 'Failed to generate report.');
    } finally {
      setLoading(false);
    }
  };

  // Printable layout trigger
  const executePrint = () => {
    window.print();
  };

  // XLSX Excel spreadsheet generator
  const exportToExcel = () => {
    let wsData: any[] = [];
    let title = '';

    if (reportType === 'daily') {
      title = `ICU_Daily_Report_${filterDate}`;
      wsData = dailyData.map(item => ({
        'Voucher ID': item.id,
        'Patient ID': item.patient_id,
        'Patient Name': item.patient_name,
        'Drug ID': item.drug_id,
        'Drug Name': item.drug_name,
        'Quantity Issued': item.quantity,
        'Unit': item.unit_type,
        'Timestamp': item.issued_at,
        'Issued By': item.issued_by
      }));
    } else if (reportType === 'monthly') {
      title = `ICU_Monthly_Report_${filterMonth}`;
      wsData = monthlyData.drugsBreakdown.map((item: any) => ({
        'Drug ID': item.id,
        'Drug Name': item.name,
        'Category': item.category,
        'Current Inventory': item.current_stock,
        'Unit': item.unit_type,
        'Total Quantity Issued': item.total_issued
      }));
    } else if (reportType === 'patient') {
      title = `ICU_Patient_Report_${selectedPatientId}`;
      if (!patientData) return;
      wsData = patientData.history.map((item: any) => ({
        'Voucher ID': item.id,
        'Drug ID': item.drug_id,
        'Drug Name': item.drug_name,
        'Category': item.category,
        'Quantity': item.quantity,
        'Unit': item.unit_type,
        'Date issued': item.issued_at,
        'Issued By': item.issued_by
      }));
    } else if (reportType === 'inventory') {
      title = `ICU_Inventory_Status_Report`;
      wsData = inventoryData.currentStock.map((item: any) => ({
        'Drug ID': item.id,
        'Drug Name': item.name,
        'Category': item.category,
        'Batch No.': item.batch_number,
        'Expiry Date': item.expiry_date,
        'Unit Type': item.unit_type,
        'Current Stock': item.current_stock,
        'Min Limit': item.min_stock,
        'Supplier': item.supplier
      }));
    }

    if (wsData.length === 0) {
      showNotification('warning', 'Report dataset is empty. Cannot export.');
      return;
    }

    const ws = XLSX.utils.json_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Report Data');
    XLSX.writeFile(wb, `${title}.xlsx`);
    showNotification('success', 'Excel file exported successfully.');
  };

  // CSV file exporter
  const exportToCSV = () => {
    let csvStr = '';
    let title = '';

    if (reportType === 'daily') {
      title = `Daily_Report_${filterDate}`;
      csvStr = 'Voucher ID,Patient ID,Patient Name,Drug ID,Drug Name,Quantity Issued,Unit,Timestamp,Issued By\n';
      dailyData.forEach(item => {
        csvStr += `${item.id},${item.patient_id},"${item.patient_name}",${item.drug_id},"${item.drug_name}",${item.quantity},"${item.unit_type}","${item.issued_at}","${item.issued_by}"\n`;
      });
    } else if (reportType === 'monthly') {
      title = `Monthly_Report_${filterMonth}`;
      csvStr = 'Drug ID,Drug Name,Category,Current Inventory,Unit,Total Quantity Issued\n';
      monthlyData.drugsBreakdown.forEach((item: any) => {
        csvStr += `${item.id},"${item.name}","${item.category}",${item.current_stock},"${item.unit_type}",${item.total_issued}\n`;
      });
    } else if (reportType === 'patient') {
      title = `Patient_History_${selectedPatientId}`;
      csvStr = 'Voucher ID,Drug ID,Drug Name,Category,Quantity,Unit,Date Issued,Issued By\n';
      if (patientData) {
        patientData.history.forEach((item: any) => {
          csvStr += `${item.id},${item.drug_id},"${item.drug_name}","${item.category}",${item.quantity},"${item.unit_type}","${item.issued_at}","${item.issued_by}"\n`;
        });
      }
    } else if (reportType === 'inventory') {
      title = 'Inventory_Status_Report';
      csvStr = 'Drug ID,Drug Name,Category,Batch No,Expiry Date,Unit Type,Current Stock,Min Limit,Supplier\n';
      inventoryData.currentStock.forEach((item: any) => {
        csvStr += `${item.id},"${item.name}","${item.category}",${item.batch_number},${item.expiry_date},"${item.unit_type}",${item.current_stock},${item.min_stock},"${item.supplier}"\n`;
      });
    }

    if (!csvStr) {
      showNotification('warning', 'Report dataset is empty. Cannot export.');
      return;
    }

    const blob = new Blob([csvStr], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', `${title}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showNotification('success', 'CSV file exported successfully.');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Report filter selector - HIDDEN IN PRINT MODE */}
      <div className="card no-print" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', gap: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
          <button 
            className={`btn btn-sm ${reportType === 'daily' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setReportType('daily')}
          >
            Daily Voucher Log
          </button>
          <button 
            className={`btn btn-sm ${reportType === 'monthly' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setReportType('monthly')}
          >
            Monthly Summary
          </button>
          <button 
            className={`btn btn-sm ${reportType === 'patient' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setReportType('patient')}
          >
            Patient Medications
          </button>
          <button 
            className={`btn btn-sm ${reportType === 'inventory' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setReportType('inventory')}
          >
            Inventory Status
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'flex-end', gap: '16px', flexWrap: 'wrap' }}>
          {reportType === 'daily' && (
            <div className="form-group" style={{ minWidth: '200px' }}>
              <label>Select Date</label>
              <input type="date" value={filterDate} onChange={(e) => setFilterDate(e.target.value)} />
            </div>
          )}

          {reportType === 'monthly' && (
            <div className="form-group" style={{ minWidth: '200px' }}>
              <label>Select Month</label>
              <input type="month" value={filterMonth} onChange={(e) => setFilterMonth(e.target.value)} />
            </div>
          )}

          {reportType === 'patient' && (
            <div className="form-group" style={{ minWidth: '250px' }}>
              <label>Select ICU Patient</label>
              <select value={selectedPatientId} onChange={(e) => setSelectedPatientId(e.target.value)}>
                <option value="">-- Choose Patient --</option>
                {patients.map(p => (
                  <option key={p.id} value={p.id}>{p.name} ({p.id})</option>
                ))}
              </select>
            </div>
          )}

          <button className="btn btn-primary" onClick={generateReport} disabled={loading}>
            Generate Report
          </button>
        </div>
      </div>

      {/* Action export options - HIDDEN IN PRINT */}
      <div className="no-print" style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
        <button className="btn btn-secondary" onClick={exportToCSV}>
          <Upload size={16} /> Export CSV
        </button>
        <button className="btn btn-secondary" onClick={exportToExcel}>
          <FileSpreadsheet size={16} /> Export Excel
        </button>
        <button className="btn btn-accent" onClick={executePrint}>
          <Printer size={16} /> Print Report
        </button>
      </div>

      {/* PRINT LAYOUT REPORT BANNER (VISIBLE ONLY WHEN PRINTING) */}
      <div className="print-report-header">
        <h2 style={{ fontSize: '22px', fontWeight: 'bold' }}>ICU DRUG MANAGEMENT SYSTEM</h2>
        <p style={{ fontSize: '12px', margin: '4px 0 0' }}>OFFLINE AUDIT REPORT • HOSPITAL ICU DIVISION</p>
        <p style={{ fontSize: '11px', margin: '4px 0 0', color: '#555555' }}>
          Printed on: {new Date().toLocaleString()} • Authorized Operator: {currentUser.username}
        </p>
      </div>

      {/* REPORT CONTENT BODY */}
      <div className="card">
        {/* DAILY REPORT CONTAINER */}
        {reportType === 'daily' && (
          <div>
            <h3 style={{ marginBottom: '14px', fontSize: '16px', fontWeight: 600 }}>Daily Drug Issues Ledger — {filterDate}</h3>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Voucher ID</th>
                    <th>Patient ID</th>
                    <th>Patient Name</th>
                    <th>Drug ID</th>
                    <th>Drug Name</th>
                    <th>Qty Issued</th>
                    <th>Unit Type</th>
                    <th>Timestamp</th>
                    <th>Issued By</th>
                  </tr>
                </thead>
                <tbody>
                  {dailyData.length === 0 ? (
                    <tr>
                      <td colSpan={9} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No issues recorded on this date.</td>
                    </tr>
                  ) : (
                    dailyData.map((item) => (
                      <tr key={item.id}>
                        <td>#{item.id}</td>
                        <td>{item.patient_id}</td>
                        <td style={{ fontWeight: 600 }}>{item.patient_name}</td>
                        <td>{item.drug_id}</td>
                        <td style={{ fontWeight: 600 }}>{item.drug_name}</td>
                        <td>{item.quantity}</td>
                        <td><span className="badge badge-primary">{item.unit_type}</span></td>
                        <td>{item.issued_at}</td>
                        <td><code>{item.issued_by}</code></td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* MONTHLY REPORT CONTAINER */}
        {reportType === 'monthly' && (
          <div>
            <h3 style={{ marginBottom: '14px', fontSize: '16px', fontWeight: 600 }}>Monthly Pharmacy Consumption Summary — {filterMonth}</h3>
            <div style={{ marginBottom: '16px', fontSize: '14.5px', fontWeight: 500 }}>
              Total Volume Issued: <strong style={{ color: 'var(--primary)', fontSize: '16px' }}>{monthlyData.totalIssued}</strong> units
            </div>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Drug ID</th>
                    <th>Generic / Brand Name</th>
                    <th>Category</th>
                    <th>Current Inventory Bal</th>
                    <th>Unit</th>
                    <th>Monthly Consumption</th>
                  </tr>
                </thead>
                <tbody>
                  {monthlyData.drugsBreakdown.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No drugs were issued during this month.</td>
                    </tr>
                  ) : (
                    monthlyData.drugsBreakdown.map((item: any) => (
                      <tr key={item.id}>
                        <td>{item.id}</td>
                        <td style={{ fontWeight: 600 }}>{item.name}</td>
                        <td>{item.category}</td>
                        <td>{item.current_stock}</td>
                        <td><span className="badge badge-primary">{item.unit_type}</span></td>
                        <td style={{ fontWeight: 700, color: 'var(--primary)' }}>{item.total_issued}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* PATIENT REPORT CONTAINER */}
        {reportType === 'patient' && (
          <div>
            <h3 style={{ marginBottom: '14px', fontSize: '16px', fontWeight: 600 }}>Patient Clinical Medication Record</h3>
            {patientData ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', border: '1px solid var(--border-color)', padding: '16px', borderRadius: '8px', backgroundColor: 'var(--divider)' }}>
                  <div><strong>ID:</strong> {patientData.patient.id}</div>
                  <div><strong>Name:</strong> {patientData.patient.name}</div>
                  <div><strong>Age/Gender:</strong> {patientData.patient.age} yrs / {patientData.patient.gender}</div>
                  <div><strong>Bed Number:</strong> {patientData.patient.bed_number}</div>
                  <div><strong>Consultant Doctor:</strong> {patientData.patient.consultant_doctor}</div>
                  <div><strong>Admission Date:</strong> {patientData.patient.admission_date}</div>
                  <div style={{ gridColumn: 'span 2' }}><strong>Diagnosis:</strong> {patientData.patient.diagnosis}</div>
                </div>

                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Voucher ID</th>
                        <th>Drug ID</th>
                        <th>Drug Name</th>
                        <th>Category</th>
                        <th>Qty Issued</th>
                        <th>Unit Type</th>
                        <th>Date & Time</th>
                        <th>Issued By</th>
                      </tr>
                    </thead>
                    <tbody>
                      {patientData.history.length === 0 ? (
                        <tr>
                          <td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No drug issues tracked for this patient.</td>
                        </tr>
                      ) : (
                        patientData.history.map((item: any) => (
                          <tr key={item.id}>
                            <td>#{item.id}</td>
                            <td>{item.drug_id}</td>
                            <td style={{ fontWeight: 600 }}>{item.drug_name}</td>
                            <td>{item.category}</td>
                            <td>{item.quantity}</td>
                            <td><span className="badge badge-primary">{item.unit_type}</span></td>
                            <td>{item.issued_at}</td>
                            <td>{item.issued_by}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div style={{ color: 'var(--text-muted)', textAlign: 'center' }}>Please select a patient and click Generate Report.</div>
            )}
          </div>
        )}

        {/* INVENTORY STATUS REPORT CONTAINER */}
        {reportType === 'inventory' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div>
              <h3 style={{ marginBottom: '14px', fontSize: '15px', fontWeight: 600, color: 'var(--danger-text)' }}>Critical Low Stock Warning Items</h3>
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Drug Name</th>
                      <th>Batch No.</th>
                      <th>Stock Level</th>
                      <th>Min Limit</th>
                      <th>Supplier</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inventoryData.lowStock.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No low stock alerts. Pharmacy inventory balances are optimal.</td>
                      </tr>
                    ) : (
                      inventoryData.lowStock.map((item: any) => (
                        <tr key={item.id}>
                          <td>{item.id}</td>
                          <td style={{ fontWeight: 600 }}>{item.name}</td>
                          <td><code>{item.batch_number}</code></td>
                          <td style={{ color: 'var(--danger-text)', fontWeight: 700 }}>{item.current_stock}</td>
                          <td>{item.min_stock}</td>
                          <td>{item.supplier}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <h3 style={{ marginBottom: '14px', fontSize: '15px', fontWeight: 600, color: 'var(--warning-text)' }}>Batch Expiry Warnings (90 Days)</h3>
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Drug Name</th>
                      <th>Batch No.</th>
                      <th>Expiry Date</th>
                      <th>Supplier</th>
                    </tr>
                  </thead>
                  <tbody>
                    {inventoryData.expiring.length === 0 ? (
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No expiring drug batches.</td>
                      </tr>
                    ) : (
                      inventoryData.expiring.map((item: any) => (
                        <tr key={item.id}>
                          <td>{item.id}</td>
                          <td style={{ fontWeight: 600 }}>{item.name}</td>
                          <td><code>{item.batch_number}</code></td>
                          <td style={{ color: 'var(--danger-text)', fontWeight: 700 }}>{item.expiry_date}</td>
                          <td>{item.supplier}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ------------------------- VIEW COMPONENT: AUDIT LOGS -------------------------
function AuditLogsView() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;

  useEffect(() => {
    loadAuditLogs();
  }, []);

  const loadAuditLogs = async () => {
    try {
      const res = await window.ipcRenderer.invoke('db-action', { action: 'logs-list', payload: {} });
      if (res) setLogs(res);
    } catch (e) {
      console.error(e);
    }
  };

  const filteredLogs = logs.filter(log =>
    log.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
    log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
    log.details.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalPages = Math.ceil(filteredLogs.length / itemsPerPage) || 1;
  const paginatedLogs = filteredLogs.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="table-header-row">
        <div className="search-box">
          <Search size={18} className="search-icon" />
          <input 
            type="text" 
            placeholder="Search logs by Action, Details, or Operator..." 
            className="search-input" 
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>
        <button className="btn btn-secondary btn-sm" onClick={loadAuditLogs}>Refresh Log</button>
      </div>

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Log ID</th>
              <th>Operator</th>
              <th>Action Category</th>
              <th>Log Description Details</th>
              <th>Date & Time</th>
            </tr>
          </thead>
          <tbody>
            {paginatedLogs.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No matching audit logs recorded.</td>
              </tr>
            ) : (
              paginatedLogs.map((log) => (
                <tr key={log.id}>
                  <td>#{log.id}</td>
                  <td style={{ fontWeight: 600 }}><code>{log.username}</code></td>
                  <td><span className="badge badge-primary">{log.action}</span></td>
                  <td>{log.details}</td>
                  <td>{log.timestamp}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="pagination">
        <span className="pagination-info">
          Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, filteredLogs.length)} of {filteredLogs.length} audit logs
        </span>
        <div className="pagination-buttons">
          <button 
            className="btn btn-secondary btn-sm"
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
          >
            <ChevronLeft size={16} />
          </button>
          <button 
            className="btn btn-secondary btn-sm"
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}

// ------------------------- VIEW COMPONENT: BACKUP & CSV -------------------------
interface BackupImportViewProps {
  currentUser: User;
  showNotification: (type: 'success'|'error'|'warning', text: string) => void;
  loadDashboardStats: () => void;
}

function BackupImportView({ currentUser, showNotification, loadDashboardStats }: BackupImportViewProps) {
  const [backupDir, setBackupDir] = useState<string>('');
  
  // CSV Import States
  const [patientFile, setPatientFile] = useState<File | null>(null);
  const [drugFile, setDrugFile] = useState<File | null>(null);
  const [issueFile, setIssueFile] = useState<File | null>(null);

  const [importConsoleLogs, setImportConsoleLogs] = useState<string[]>([]);
  const [importRunning, setImportRunning] = useState(false);

  useEffect(() => {
    fetchBackupPath();
  }, []);

  const fetchBackupPath = async () => {
    try {
      const res = await window.ipcRenderer.invoke('db-backup-path');
      setBackupDir(res);
    } catch (e) {
      console.error(e);
    }
  };

  const executeManualBackup = async () => {
    try {
      const res = await window.ipcRenderer.invoke('db-backup-manual', { username: currentUser.username });
      if (res && res.success) {
        showNotification('success', `Database successfully backed up to: ${res.path}`);
      } else {
        showNotification('error', res.message || 'Backup failed.');
      }
    } catch (e) {
      showNotification('error', 'IPC database connection error.');
    }
  };

  const executeManualRestore = async () => {
    try {
      const res = await window.ipcRenderer.invoke('db-restore-manual', { username: currentUser.username });
      if (res && res.success) {
        showNotification('success', `Database successfully restored. Loaded file: ${res.path}`);
        loadDashboardStats();
      } else {
        showNotification('error', res.message || 'Restore failed.');
      }
    } catch (e) {
      showNotification('error', 'IPC database connection error.');
    }
  };

  // Robust CSV String Parser
  const parseCSV = (text: string): any[] => {
    const lines = text.split(/\r?\n/);
    if (lines.length === 0) return [];
    
    // Parse header keys
    const headers = parseCSVLine(lines[0]);
    const results = [];
    
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      const values = parseCSVLine(line);
      const obj: any = {};
      headers.forEach((header, index) => {
        // Strip spaces, lowercase, and formatting
        const cleanHeader = header.trim().toLowerCase().replace(/\s+/g, '_');
        obj[cleanHeader] = values[index] !== undefined ? values[index].trim() : '';
      });
      results.push(obj);
    }
    return results;
  };

  const parseCSVLine = (line: string): string[] => {
    const result = [];
    let current = '';
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i+1] === '"') {
          current += '"';
          i++; // skip escaped quote
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        result.push(current);
        current = '';
      } else {
        current += char;
      }
    }
    result.push(current);
    return result;
  };

  const handleImport = async (type: 'patients' | 'drugs' | 'issues', file: File | null) => {
    if (!file) {
      showNotification('error', 'Please select a CSV file first.');
      return;
    }

    setImportRunning(true);
    setImportConsoleLogs([`Starting import for ${type}...`, `Reading file: ${file.name}`]);

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const text = e.target?.result as string;
        const parsedData = parseCSV(text);

        setImportConsoleLogs(prev => [...prev, `File parsed. Detected ${parsedData.length} records.`, 'Verifying and executing SQLite Transaction...']);

        let action = '';
        if (type === 'patients') action = 'import-patients';
        if (type === 'drugs') action = 'import-drugs';
        if (type === 'issues') action = 'import-issues';

        const result = await window.ipcRenderer.invoke('db-action', {
          action,
          payload: { list: parsedData, user: currentUser.username }
        });

        if (result && result.success) {
          setImportConsoleLogs(prev => [
            ...prev,
            `✓ Transaction Committed.`,
            `✓ Successfully imported: ${result.imported} record(s).`,
            `✓ Skipped duplicates: ${result.skipped || 0} record(s).`
          ]);
          showNotification('success', `CSV Import complete. Loaded ${result.imported} rows.`);
          loadDashboardStats();
        } else {
          setImportConsoleLogs(prev => [
            ...prev,
            `✖ Transaction Rolled Back.`,
            `✖ Error Details: ${result.message || 'Verification failure.'}`
          ]);
          showNotification('error', result.message || 'Import transaction aborted. Data rolled back.');
        }
      } catch (err: any) {
        setImportConsoleLogs(prev => [...prev, `✖ Parser Error: ${err.message}`]);
        showNotification('error', 'CSV parsing failed.');
      } finally {
        setImportRunning(false);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
      
      {/* DB Backup & Restore Control Panel */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: 600 }}>Database Backup & Restoration</h3>
        <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', margin: 0 }}>
          Manage local backups of the offline SQLite database file. All active patients, drug inventories, audit logs, and issued transaction history are contained within a single file.
        </p>

        <div style={{ padding: '12px 16px', border: '1px solid var(--border-color)', borderRadius: '8px', backgroundColor: 'var(--divider)' }}>
          <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)' }}>Auto-Backup Destination Path:</div>
          <code style={{ fontSize: '12px', wordBreak: 'break-all' }}>{backupDir || 'Loading path...'}</code>
        </div>

        <div style={{ display: 'flex', gap: '12px', marginTop: '10px' }}>
          <button className="btn btn-primary" onClick={executeManualBackup}>
            <Database size={16} /> Backup Now
          </button>
          <button className="btn btn-secondary" onClick={executeManualRestore}>
            <History size={16} /> Restore Backup
          </button>
        </div>
      </div>

      {/* CSV Data Importing Panel */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: 600 }}>Bulk CSV Data Import</h3>
        <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', margin: 0 }}>
          Import data from pre-existing spreadsheet records. Operations are executed inside SQL transactions to guarantee safety.
        </p>

        {/* Patients CSV Import */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label>Patients CSV</label>
          <div style={{ display: 'flex', gap: '10px' }}>
            <input type="file" accept=".csv" onChange={(e) => setPatientFile(e.target.files?.[0] || null)} style={{ flex: 1, padding: '6px' }} />
            <button className="btn btn-secondary btn-sm" onClick={() => handleImport('patients', patientFile)} disabled={importRunning}>
              Import
            </button>
          </div>
        </div>

        {/* Drugs CSV Import */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label>Drug Store Inventory CSV</label>
          <div style={{ display: 'flex', gap: '10px' }}>
            <input type="file" accept=".csv" onChange={(e) => setDrugFile(e.target.files?.[0] || null)} style={{ flex: 1, padding: '6px' }} />
            <button className="btn btn-secondary btn-sm" onClick={() => handleImport('drugs', drugFile)} disabled={importRunning}>
              Import
            </button>
          </div>
        </div>

        {/* Issues History CSV Import */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label>Drug Issuing Ledger CSV</label>
          <div style={{ display: 'flex', gap: '10px' }}>
            <input type="file" accept=".csv" onChange={(e) => setIssueFile(e.target.files?.[0] || null)} style={{ flex: 1, padding: '6px' }} />
            <button className="btn btn-secondary btn-sm" onClick={() => handleImport('issues', issueFile)} disabled={importRunning}>
              Import
            </button>
          </div>
        </div>

        {/* Import Console Logger */}
        {importConsoleLogs.length > 0 && (
          <div>
            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '4px' }}>Import Console Log:</div>
            <div className="import-console">
              {importConsoleLogs.map((log, i) => (
                <div key={i}>{log}</div>
              ))}
            </div>
          </div>
        )}
      </div>

    </div>
  );
}

// ------------------------- VIEW COMPONENT: ADMINS (SUPER ADMIN ONLY) -------------------------
interface AdminsViewProps {
  currentUser: User;
  showNotification: (type: 'success' | 'error' | 'warning', text: string) => void;
  setConfirmDelete: (state: any) => void;
}

function AdminsView({ currentUser, showNotification, setConfirmDelete }: AdminsViewProps) {
  const [admins, setAdmins] = useState<User[]>([]);
  
  // Modal Fields
  const [modalOpen, setModalOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [selectedAdminId, setSelectedAdminId] = useState<number | null>(null);

  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [roleInput, setRoleInput] = useState<'admin' | 'super_admin'>('admin');
  
  // Reset Password Modal
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetAdmin, setResetAdmin] = useState<User | null>(null);
  const [newPasswordInput, setNewPasswordInput] = useState('');

  useEffect(() => {
    loadAdmins();
  }, []);

  const loadAdmins = async () => {
    try {
      const res = await window.ipcRenderer.invoke('db-action', { action: 'admins-list', payload: {} });
      if (res) setAdmins(res);
    } catch (e) {
      showNotification('error', 'Failed to retrieve admin accounts list');
    }
  };

  const openAddModal = () => {
    setEditMode(false);
    setSelectedAdminId(null);
    setUsernameInput('');
    setPasswordInput('');
    setRoleInput('admin');
    setModalOpen(true);
  };

  const openEditModal = (admin: User) => {
    setEditMode(true);
    setSelectedAdminId(admin.id);
    setUsernameInput(admin.username);
    setPasswordInput(''); // Leave empty for edit
    setRoleInput(admin.role);
    setModalOpen(true);
  };

  const openResetModal = (admin: User) => {
    setResetAdmin(admin);
    setNewPasswordInput('');
    setResetModalOpen(true);
  };

  const submitAdminForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usernameInput || (!editMode && !passwordInput)) {
      showNotification('error', 'All fields are required.');
      return;
    }

    try {
      if (editMode && selectedAdminId) {
        const res = await window.ipcRenderer.invoke('db-action', {
          action: 'admin-update',
          payload: { id: selectedAdminId, username: usernameInput, role: roleInput, updater: currentUser.username }
        });
        if (res && res.success) {
          showNotification('success', 'Admin profile saved.');
          setModalOpen(false);
          loadAdmins();
        } else {
          showNotification('error', res.message || 'Operation failed');
        }
      } else {
        const res = await window.ipcRenderer.invoke('db-action', {
          action: 'admin-create',
          payload: { username: usernameInput, password: passwordInput, role: roleInput, creator: currentUser.username }
        });
        if (res && res.success) {
          showNotification('success', `Admin account '${usernameInput}' created.`);
          setModalOpen(false);
          loadAdmins();
        } else {
          showNotification('error', res.message || 'Operation failed');
        }
      }
    } catch (err) {
      showNotification('error', 'Database execution failure');
    }
  };

  const executeResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetAdmin || !newPasswordInput) return;

    try {
      const res = await window.ipcRenderer.invoke('db-action', {
        action: 'admin-reset-password',
        payload: { id: resetAdmin.id, username: resetAdmin.username, newPassword: newPasswordInput, updater: currentUser.username }
      });
      if (res && res.success) {
        showNotification('success', `Password reset successfully for '${resetAdmin.username}'.`);
        setResetModalOpen(false);
      } else {
        showNotification('error', 'Password reset operation failed.');
      }
    } catch (e) {
      showNotification('error', 'Database query execution failed.');
    }
  };

  const executeDelete = (admin: User) => {
    if (admin.username === currentUser.username) {
      showNotification('error', 'You cannot delete your own logged-in account.');
      return;
    }
    
    setConfirmDelete({
      show: true,
      title: 'Remove User Account',
      text: `Are you sure you want to permanently delete admin account '${admin.username}'?`,
      onConfirm: async () => {
        try {
          const res = await window.ipcRenderer.invoke('db-action', {
            action: 'admin-delete',
            payload: { id: admin.id, username: admin.username, deleter: currentUser.username }
          });
          if (res && res.success) {
            showNotification('success', `Account '${admin.username}' deleted.`);
            loadAdmins();
          } else {
            showNotification('error', res.message || 'Failed to delete account');
          }
        } catch (e) {
          showNotification('error', 'Failed to execute query');
        }
      }
    });
  };

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="table-header-row" style={{ justifyContent: 'flex-end' }}>
        <button className="btn btn-primary" onClick={openAddModal}>
          <Plus size={18} />
          Create Admin User
        </button>
      </div>

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Username</th>
              <th>System Role Privilege</th>
              <th>Created Date</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {admins.map((adm) => (
              <tr key={adm.id}>
                <td>#{adm.id}</td>
                <td style={{ fontWeight: 600 }}><code>{adm.username}</code></td>
                <td>
                  <span className={`badge badge-${adm.role === 'super_admin' ? 'danger' : 'primary'}`}>
                    {adm.role === 'super_admin' ? 'Super Admin' : 'Admin'}
                  </span>
                </td>
                <td>{adm.created_at || 'Seeded'}</td>
                <td style={{ textAlign: 'right' }}>
                  <div style={{ display: 'flex', gap: '4px', justifyContent: 'flex-end' }}>
                    <button className="btn-icon" title="Reset Password" onClick={() => openResetModal(adm)}>
                      <Database size={16} style={{ color: 'var(--warning-text)' }} />
                    </button>
                    <button className="btn-icon" title="Edit admin" onClick={() => openEditModal(adm)}>
                      <Edit size={16} />
                    </button>
                    <button className="btn-icon" title="Delete account" onClick={() => executeDelete(adm)}>
                      <Trash2 size={16} style={{ color: '#f87171' }} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Admin Add/Edit Modal */}
      {modalOpen && (
        <div className="modal-overlay no-print">
          <div className="modal-content" style={{ maxWidth: '450px' }}>
            <div className="modal-header">
              <h3 className="modal-title">{editMode ? 'Edit Admin Account Settings' : 'Create New Admin User'}</h3>
              <button className="btn-icon" style={{ fontSize: '20px' }} onClick={() => setModalOpen(false)}>×</button>
            </div>
            <form onSubmit={submitAdminForm}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div className="form-group">
                  <label>Username *</label>
                  <input 
                    type="text" 
                    placeholder="Enter unique username"
                    value={usernameInput}
                    onChange={(e) => setUsernameInput(e.target.value)}
                    required
                  />
                </div>
                {!editMode && (
                  <div className="form-group">
                    <label>Password *</label>
                    <input 
                      type="password" 
                      placeholder="Enter password"
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      required
                    />
                  </div>
                )}
                <div className="form-group">
                  <label>System Role *</label>
                  <select value={roleInput} onChange={(e) => setRoleInput(e.target.value as any)}>
                    <option value="admin">Admin (Staff)</option>
                    <option value="super_admin">Super Admin (IT/Management)</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editMode ? 'Save Settings' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetModalOpen && resetAdmin && (
        <div className="modal-overlay no-print">
          <div className="modal-content" style={{ maxWidth: '400px' }}>
            <div className="modal-header">
              <h3 className="modal-title">Reset User Password</h3>
              <button className="btn-icon" style={{ fontSize: '20px' }} onClick={() => setResetModalOpen(false)}>×</button>
            </div>
            <form onSubmit={executeResetPassword}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div>Resetting password for admin account: <strong><code>{resetAdmin.username}</code></strong></div>
                <div className="form-group">
                  <label>New Password *</label>
                  <input 
                    type="password" 
                    placeholder="Enter new password"
                    value={newPasswordInput}
                    onChange={(e) => setNewPasswordInput(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setResetModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Reset Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
