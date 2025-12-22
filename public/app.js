// =============================================
// VERSION MANAGER - Clean Version with Auth
// =============================================

document.addEventListener('DOMContentLoaded', function() {
    
    const API_URL = '/api';

    const APP_DEFS = {
        'ios-parent': { name: 'Parent App', platform: 'ios', type: 'Parent' },
        'ios-partner': { name: 'Partner App', platform: 'ios', type: 'Partner' },
        'android-parent': { name: 'Parent App', platform: 'android', type: 'Parent' },
        'android-partner': { name: 'Partner App', platform: 'android', type: 'Partner' }
    };

    let apps = {};
    let releases = [];

    // DOM Elements
    const passkeyOverlay = document.getElementById('passkeyOverlay');
    const passkeyInput = document.getElementById('passkeyInput');
    const unlockBtn = document.getElementById('unlockBtn');
    const passkeyError = document.getElementById('passkeyError');
    const logoutBtn = document.getElementById('logoutBtn');
    
    const appGrid = document.getElementById('appGrid');
    const historyBody = document.getElementById('historyBody');
    const breakingBody = document.getElementById('breakingBody');
    const statusDot = document.getElementById('statusDot');
    const addModal = document.getElementById('addModal');
    const notesModal = document.getElementById('notesModal');

    // ==================== AUTH ====================
    
    // Check if already logged in
    if (sessionStorage.getItem('vm_auth') === 'true') {
        passkeyOverlay.classList.add('hidden');
        init();
    }

    // Unlock button click
    unlockBtn.addEventListener('click', handleUnlock);
// Toggle password visibility
document.getElementById('togglePass').addEventListener('click', function() {
    const input = document.getElementById('passkeyInput');
    if (input.type === 'password') {
        input.type = 'text';
        this.textContent = '🙈';
    } else {
        input.type = 'password';
        this.textContent = '👁';
    }
});
    // Enter key on input
    passkeyInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') handleUnlock();
    });

    // Logout
    logoutBtn.addEventListener('click', function() {
        sessionStorage.removeItem('vm_auth');
        passkeyOverlay.classList.remove('hidden');
        passkeyInput.value = '';
        passkeyError.textContent = '';
    });

    async function handleUnlock() {
        const passkey = passkeyInput.value.trim();
        
        if (!passkey) {
            passkeyError.textContent = 'Enter passkey';
            return;
        }

        unlockBtn.textContent = '...';
        passkeyError.textContent = '';

        try {
            const res = await fetch(API_URL + '/auth', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ passkey })
            });

            const data = await res.json();

            if (data.success) {
                sessionStorage.setItem('vm_auth', 'true');
                passkeyOverlay.classList.add('hidden');
                init();
            } else {
                passkeyError.textContent = 'Wrong passkey';
                passkeyInput.value = '';
            }
        } catch (err) {
            passkeyError.textContent = 'Connection error';
        }

        unlockBtn.textContent = '→';
    }

    // ==================== MAIN APP ====================

    function init() {
        setupEventListeners();
        checkConnection();
        loadData();
    }

    function setupEventListeners() {
        document.getElementById('addBtn').addEventListener('click', openAddModal);
        document.getElementById('closeAddModal').addEventListener('click', () => addModal.classList.remove('active'));
        document.getElementById('closeNotesModal').addEventListener('click', () => notesModal.classList.remove('active'));
        document.getElementById('cancelBtn').addEventListener('click', () => addModal.classList.remove('active'));
        document.getElementById('saveBtn').addEventListener('click', saveRelease);

        document.querySelectorAll('.tab').forEach(tab => {
            tab.addEventListener('click', function() {
                document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
                this.classList.add('active');
                document.querySelectorAll('.tab-content').forEach(c => c.style.display = 'none');
                document.getElementById(this.dataset.tab + '-tab').style.display = 'block';
            });
        });

        addModal.addEventListener('click', e => { if (e.target === addModal) addModal.classList.remove('active'); });
        notesModal.addEventListener('click', e => { if (e.target === notesModal) notesModal.classList.remove('active'); });
    }

    async function checkConnection() {
        try {
            const res = await fetch(API_URL + '/health');
            const data = await res.json();
            statusDot.classList.toggle('connected', data.status === 'ok');
        } catch (err) {
            statusDot.classList.remove('connected');
        }
    }

    async function loadData() {
        try {
            const res = await fetch(API_URL + '/releases');
            releases = await res.json();
            buildApps();
            render();
        } catch (err) {
            appGrid.innerHTML = '<div class="empty">Failed to load</div>';
        }
    }

    function buildApps() {
        apps = {};
        Object.keys(APP_DEFS).forEach(appId => {
            const def = APP_DEFS[appId];
            const prod = releases.find(r => r.app_id === appId && r.environment === 'production');
            const dev = releases.find(r => r.app_id === appId && r.environment === 'development');

            apps[appId] = {
                ...def,
                production: prod ? { id: prod._id, version: prod.version, build: prod.build, date: prod.released_at, notes: prod.notes, breaking: prod.is_breaking } 
                                 : { version: '—', build: '—', date: null, notes: '', breaking: false },
                development: dev ? { id: dev._id, version: dev.version, build: dev.build, date: dev.released_at, notes: dev.notes, breaking: dev.is_breaking } 
                                 : { version: '—', build: '—', date: null, notes: '', breaking: false }
            };
        });
    }

    function render() {
        renderApps();
        renderHistory();
        renderBreaking();
    }

    function renderApps() {
        if (!Object.keys(apps).length) {
            appGrid.innerHTML = '<div class="empty">No releases yet</div>';
            return;
        }

        appGrid.innerHTML = Object.entries(apps).map(([id, app]) => `
            <div class="app-card">
                <div class="app-header">
                    <span class="platform-dot ${app.platform}"></span>
                    <span class="app-name">${app.platform.toUpperCase()} ${app.name}</span>
                    <span class="app-type">${app.type}</span>
                </div>
                <div class="versions">
                    <div class="version-block">
                        <label>Production</label>
                        <div class="version-number">${app.production.version}${app.production.breaking ? ' <span class="badge breaking">Breaking</span>' : ''}</div>
                        <div class="version-meta">Build ${app.production.build}${app.production.date ? ' · ' + formatDate(app.production.date) : ''}</div>
                        <div class="version-actions">
                            <button class="btn btn-sm" onclick="viewNotes('${id}', 'production')" ${!app.production.notes ? 'disabled' : ''}>Notes</button>
                            <button class="btn btn-sm" onclick="editRelease('${id}', 'production')">Edit</button>
                        </div>
                    </div>
                    <div class="version-block">
                        <label>Development</label>
                        <div class="version-number">${app.development.version}${app.development.breaking ? ' <span class="badge breaking">Breaking</span>' : ''}</div>
                        <div class="version-meta">Build ${app.development.build}${app.development.date ? ' · ' + formatDate(app.development.date) : ''}</div>
                        <div class="version-actions">
                            <button class="btn btn-sm" onclick="viewNotes('${id}', 'development')" ${!app.development.notes ? 'disabled' : ''}>Notes</button>
                            <button class="btn btn-sm" onclick="editRelease('${id}', 'development')">Edit</button>
                        </div>
                    </div>
                </div>
            </div>
        `).join('');
    }

    function renderHistory() {
        historyBody.innerHTML = releases.length 
            ? releases.map(r => historyRow(r)).join('') 
            : '<div class="empty">No releases</div>';
    }

    function renderBreaking() {
        const breaking = releases.filter(r => r.is_breaking);
        breakingBody.innerHTML = breaking.length 
            ? breaking.map(r => historyRow(r)).join('') 
            : '<div class="empty">No breaking changes</div>';
    }

    function historyRow(r) {
        const def = APP_DEFS[r.app_id];
        return `<div class="history-row">
            <div class="app-cell"><span class="platform-dot ${def.platform}"></span>${def.name}</div>
            <div class="version-cell">${r.version}</div>
            <div><span class="env-badge ${r.environment === 'production' ? 'prod' : 'dev'}">${r.environment === 'production' ? 'Prod' : 'Dev'}</span></div>
            <div class="date-cell">${formatDate(r.released_at)}</div>
            <div class="notes-cell">${r.notes || '—'}</div>
        </div>`;
    }

    function openAddModal() {
        document.getElementById('modalTitle').textContent = 'Add Release';
        document.getElementById('editId').value = '';
        document.getElementById('appSelect').value = 'ios-parent';
        document.getElementById('envSelect').value = 'production';
        document.getElementById('versionInput').value = '';
        document.getElementById('buildInput').value = '';
        document.getElementById('notesInput').value = '';
        document.getElementById('breakingCheck').checked = false;
        addModal.classList.add('active');
    }

    window.editRelease = function(appId, env) {
        const v = apps[appId][env];
        document.getElementById('modalTitle').textContent = 'Edit Release';
        document.getElementById('editId').value = v.id || '';
        document.getElementById('appSelect').value = appId;
        document.getElementById('envSelect').value = env;
        document.getElementById('versionInput').value = v.version !== '—' ? v.version : '';
        document.getElementById('buildInput').value = v.build !== '—' ? v.build : '';
        document.getElementById('notesInput').value = v.notes || '';
        document.getElementById('breakingCheck').checked = v.breaking || false;
        addModal.classList.add('active');
    };

    window.viewNotes = function(appId, env) {
        const app = apps[appId];
        const v = app[env];
        document.getElementById('notesTitle').textContent = `${app.platform.toUpperCase()} ${app.name} v${v.version}`;
        document.getElementById('notesContent').textContent = v.notes || 'No notes';
        notesModal.classList.add('active');
    };

    async function saveRelease() {
        const editId = document.getElementById('editId').value;
        const appId = document.getElementById('appSelect').value;
        const env = document.getElementById('envSelect').value;
        const version = document.getElementById('versionInput').value.trim();
        const build = document.getElementById('buildInput').value.trim();
        const notes = document.getElementById('notesInput').value.trim();
        const breaking = document.getElementById('breakingCheck').checked;

        if (!version || !build) {
            showToast('Version and build required', 'error');
            return;
        }

        try {
            const url = editId ? `${API_URL}/releases/${editId}` : `${API_URL}/releases`;
            const method = editId ? 'PUT' : 'POST';
            
            await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ app_id: appId, version, build, environment: env, notes, is_breaking: breaking })
            });

            showToast('Saved!', 'success');
            await loadData();
            addModal.classList.remove('active');
        } catch (err) {
            showToast('Error saving', 'error');
        }
    }

    function formatDate(d) {
        return d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '';
    }

    function showToast(msg, type) {
        const t = document.createElement('div');
        t.className = `toast ${type}`;
        t.textContent = msg;
        document.body.appendChild(t);
        setTimeout(() => t.remove(), 3000);
    }

});