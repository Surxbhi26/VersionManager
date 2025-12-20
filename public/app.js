// =============================================
// VERSION MANAGER - Frontend (MongoDB Version)
// =============================================

document.addEventListener('DOMContentLoaded', function() {
    
    // API Base URL
    const API_URL = '/api';

    // App definitions
    const APP_DEFS = {
        'ios-parent': { name: 'Parent App', platform: 'ios', type: 'Parent' },
        'ios-partner': { name: 'Partner App', platform: 'ios', type: 'Partner' },
        'android-parent': { name: 'Parent App', platform: 'android', type: 'Parent' },
        'android-partner': { name: 'Partner App', platform: 'android', type: 'Partner' }
    };

    // State
    let apps = {};
    let releases = [];

    // DOM Elements
    const appGrid = document.getElementById('appGrid');
    const historyBody = document.getElementById('historyBody');
    const breakingBody = document.getElementById('breakingBody');
    const statusDot = document.getElementById('statusDot');
    const addModal = document.getElementById('addModal');
    const notesModal = document.getElementById('notesModal');

    // Initialize
    init();

    async function init() {
        setupEventListeners();
        await checkConnection();
        await loadData();
    }

    function setupEventListeners() {
        // Add button
        document.getElementById('addBtn').addEventListener('click', function() {
            openAddModal();
        });

        // Close modals
        document.getElementById('closeAddModal').addEventListener('click', function() {
            addModal.classList.remove('active');
        });
        document.getElementById('closeNotesModal').addEventListener('click', function() {
            notesModal.classList.remove('active');
        });
        document.getElementById('cancelBtn').addEventListener('click', function() {
            addModal.classList.remove('active');
        });

        // Save button
        document.getElementById('saveBtn').addEventListener('click', saveRelease);

        // Tabs
        document.querySelectorAll('.tab').forEach(function(tab) {
            tab.addEventListener('click', function() {
                switchTab(this.dataset.tab);
            });
        });

        // Close modal on overlay click
        addModal.addEventListener('click', function(e) {
            if (e.target === addModal) addModal.classList.remove('active');
        });
        notesModal.addEventListener('click', function(e) {
            if (e.target === notesModal) notesModal.classList.remove('active');
        });
    }

    async function checkConnection() {
        try {
            const response = await fetch(API_URL + '/health');
            const data = await response.json();
            
            if (data.status === 'ok' && data.database === 'connected') {
                statusDot.classList.add('connected');
            } else {
                statusDot.classList.remove('connected');
                showToast('Database not connected', 'error');
            }
        } catch (err) {
            console.error('Connection error:', err);
            statusDot.classList.remove('connected');
            showToast('Failed to connect to server', 'error');
        }
    }

    async function loadData() {
        try {
            const response = await fetch(API_URL + '/releases');
            if (!response.ok) throw new Error('Failed to fetch');
            
            releases = await response.json();
            buildAppsFromReleases();
            render();
        } catch (err) {
            console.error('Load error:', err);
            appGrid.innerHTML = '<div class="empty">Failed to load data. Is the server running?</div>';
        }
    }

    function buildAppsFromReleases() {
        apps = {};

        Object.keys(APP_DEFS).forEach(function(appId) {
            const def = APP_DEFS[appId];
            const prodRelease = releases.find(function(r) {
                return r.app_id === appId && r.environment === 'production';
            });
            const devRelease = releases.find(function(r) {
                return r.app_id === appId && r.environment === 'development';
            });

            apps[appId] = {
                name: def.name,
                platform: def.platform,
                type: def.type,
                production: prodRelease ? {
                    id: prodRelease._id,
                    version: prodRelease.version,
                    build: prodRelease.build,
                    date: prodRelease.released_at,
                    notes: prodRelease.notes,
                    breaking: prodRelease.is_breaking
                } : { version: '—', build: '—', date: null, notes: '', breaking: false },
                development: devRelease ? {
                    id: devRelease._id,
                    version: devRelease.version,
                    build: devRelease.build,
                    date: devRelease.released_at,
                    notes: devRelease.notes,
                    breaking: devRelease.is_breaking
                } : { version: '—', build: '—', date: null, notes: '', breaking: false }
            };
        });
    }

    function render() {
        renderApps();
        renderHistory();
        renderBreaking();
    }

    function renderApps() {
        if (Object.keys(apps).length === 0) {
            appGrid.innerHTML = '<div class="empty">No releases found. Add your first release!</div>';
            return;
        }

        let html = '';
        Object.keys(apps).forEach(function(id) {
            const app = apps[id];
            html += '<div class="app-card">' +
                '<div class="app-header">' +
                    '<span class="platform-dot ' + app.platform + '"></span>' +
                    '<span class="app-name">' + app.platform.toUpperCase() + ' ' + app.name + '</span>' +
                    '<span class="app-type">' + app.type + '</span>' +
                '</div>' +
                '<div class="versions">' +
                    '<div class="version-block">' +
                        '<label>Production</label>' +
                        '<div class="version-number">' +
                            app.production.version +
                            (app.production.breaking ? ' <span class="badge breaking">Breaking</span>' : '') +
                        '</div>' +
                        '<div class="version-meta">Build ' + app.production.build + (app.production.date ? ' · ' + formatDate(app.production.date) : '') + '</div>' +
                        '<div class="version-actions">' +
                            '<button class="btn btn-sm btn-notes" data-app="' + id + '" data-env="production"' + (!app.production.notes ? ' disabled' : '') + '>Notes</button>' +
                            '<button class="btn btn-sm btn-edit" data-app="' + id + '" data-env="production">Edit</button>' +
                        '</div>' +
                    '</div>' +
                    '<div class="version-block">' +
                        '<label>Development</label>' +
                        '<div class="version-number">' +
                            app.development.version +
                            (app.development.breaking ? ' <span class="badge breaking">Breaking</span>' : '') +
                        '</div>' +
                        '<div class="version-meta">Build ' + app.development.build + (app.development.date ? ' · ' + formatDate(app.development.date) : '') + '</div>' +
                        '<div class="version-actions">' +
                            '<button class="btn btn-sm btn-notes" data-app="' + id + '" data-env="development"' + (!app.development.notes ? ' disabled' : '') + '>Notes</button>' +
                            '<button class="btn btn-sm btn-edit" data-app="' + id + '" data-env="development">Edit</button>' +
                        '</div>' +
                    '</div>' +
                '</div>' +
            '</div>';
        });
        
        appGrid.innerHTML = html;

        // Add event listeners to buttons
        document.querySelectorAll('.btn-notes').forEach(function(btn) {
            btn.addEventListener('click', function() {
                viewNotes(this.dataset.app, this.dataset.env);
            });
        });
        document.querySelectorAll('.btn-edit').forEach(function(btn) {
            btn.addEventListener('click', function() {
                editRelease(this.dataset.app, this.dataset.env);
            });
        });
    }

    function renderHistory() {
        if (releases.length === 0) {
            historyBody.innerHTML = '<div class="empty">No releases yet</div>';
            return;
        }
        historyBody.innerHTML = releases.map(function(r) {
            return historyRow(r);
        }).join('');
    }

    function renderBreaking() {
        const breaking = releases.filter(function(r) {
            return r.is_breaking;
        });
        if (breaking.length === 0) {
            breakingBody.innerHTML = '<div class="empty">No breaking changes</div>';
            return;
        }
        breakingBody.innerHTML = breaking.map(function(r) {
            return historyRow(r);
        }).join('');
    }

    function historyRow(r) {
        const def = APP_DEFS[r.app_id];
        return '<div class="history-row">' +
            '<div class="app-cell">' +
                '<span class="platform-dot ' + def.platform + '"></span>' +
                def.name +
            '</div>' +
            '<div class="version-cell">' + r.version + '</div>' +
            '<div>' + def.platform.toUpperCase() + '</div>' +
            '<div><span class="env-badge ' + (r.environment === 'production' ? 'prod' : 'dev') + '">' + 
                (r.environment === 'production' ? 'Prod' : 'Dev') + '</span></div>' +
            '<div class="notes-cell">' + (r.notes || '—') + '</div>' +
            '<div class="date-cell">' + formatDate(r.released_at) + '</div>' +
        '</div>';
    }

    function switchTab(tab) {
        document.querySelectorAll('.tab').forEach(function(t) {
            t.classList.remove('active');
        });
        document.querySelector('.tab[data-tab="' + tab + '"]').classList.add('active');
        
        document.querySelectorAll('.tab-content').forEach(function(c) {
            c.style.display = 'none';
        });
        document.getElementById(tab + '-tab').style.display = 'block';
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

    function editRelease(appId, env) {
        const app = apps[appId];
        const v = app[env];

        document.getElementById('modalTitle').textContent = 'Edit Release';
        document.getElementById('editId').value = v.id || '';
        document.getElementById('appSelect').value = appId;
        document.getElementById('envSelect').value = env;
        document.getElementById('versionInput').value = v.version !== '—' ? v.version : '';
        document.getElementById('buildInput').value = v.build !== '—' ? v.build : '';
        document.getElementById('notesInput').value = v.notes || '';
        document.getElementById('breakingCheck').checked = v.breaking || false;
        addModal.classList.add('active');
    }

    function viewNotes(appId, env) {
        const app = apps[appId];
        const v = app[env];
        document.getElementById('notesTitle').textContent = app.platform.toUpperCase() + ' ' + app.name + ' v' + v.version;
        document.getElementById('notesContent').textContent = v.notes || 'No release notes.';
        notesModal.classList.add('active');
    }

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
            let response;
            
            if (editId) {
                // Update existing
                response = await fetch(API_URL + '/releases/' + editId, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ version, build, notes, is_breaking: breaking })
                });
            } else {
                // Create new
                response = await fetch(API_URL + '/releases', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ 
                        app_id: appId, 
                        version, 
                        build, 
                        environment: env, 
                        notes, 
                        is_breaking: breaking 
                    })
                });
            }

            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.error || 'Failed to save');
            }

            showToast('Release saved!', 'success');
            await loadData();
            addModal.classList.remove('active');
        } catch (err) {
            console.error('Save error:', err);
            showToast('Error: ' + err.message, 'error');
        }
    }

    function formatDate(d) {
        if (!d) return '';
        return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }

    function showToast(message, type) {
        const existing = document.querySelector('.toast');
        if (existing) existing.remove();

        const toast = document.createElement('div');
        toast.className = 'toast ' + (type || 'info');
        toast.textContent = message;
        document.body.appendChild(toast);

        setTimeout(function() {
            toast.remove();
        }, 3000);
    }

});
