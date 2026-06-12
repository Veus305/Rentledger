

// ══════════════════════════════════════════════════════════════════════════════
// DATABASE AUTO-INITIALIZER
// Runs once on first launch. Creates all 5 collections with sample seed data.
// Uses a __meta/initialized sentinel document to prevent re-seeding.
// ══════════════════════════════════════════════════════════════════════════════

async function dbInit() {
  try {
    const sentinel = await db.collection('__meta').doc('initialized').get();
    if (sentinel.exists) return false; // already seeded

    showInitBanner('Creating database collections…');

    // ── 1. rooms ──────────────────────────────────────────────────────────────
    const roomRef = await db.collection('rooms').add({
      name:        'Room 1A',
      floor:       'Ground Floor',
      desc:        'One bedroom unit with private bathroom',
      rent:        5000,
      waterRate:   1.50,
      powerRate:   0.20,
      initWater:   0,
      initPower:   0,
      paymentDesc: 'Rent due on the 1st of every month',
      status:      'vacant',
      createdAt:   firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt:   firebase.firestore.FieldValue.serverTimestamp()
    });
    const roomId = roomRef.id;
    showInitBanner('Creating tenants collection…');

    // ── 2. tenants ────────────────────────────────────────────────────────────
    await db.collection('tenants').add({
      name:      'Sample Tenant',
      idNum:     '00-000000A00',
      phone:     '+2637123456789',
      email:     'tenant@example.com',
      gender:    'male',
      occupants: 1,
      moveIn:    '2024-01-01',
      leaseEnd:  '2025-01-01',
      roomId:    '',
      deposit:   0,
      notes:     'Sample tenant — delete and add your own',
      documents: [],
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    showInitBanner('Creating readings collection…');

    // ── 3. readings ───────────────────────────────────────────────────────────
    await db.collection('readings').add({
      roomId:     roomId,
      date:       '2024-01-01',
      water:      0,
      power:      0,
      rentStatus: 'paid',
      amountPaid: 0,
      notes:      'Initial reading on room setup',
      createdAt:  firebase.firestore.FieldValue.serverTimestamp()
    });
    showInitBanner('Creating bills collection…');

    // ── 4. bills ──────────────────────────────────────────────────────────────
    await db.collection('bills').add({
      roomId:     roomId,
      month:      '2024-01',
      rent:       5000,
      waterInit:  0,
      waterFinal: 0,
      waterUsed:  0,
      waterRate:  1.50,
      waterCost:  0,
      powerInit:  0,
      powerFinal: 0,
      powerUsed:  0,
      powerRate:  0.20,
      powerCost:  0,
      total:      5000,
      paid:       false,
      createdAt:  firebase.firestore.FieldValue.serverTimestamp()
    });
    showInitBanner('Creating complaints collection…');

    // ── 5. complaints ─────────────────────────────────────────────────────────
    await db.collection('complaints').add({
      roomId:    '',
      type:      'note',
      subject:   'Welcome to RentLedger',
      body:      'Database initialized successfully. You can delete this sample note.',
      status:    'resolved',
      date:      new Date().toISOString().slice(0,10),
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    // ── Mark initialized ──────────────────────────────────────────────────────
    await db.collection('__meta').doc('initialized').set({
      initialized: true,
      timestamp:   firebase.firestore.FieldValue.serverTimestamp(),
      version:     1
    });

    showInitBanner('Database ready ✓', true);
    await new Promise(r => setTimeout(r, 1200));
    hideInitBanner();
    return true; // first run

  } catch (e) {
    console.warn('DB init error (continuing):', e);
    hideInitBanner();
    return false;
  }
}

function showInitBanner(msg, success = false) {
  let banner = document.getElementById('initBanner');
  if (!banner) {
    banner = document.createElement('div');
    banner.id = 'initBanner';
    banner.style.cssText = `
      position:fixed; top:0; left:0; right:0; z-index:9999;
      background:${success ? '#0d2a1a' : '#161B27'};
      border-bottom:2px solid ${success ? '#10B981' : '#4F72FF'};
      color:${success ? '#10B981' : '#8892A4'};
      font-size:13px; font-family:sans-serif;
      padding:10px 20px;
      display:flex; align-items:center; gap:10px;
      transition:background 0.3s;
    `;
    document.body.appendChild(banner);
  }
  banner.innerHTML = `
    <span style="font-size:16px">${success ? '✓' : '⟳'}</span>
    <span><b style="color:${success ? '#10B981' : '#4F72FF'}">RentLedger</b> — ${msg}</span>
  `;
  if (success) {
    banner.style.background = '#0d2a1a';
    banner.style.borderColor = '#10B981';
  }
}

function hideInitBanner() {
  const banner = document.getElementById('initBanner');
  if (banner) {
    banner.style.opacity = '0';
    banner.style.transition = 'opacity 0.4s';
    setTimeout(() => banner.remove(), 400);
  }
}



// ── FIREBASE CONFIG ──────────────────────────────────────────────────────────
// 👇 REPLACE with your own Firebase project config
const firebaseConfig = {
  apiKey: "AIzaSyDdyvhdht4cmJnRUSGrv4Qp82eJbGGLnxk",
  authDomain: "rentledger2.firebaseapp.com",
  projectId: "rentledger2",
  storageBucket: "rentledger2.firebasestorage.app",
  messagingSenderId: "624399300578",
  appId: "1:624399300578:web:1ec941d60c62a042f8abbb",
  measurementId: "G-38JEBBY61K"
};
firebase.initializeApp(firebaseConfig);
const db      = firebase.firestore();
const storage = firebase.storage();

// ── CONSTANTS ────────────────────────────────────────────────────────────────
const ADMIN_PASSWORD = "RENT";

// ── STATE ────────────────────────────────────────────────────────────────────
let state = {
  rooms:      [],
  tenants:    [],
  readings:   [],
  bills:      [],
  complaints: [],
  documents:  [],
  currentBill: null,
  uploadedFiles: []
};

// ══════════════════════════════════════════════════════════════════════════════
// AUTH
// ══════════════════════════════════════════════════════════════════════════════

async function doLogin() {
  const pw = document.getElementById('loginPassword').value.trim();
  if (pw === ADMIN_PASSWORD) {
    document.getElementById('loginScreen').classList.remove('active');
    document.getElementById('appScreen').classList.add('active');
    document.getElementById('loginError').classList.add('hidden');
    // Auto-create all Firestore collections on first run
    await dbInit();
    init();
  } else {
    document.getElementById('loginError').classList.remove('hidden');
    document.getElementById('loginPassword').value = '';
  }
}

document.getElementById('loginPassword')?.addEventListener('keydown', e => {
  if (e.key === 'Enter') doLogin();
});

function doLogout() {
  document.getElementById('appScreen').classList.remove('active');
  document.getElementById('loginScreen').classList.add('active');
  document.getElementById('loginPassword').value = '';
}

function togglePass(id) {
  const el = document.getElementById(id);
  el.type = el.type === 'password' ? 'text' : 'password';
}

// ══════════════════════════════════════════════════════════════════════════════
// INIT
// ══════════════════════════════════════════════════════════════════════════════

function init() {
  updateDate();
  setInterval(updateDate, 60000);
  loadAll();
}

function updateDate() {
  const el = document.getElementById('topbarDate');
  if (el) el.textContent = new Date().toLocaleDateString('en-US', {
    weekday: 'short', year: 'numeric', month: 'short', day: 'numeric'
  });
}

async function loadAll() {
  await Promise.all([
    loadRooms(), loadTenants(), loadReadings(),
    loadBills(), loadComplaints(), loadDocuments()
  ]);
  refreshDashboard();
  populateRoomDropdowns();
}

// ══════════════════════════════════════════════════════════════════════════════
// NAVIGATION
// ══════════════════════════════════════════════════════════════════════════════

function switchView(name) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('view-' + name)?.classList.add('active');
  document.querySelector(`.nav-item[data-view="${name}"]`)?.classList.add('active');
  document.getElementById('pageTitle').textContent = {
    dashboard: 'Dashboard', rooms: 'Rooms', tenants: 'Tenants',
    readings: 'Meter Readings', billing: 'Billing', history: 'History',
    complaints: 'Comments & Complaints', documents: 'Documents'
  }[name] || name;
  if (window.innerWidth <= 768) document.getElementById('sidebar').classList.remove('open');
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

// ══════════════════════════════════════════════════════════════════════════════
// ROOMS
// ══════════════════════════════════════════════════════════════════════════════

async function loadRooms() {
  try {
    const snap = await db.collection('rooms').orderBy('createdAt', 'desc').get();
    state.rooms = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderRooms(state.rooms);
  } catch (e) { console.warn('Rooms load error:', e); }
}

function renderRooms(rooms) {
  const grid = document.getElementById('roomsGrid');
  if (!rooms.length) { grid.innerHTML = '<p class="empty-msg">No rooms yet. Click "Add Room" to get started.</p>'; return; }
  grid.innerHTML = rooms.map(r => `
    <div class="room-card" id="rc-${r.id}">
      <div class="room-card-header">
        <div>
          <div class="room-name">${esc(r.name)}</div>
          ${r.floor ? `<div style="font-size:0.72rem;color:var(--text-muted)">${esc(r.floor)}</div>` : ''}
        </div>
        <span class="room-status status-${r.status||'vacant'}">${r.status||'vacant'}</span>
      </div>
      <div class="room-card-body">
        <div class="room-meta">
          <div class="room-meta-item"><span class="room-meta-label">Rent</span><span class="room-meta-val">$${fmt(r.rent)}</span></div>
          <div class="room-meta-item"><span class="room-meta-label">Water Rate</span><span class="room-meta-val">$${fmt(r.waterRate)}/u</span></div>
          <div class="room-meta-item"><span class="room-meta-label">Power Rate</span><span class="room-meta-val">$${fmt(r.powerRate)}/kWh</span></div>
          <div class="room-meta-item"><span class="room-meta-label">Tenant</span><span class="room-meta-val">${getTenantName(r.id)}</span></div>
        </div>
        ${r.desc ? `<p style="font-size:0.78rem;color:var(--text-muted);margin-bottom:0.5rem">${esc(r.desc)}</p>` : ''}
        <div style="font-size:0.75rem;color:var(--text-dim)">
          Initial Water: <b>${fmt(r.initWater)}</b> &nbsp;|&nbsp; Initial Power: <b>${fmt(r.initPower)}</b>
        </div>
      </div>
      <div class="room-card-footer">
        <button class="btn-sm btn-primary" onclick="viewRoomDetail('${r.id}')"><i class="fa-solid fa-eye"></i> View</button>
        <button class="btn-sm btn-secondary" onclick="editRoom('${r.id}')"><i class="fa-solid fa-pen"></i> Edit</button>
        <button class="btn-sm btn-danger" onclick="deleteRoom('${r.id}')"><i class="fa-solid fa-trash"></i></button>
      </div>
    </div>`).join('');
}

function filterRooms() {
  const q = document.getElementById('roomSearch').value.toLowerCase();
  renderRooms(state.rooms.filter(r =>
    r.name.toLowerCase().includes(q) || (r.floor||'').toLowerCase().includes(q) || (r.status||'').includes(q)
  ));
}

function openModal(id) { document.getElementById(id).classList.add('open'); }
function closeModal(id) {
  document.getElementById(id).classList.remove('open');
  if (id === 'roomModal') clearRoomForm();
  if (id === 'tenantModal') clearTenantForm();
}

function clearRoomForm() {
  ['editRoomId','roomName','roomFloor','roomDesc','roomRent','roomWaterRate','roomPowerRate','roomInitWater','roomInitPower','roomPaymentDesc'].forEach(i => {
    const el = document.getElementById(i); if (el) el.value = '';
  });
  document.getElementById('roomStatus').value = 'vacant';
  document.getElementById('roomModalTitle').innerHTML = '<i class="fa-solid fa-door-open"></i> Add New Room';
}

async function saveRoom() {
  const id   = document.getElementById('editRoomId').value;
  const name = document.getElementById('roomName').value.trim();
  if (!name) { toast('Room name is required', 'error'); return; }
  const data = {
    name,
    floor:       document.getElementById('roomFloor').value.trim(),
    desc:        document.getElementById('roomDesc').value.trim(),
    rent:        parseFloat(document.getElementById('roomRent').value) || 0,
    waterRate:   parseFloat(document.getElementById('roomWaterRate').value) || 0,
    powerRate:   parseFloat(document.getElementById('roomPowerRate').value) || 0,
    initWater:   parseFloat(document.getElementById('roomInitWater').value) || 0,
    initPower:   parseFloat(document.getElementById('roomInitPower').value) || 0,
    paymentDesc: document.getElementById('roomPaymentDesc').value.trim(),
    status:      document.getElementById('roomStatus').value,
    updatedAt:   firebase.firestore.FieldValue.serverTimestamp()
  };
  try {
    if (id) {
      await db.collection('rooms').doc(id).update(data);
      logActivity(`Updated room: ${name}`);
    } else {
      data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
      await db.collection('rooms').add(data);
      logActivity(`Added room: ${name}`);
    }
    toast(id ? 'Room updated' : 'Room created', 'success');
    closeModal('roomModal');
    await loadRooms();
    populateRoomDropdowns();
    refreshDashboard();
  } catch(e) { toast('Error saving room: ' + e.message, 'error'); }
}

function editRoom(id) {
  const r = state.rooms.find(x => x.id === id);
  if (!r) return;
  document.getElementById('editRoomId').value   = id;
  document.getElementById('roomName').value      = r.name || '';
  document.getElementById('roomFloor').value     = r.floor || '';
  document.getElementById('roomDesc').value      = r.desc || '';
  document.getElementById('roomRent').value      = r.rent || '';
  document.getElementById('roomWaterRate').value = r.waterRate || '';
  document.getElementById('roomPowerRate').value = r.powerRate || '';
  document.getElementById('roomInitWater').value = r.initWater || '';
  document.getElementById('roomInitPower').value = r.initPower || '';
  document.getElementById('roomPaymentDesc').value = r.paymentDesc || '';
  document.getElementById('roomStatus').value    = r.status || 'vacant';
  document.getElementById('roomModalTitle').innerHTML = '<i class="fa-solid fa-pen"></i> Edit Room';
  openModal('roomModal');
}

async function deleteRoom(id) {
  const r = state.rooms.find(x => x.id === id);
  if (!confirm(`Delete room "${r?.name}"? All associated records remain in history.`)) return;
  await db.collection('rooms').doc(id).delete();
  toast('Room deleted', 'info');
  await loadRooms();
  populateRoomDropdowns();
  refreshDashboard();
}

function viewRoomDetail(id) {
  const r = state.rooms.find(x => x.id === id);
  if (!r) return;
  const tenant  = state.tenants.find(t => t.roomId === id);
  const readings= state.readings.filter(rd => rd.roomId === id).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  const bills   = state.bills.filter(b => b.roomId === id).sort((a,b)=>(b.month||'').localeCompare(a.month||''));
  const lastR   = readings[0];
  document.getElementById('roomDetailTitle').innerHTML = `<i class="fa-solid fa-door-open"></i> ${esc(r.name)}`;
  document.getElementById('roomDetailBody').innerHTML = `
    <div class="room-detail-grid">
      <div class="detail-section">
        <h4>Room Info</h4>
        ${kv('Name', r.name)} ${kv('Floor/Block', r.floor||'—')} ${kv('Status', r.status||'vacant')}
        ${kv('Base Rent', '$'+fmt(r.rent))} ${kv('Water Rate', '$'+fmt(r.waterRate)+'/unit')} ${kv('Power Rate', '$'+fmt(r.powerRate)+'/kWh')}
        ${kv('Init. Water', fmt(r.initWater))} ${kv('Init. Power', fmt(r.initPower)+' kWh')}
        ${r.desc ? kv('Description', r.desc) : ''} ${r.paymentDesc ? kv('Payment Notes', r.paymentDesc) : ''}
      </div>
      <div class="detail-section">
        <h4>Current Tenant</h4>
        ${tenant ? `
          ${kv('Name', tenant.name)} ${kv('ID Number', tenant.idNum||'—')} ${kv('Phone', tenant.phone||'—')}
          ${kv('Email', tenant.email||'—')} ${kv('Gender', tenant.gender||'—')} ${kv('Occupants', tenant.occupants||1)}
          ${kv('Move-in', tenant.moveIn||'—')} ${kv('Lease End', tenant.leaseEnd||'—')} ${kv('Deposit', '$'+fmt(tenant.deposit))}
        ` : '<p style="color:var(--text-dim);font-size:0.82rem">No current tenant.</p>'}
      </div>
      <div class="detail-section" style="grid-column:1/-1">
        <h4>Latest Reading</h4>
        ${lastR ? `
          ${kv('Date', lastR.date)} ${kv('Water', fmt(lastR.water))} ${kv('Power', fmt(lastR.power)+' kWh')}
          ${kv('Rent Status', lastR.rentStatus||'—')} ${kv('Amount Paid', '$'+fmt(lastR.amountPaid))} ${kv('Notes', lastR.notes||'—')}
        ` : '<p style="color:var(--text-dim);font-size:0.82rem">No readings yet.</p>'}
      </div>
      <div class="detail-section" style="grid-column:1/-1">
        <h4>Recent Bills (last 6)</h4>
        ${bills.slice(0,6).length ? `<table><thead><tr><th>Month</th><th>Rent</th><th>Water</th><th>Power</th><th>Total</th><th>Status</th></tr></thead><tbody>
          ${bills.slice(0,6).map(b=>`<tr><td>${b.month}</td><td>$${fmt(b.rent)}</td><td>$${fmt(b.waterCost)}</td><td>$${fmt(b.powerCost)}</td><td><b>$${fmt(b.total)}</b></td><td><span class="badge ${b.paid?'badge-green':'badge-amber'}">${b.paid?'Paid':'Unpaid'}</span></td></tr>`).join('')}
        </tbody></table>` : '<p style="color:var(--text-dim);font-size:0.82rem">No bills yet.</p>'}
      </div>
    </div>`;
  openModal('roomDetailModal');
}

function kv(k, v) { return `<div class="detail-kv"><span class="detail-k">${k}</span><span class="detail-v">${esc(String(v||'—'))}</span></div>`; }

// ══════════════════════════════════════════════════════════════════════════════
// TENANTS
// ══════════════════════════════════════════════════════════════════════════════

async function loadTenants() {
  try {
    const snap = await db.collection('tenants').orderBy('createdAt', 'desc').get();
    state.tenants = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderTenants(state.tenants);
  } catch(e) { console.warn('Tenants load error:', e); }
}

function renderTenants(tenants) {
  const wrap = document.getElementById('tenantsTable');
  if (!tenants.length) { wrap.innerHTML = '<p class="empty-msg">No tenants recorded yet.</p>'; return; }
  wrap.innerHTML = `<table>
    <thead><tr><th>Name</th><th>Room</th><th>ID Number</th><th>Phone</th><th>Gender</th><th>Occupants</th><th>Move-in</th><th>Lease End</th><th>Actions</th></tr></thead>
    <tbody>${tenants.map(t => {
      const room = state.rooms.find(r => r.id === t.roomId);
      return `<tr>
        <td><b>${esc(t.name)}</b></td>
        <td>${room ? esc(room.name) : '<span style="color:var(--text-dim)">—</span>'}</td>
        <td>${esc(t.idNum||'—')}</td>
        <td>${esc(t.phone||'—')}</td>
        <td style="text-transform:capitalize">${t.gender||'—'}</td>
        <td>${t.occupants||1}</td>
        <td>${t.moveIn||'—'}</td>
        <td>${t.leaseEnd||'—'}</td>
        <td style="white-space:nowrap">
          <button class="btn-sm btn-secondary" onclick="editTenant('${t.id}')"><i class="fa-solid fa-pen"></i></button>
          <button class="btn-sm btn-danger" onclick="deleteTenant('${t.id}')"><i class="fa-solid fa-trash"></i></button>
        </td>
      </tr>`;
    }).join('')}</tbody></table>`;
}

function filterTenants() {
  const q = document.getElementById('tenantSearch').value.toLowerCase();
  renderTenants(state.tenants.filter(t =>
    t.name.toLowerCase().includes(q) || (t.idNum||'').toLowerCase().includes(q) ||
    (t.phone||'').includes(q) || (t.email||'').toLowerCase().includes(q)
  ));
}

function openAddTenantModal() {
  clearTenantForm();
  document.getElementById('tenantModalTitle').textContent = 'Add Tenant';
  populateTenantRoomDropdown();
  openModal('tenantModal');
}

function clearTenantForm() {
  ['editTenantId','tenantName','tenantIdNum','tenantPhone','tenantEmail',
   'tenantOccupants','tenantMoveIn','tenantLeaseEnd','tenantDeposit','tenantNotes'].forEach(i => {
    const el = document.getElementById(i); if (el) el.value = '';
  });
  document.getElementById('tenantGender').value = '';
  document.getElementById('docPreview').innerHTML = '';
  state.uploadedFiles = [];
}

function populateTenantRoomDropdown() {
  const sel = document.getElementById('tenantRoom');
  sel.innerHTML = '<option value="">Select room…</option>' +
    state.rooms.map(r => `<option value="${r.id}">${esc(r.name)}</option>`).join('');
}

function previewDocs() {
  const files = document.getElementById('tenantDocs').files;
  state.uploadedFiles = Array.from(files);
  const prev = document.getElementById('docPreview');
  prev.innerHTML = state.uploadedFiles.map(f =>
    `<div class="doc-preview-item"><i class="fa-solid fa-file"></i>${esc(f.name)}</div>`
  ).join('');
}

async function saveTenant() {
  const id   = document.getElementById('editTenantId').value;
  const name = document.getElementById('tenantName').value.trim();
  const idNum= document.getElementById('tenantIdNum').value.trim();
  const roomId = document.getElementById('tenantRoom').value;
  if (!name) { toast('Tenant name required', 'error'); return; }

  const data = {
    name, idNum,
    phone:     document.getElementById('tenantPhone').value.trim(),
    email:     document.getElementById('tenantEmail').value.trim(),
    gender:    document.getElementById('tenantGender').value,
    occupants: parseInt(document.getElementById('tenantOccupants').value) || 1,
    moveIn:    document.getElementById('tenantMoveIn').value,
    leaseEnd:  document.getElementById('tenantLeaseEnd').value,
    roomId,
    deposit:   parseFloat(document.getElementById('tenantDeposit').value) || 0,
    notes:     document.getElementById('tenantNotes').value.trim(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  };

  // Upload docs to Firebase Storage
  const docRefs = [];
  for (const file of state.uploadedFiles) {
    try {
      const ref  = storage.ref(`tenants/${name.replace(/\s+/g,'_')}_${Date.now()}_${file.name}`);
      await ref.put(file);
      const url  = await ref.getDownloadURL();
      docRefs.push({ name: file.name, url, type: file.type, uploadedAt: new Date().toISOString() });
    } catch(e) { console.warn('Upload failed for', file.name, e); }
  }
  if (docRefs.length) data.documents = docRefs;

  try {
    let tenantId = id;
    if (id) {
      await db.collection('tenants').doc(id).update(data);
    } else {
      data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
      const ref = await db.collection('tenants').add(data);
      tenantId = ref.id;
    }
    // Update room status to occupied if assigned
    if (roomId) await db.collection('rooms').doc(roomId).update({ status: 'occupied' });
    logActivity(`${id ? 'Updated' : 'Added'} tenant: ${name}`);
    toast(id ? 'Tenant updated' : 'Tenant added', 'success');
    closeModal('tenantModal');
    await loadTenants(); await loadRooms();
    renderRooms(state.rooms);
    refreshDashboard();
  } catch(e) { toast('Error saving tenant: ' + e.message, 'error'); }
}

function editTenant(id) {
  const t = state.tenants.find(x => x.id === id);
  if (!t) return;
  clearTenantForm();
  populateTenantRoomDropdown();
  document.getElementById('editTenantId').value = id;
  document.getElementById('tenantName').value      = t.name || '';
  document.getElementById('tenantIdNum').value     = t.idNum || '';
  document.getElementById('tenantPhone').value     = t.phone || '';
  document.getElementById('tenantEmail').value     = t.email || '';
  document.getElementById('tenantGender').value    = t.gender || '';
  document.getElementById('tenantOccupants').value = t.occupants || 1;
  document.getElementById('tenantMoveIn').value    = t.moveIn || '';
  document.getElementById('tenantLeaseEnd').value  = t.leaseEnd || '';
  document.getElementById('tenantRoom').value      = t.roomId || '';
  document.getElementById('tenantDeposit').value   = t.deposit || '';
  document.getElementById('tenantNotes').value     = t.notes || '';
  document.getElementById('tenantModalTitle').textContent = 'Edit Tenant';
  openModal('tenantModal');
}

async function deleteTenant(id) {
  const t = state.tenants.find(x => x.id === id);
  if (!confirm(`Remove tenant "${t?.name}"?`)) return;
  await db.collection('tenants').doc(id).delete();
  // Set room to vacant
  if (t?.roomId) await db.collection('rooms').doc(t.roomId).update({ status: 'vacant' });
  toast('Tenant removed', 'info');
  await loadTenants(); await loadRooms();
  renderRooms(state.rooms); refreshDashboard();
}

function getTenantName(roomId) {
  const t = state.tenants.find(t => t.roomId === roomId);
  return t ? esc(t.name) : '<span style="color:var(--text-dim)">Vacant</span>';
}

// ══════════════════════════════════════════════════════════════════════════════
// METER READINGS
// ══════════════════════════════════════════════════════════════════════════════

async function loadReadings() {
  try {
    const snap = await db.collection('readings').orderBy('createdAt','desc').get();
    state.readings = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderReadings(state.readings);
  } catch(e) { console.warn('Readings load error:', e); }
}

function renderReadings(readings) {
  const wrap = document.getElementById('readingsTable');
  if (!readings.length) { wrap.innerHTML = '<p class="empty-msg">No readings posted yet.</p>'; return; }
  wrap.innerHTML = `<table>
    <thead><tr><th>Date</th><th>Room</th><th>Water</th><th>Power (kWh)</th><th>Rent Status</th><th>Paid</th><th>Notes</th></tr></thead>
    <tbody>${readings.map(r => {
      const room = state.rooms.find(x => x.id === r.roomId);
      const badge = {paid:'badge-green', partial:'badge-amber', unpaid:'badge-red'}[r.rentStatus]||'badge-blue';
      return `<tr>
        <td>${r.date||'—'}</td>
        <td>${room ? esc(room.name) : '—'}</td>
        <td>${fmt(r.water)}</td>
        <td>${fmt(r.power)}</td>
        <td><span class="badge ${badge}">${r.rentStatus||'—'}</span></td>
        <td>$${fmt(r.amountPaid)}</td>
        <td style="color:var(--text-muted);max-width:180px">${esc(r.notes||'—')}</td>
      </tr>`;
    }).join('')}</tbody></table>`;
}

function filterReadings() {
  const v = document.getElementById('readingRoomFilter').value;
  renderReadings(v ? state.readings.filter(r => r.roomId === v) : state.readings);
}

function openReadingModal() {
  document.getElementById('readingDate').value = new Date().toISOString().slice(0,10);
  document.getElementById('prevReadingInfo').classList.add('hidden');
  openModal('readingModal');
}

async function loadPrevReading() {
  const roomId = document.getElementById('readingRoom').value;
  if (!roomId) return;
  const prev = state.readings.filter(r => r.roomId === roomId).sort((a,b) => (b.date||'').localeCompare(a.date||''))[0];
  const box = document.getElementById('prevReadingInfo');
  if (prev) {
    box.innerHTML = `<i class="fa-solid fa-circle-info"></i> Previous reading on <b>${prev.date}</b>: 
      Water <b>${fmt(prev.water)}</b>, Power <b>${fmt(prev.power)} kWh</b>`;
    box.classList.remove('hidden');
  } else {
    const room = state.rooms.find(r => r.id === roomId);
    box.innerHTML = `<i class="fa-solid fa-circle-info"></i> No previous reading. 
      Room initial readings — Water: <b>${fmt(room?.initWater)}</b>, Power: <b>${fmt(room?.initPower)} kWh</b>`;
    box.classList.remove('hidden');
  }
}

async function saveReading() {
  const roomId = document.getElementById('readingRoom').value;
  const date   = document.getElementById('readingDate').value;
  if (!roomId || !date) { toast('Room and date required', 'error'); return; }
  const data = {
    roomId, date,
    water:       parseFloat(document.getElementById('readingWater').value) || 0,
    power:       parseFloat(document.getElementById('readingPower').value) || 0,
    rentStatus:  document.getElementById('readingRentStatus').value,
    amountPaid:  parseFloat(document.getElementById('readingAmountPaid').value) || 0,
    notes:       document.getElementById('readingNotes').value.trim(),
    createdAt:   firebase.firestore.FieldValue.serverTimestamp()
  };
  try {
    await db.collection('readings').add(data);
    const room = state.rooms.find(r => r.id === roomId);
    logActivity(`Posted reading for ${room?.name||roomId} on ${date}`);
    toast('Reading saved', 'success');
    closeModal('readingModal');
    ['readingRoom','readingWater','readingPower','readingNotes','readingAmountPaid'].forEach(i => { document.getElementById(i).value = ''; });
    document.getElementById('prevReadingInfo').classList.add('hidden');
    await loadReadings();
    refreshDashboard();
  } catch(e) { toast('Error: ' + e.message, 'error'); }
}

// ══════════════════════════════════════════════════════════════════════════════
// BILLING
// ══════════════════════════════════════════════════════════════════════════════

async function loadBills() {
  try {
    const snap = await db.collection('bills').orderBy('createdAt','desc').get();
    state.bills = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderBills(state.bills);
  } catch(e) { console.warn('Bills load error:', e); }
}

function renderBills(bills) {
  const wrap = document.getElementById('billsTable');
  if (!bills.length) { wrap.innerHTML = '<p class="empty-msg">No bills generated yet.</p>'; return; }
  wrap.innerHTML = `<table>
    <thead><tr><th>Month</th><th>Room</th><th>Base Rent</th><th>Water Used</th><th>Water Cost</th><th>Power Used</th><th>Power Cost</th><th>Total</th><th>Status</th><th>Actions</th></tr></thead>
    <tbody>${bills.map(b => {
      const room = state.rooms.find(r => r.id === b.roomId);
      return `<tr>
        <td>${b.month||'—'}</td>
        <td>${room ? esc(room.name) : '—'}</td>
        <td>$${fmt(b.rent)}</td>
        <td>${fmt(b.waterUsed)} u</td>
        <td>$${fmt(b.waterCost)}</td>
        <td>${fmt(b.powerUsed)} kWh</td>
        <td>$${fmt(b.powerCost)}</td>
        <td><b>$${fmt(b.total)}</b></td>
        <td>
          <span class="badge ${b.paid?'badge-green':'badge-amber'}">${b.paid?'Paid':'Unpaid'}</span>
        </td>
        <td style="white-space:nowrap">
          ${!b.paid ? `<button class="btn-sm btn-primary" onclick="markPaid('${b.id}')"><i class="fa-solid fa-check"></i> Paid</button>` : ''}
          <button class="btn-sm btn-danger" onclick="deleteBill('${b.id}')"><i class="fa-solid fa-trash"></i></button>
        </td>
      </tr>`;
    }).join('')}</tbody></table>`;
}

function filterBills() {
  const v = document.getElementById('billingRoomFilter').value;
  renderBills(v ? state.bills.filter(b => b.roomId === v) : state.bills);
}

function openBillingModal() {
  const now = new Date();
  document.getElementById('billMonth').value = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;
  document.getElementById('billCalcBox').classList.remove('hidden');
  document.getElementById('billResult').classList.add('hidden');
  document.getElementById('saveBillBtn').disabled = true;
  state.currentBill = null;
  openModal('billingModal');
}

async function autofillBill() {
  const roomId = document.getElementById('billRoom').value;
  if (!roomId) return;
  const room = state.rooms.find(r => r.id === roomId);
  if (room) {
    document.getElementById('billBaseRent').value  = room.rent || 0;
    document.getElementById('billWaterRate').value = room.waterRate || 0;
    document.getElementById('billPowerRate').value = room.powerRate || 0;
    // Autofill init from last reading
    const prev = state.readings.filter(r=>r.roomId===roomId).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
    if (prev.length >= 2) {
      document.getElementById('billWaterInit').value = prev[1].water || 0;
      document.getElementById('billWaterFinal').value= prev[0].water || 0;
      document.getElementById('billPowerInit').value = prev[1].power || 0;
      document.getElementById('billPowerFinal').value= prev[0].power || 0;
    } else if (prev.length === 1) {
      document.getElementById('billWaterInit').value = room.initWater || 0;
      document.getElementById('billWaterFinal').value= prev[0].water || 0;
      document.getElementById('billPowerInit').value = room.initPower || 0;
      document.getElementById('billPowerFinal').value= prev[0].power || 0;
    } else {
      document.getElementById('billWaterInit').value = room.initWater || 0;
      document.getElementById('billPowerInit').value = room.initPower || 0;
    }
  }
}

function calculateBill() {
  const waterInit  = parseFloat(document.getElementById('billWaterInit').value)  || 0;
  const waterFinal = parseFloat(document.getElementById('billWaterFinal').value) || 0;
  const powerInit  = parseFloat(document.getElementById('billPowerInit').value)  || 0;
  const powerFinal = parseFloat(document.getElementById('billPowerFinal').value) || 0;
  const waterRate  = parseFloat(document.getElementById('billWaterRate').value)  || 0;
  const powerRate  = parseFloat(document.getElementById('billPowerRate').value)  || 0;
  const baseRent   = parseFloat(document.getElementById('billBaseRent').value)   || 0;

  const waterUsed  = Math.max(0, waterFinal - waterInit);
  const powerUsed  = Math.max(0, powerFinal - powerInit);
  const waterCost  = waterUsed  * waterRate;
  const powerCost  = powerUsed  * powerRate;
  const total      = baseRent + waterCost + powerCost;

  state.currentBill = { waterInit, waterFinal, waterUsed, waterRate, waterCost,
    powerInit, powerFinal, powerUsed, powerRate, powerCost, rent: baseRent, total };

  const res = document.getElementById('billResult');
  res.innerHTML = `
    <div class="bill-line"><span>Water: ${fmt(waterInit)} → ${fmt(waterFinal)} (${fmt(waterUsed)} units × $${fmt(waterRate)})</span><span>$${fmt(waterCost)}</span></div>
    <div class="bill-line"><span>Power: ${fmt(powerInit)} → ${fmt(powerFinal)} (${fmt(powerUsed)} kWh × $${fmt(powerRate)})</span><span>$${fmt(powerCost)}</span></div>
    <div class="bill-line"><span>Base Rent</span><span>$${fmt(baseRent)}</span></div>
    <div class="bill-line bill-total"><span>TOTAL DUE</span><span>$${fmt(total)}</span></div>`;
  res.classList.remove('hidden');
  document.getElementById('saveBillBtn').disabled = false;
}

async function saveBill() {
  if (!state.currentBill) return;
  const roomId = document.getElementById('billRoom').value;
  const month  = document.getElementById('billMonth').value;
  if (!roomId || !month) { toast('Room and month required', 'error'); return; }
  const data = { roomId, month, ...state.currentBill, paid: false, createdAt: firebase.firestore.FieldValue.serverTimestamp() };
  try {
    await db.collection('bills').add(data);
    const room = state.rooms.find(r => r.id === roomId);
    logActivity(`Generated bill for ${room?.name||roomId} — ${month} ($${fmt(state.currentBill.total)})`);
    toast('Bill saved', 'success');
    closeModal('billingModal');
    await loadBills(); refreshDashboard();
  } catch(e) { toast('Error: ' + e.message, 'error'); }
}

async function markPaid(id) {
  await db.collection('bills').doc(id).update({ paid: true });
  toast('Marked as paid', 'success');
  await loadBills(); refreshDashboard();
}

async function deleteBill(id) {
  if (!confirm('Delete this bill record?')) return;
  await db.collection('bills').doc(id).delete();
  toast('Bill deleted', 'info');
  await loadBills(); refreshDashboard();
}

// ══════════════════════════════════════════════════════════════════════════════
// HISTORY
// ══════════════════════════════════════════════════════════════════════════════

function filterHistory() {
  const roomId = document.getElementById('historyRoomFilter').value;
  const container = document.getElementById('historyContainer');
  if (!roomId) { container.innerHTML = '<p class="empty-msg">Select a room to view its full history.</p>'; return; }
  const room = state.rooms.find(r => r.id === roomId);
  const readings = state.readings.filter(r=>r.roomId===roomId).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  const bills    = state.bills.filter(b=>b.roomId===roomId).sort((a,b)=>(b.month||'').localeCompare(a.month||''));
  const tenant   = state.tenants.find(t=>t.roomId===roomId);
  const complaints = state.complaints.filter(c=>c.roomId===roomId).sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0));

  // Merge timeline
  const events = [
    ...readings.map(r=>({ type:'reading', date:r.date, icon:'fa-gauge',      data:r })),
    ...bills.map(b=>({    type:'bill',    date:b.month, icon:'fa-file-invoice-dollar', data:b })),
    ...complaints.map(c=>({type:'note',  date:c.date||'', icon:'fa-comment-dots', data:c }))
  ].sort((a,b)=>(b.date||'').localeCompare(a.date||''));

  if (!events.length) { container.innerHTML = `<p class="empty-msg">No history for ${esc(room?.name||roomId)} yet.</p>`; return; }

  container.innerHTML = `
    <div style="margin-bottom:1rem">
      <h3 style="font-size:1rem;font-weight:700">${esc(room?.name||roomId)} — Full History</h3>
      ${tenant ? `<p style="font-size:0.8rem;color:var(--text-muted);margin-top:0.25rem">Current tenant: <b>${esc(tenant.name)}</b></p>` : ''}
    </div>
    <div class="history-timeline">
      ${events.map(e => {
        let detail = '';
        if (e.type==='reading') detail = `
          <div class="history-data">
            ${hkv('Date', e.data.date)} ${hkv('Water', fmt(e.data.water))}
            ${hkv('Power', fmt(e.data.power)+' kWh')} ${hkv('Rent Status', e.data.rentStatus||'—')}
            ${hkv('Paid', '$'+fmt(e.data.amountPaid))} ${e.data.notes?hkv('Notes',e.data.notes):''}
          </div>`;
        else if (e.type==='bill') detail = `
          <div class="history-data">
            ${hkv('Month', e.data.month)} ${hkv('Rent', '$'+fmt(e.data.rent))}
            ${hkv('Water', fmt(e.data.waterInit)+'→'+fmt(e.data.waterFinal)+'('+fmt(e.data.waterUsed)+'u)')}
            ${hkv('Power', fmt(e.data.powerInit)+'→'+fmt(e.data.powerFinal)+'('+fmt(e.data.powerUsed)+'kWh)')}
            ${hkv('Total', '$'+fmt(e.data.total))} ${hkv('Status', e.data.paid?'Paid':'Unpaid')}
          </div>`;
        else detail = `<p style="font-size:0.82rem;color:var(--text-muted)">${esc(e.data.body||'')}</p>`;
        return `<div class="history-entry">
          <div class="history-dot"><i class="fa-solid ${e.icon}"></i></div>
          <div class="history-content">
            <div class="history-title">${e.type==='reading'?'Meter Reading':e.type==='bill'?'Monthly Bill':'Note/Complaint'}</div>
            <div class="history-date">${e.date||'—'}</div>
            ${detail}
          </div>
        </div>`;
      }).join('')}
    </div>`;
}

function hkv(k,v) { return `<div class="history-kv"><span class="history-k">${k}:</span><span class="history-v">${esc(String(v||'—'))}</span></div>`; }

// ══════════════════════════════════════════════════════════════════════════════
// COMPLAINTS / NOTES
// ══════════════════════════════════════════════════════════════════════════════

async function loadComplaints() {
  try {
    const snap = await db.collection('complaints').orderBy('createdAt','desc').get();
    state.complaints = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderComplaints(state.complaints);
  } catch(e) { console.warn('Complaints load error:', e); }
}

function renderComplaints(list) {
  const wrap = document.getElementById('complaintsContainer');
  if (!list.length) { wrap.innerHTML = '<p class="empty-msg">No notes or complaints yet.</p>'; return; }
  const typeColors = { note:'badge-blue', complaint:'badge-red', maintenance:'badge-amber', compliment:'badge-green' };
  const statusColors = { open:'badge-red', 'in-progress':'badge-amber', resolved:'badge-green' };
  wrap.innerHTML = list.map(c => {
    const room = state.rooms.find(r => r.id === c.roomId);
    return `<div class="complaint-card">
      <div class="complaint-top">
        <div>
          <div class="complaint-subject">${esc(c.subject||'(No subject)')}</div>
          <div class="complaint-meta">${room ? esc(room.name) : 'General'} &middot; ${c.date||'—'}</div>
        </div>
        <div class="complaint-badges">
          <span class="badge ${typeColors[c.type]||'badge-blue'}">${c.type||'note'}</span>
          <span class="badge ${statusColors[c.status]||'badge-blue'}">${c.status||'open'}</span>
        </div>
      </div>
      <div class="complaint-body">${esc(c.body||'')}</div>
      <div style="margin-top:0.6rem;display:flex;gap:0.4rem;flex-wrap:wrap">
        ${c.status!=='resolved' ? `<button class="btn-sm btn-primary" onclick="resolveComplaint('${c.id}')"><i class="fa-solid fa-check"></i> Resolve</button>` : ''}
        <button class="btn-sm btn-danger" onclick="deleteComplaint('${c.id}')"><i class="fa-solid fa-trash"></i></button>
      </div>
    </div>`;
  }).join('');
}

function filterComplaints() {
  const v = document.getElementById('complaintRoomFilter').value;
  renderComplaints(v ? state.complaints.filter(c => c.roomId === v) : state.complaints);
}

function openComplaintModal() { openModal('complaintModal'); }

async function saveComplaint() {
  const body = document.getElementById('complaintBody').value.trim();
  if (!body) { toast('Details required', 'error'); return; }
  const data = {
    roomId:  document.getElementById('complaintRoom').value,
    type:    document.getElementById('complaintType').value,
    subject: document.getElementById('complaintSubject').value.trim(),
    body,
    status:  document.getElementById('complaintStatus').value,
    date:    new Date().toISOString().slice(0,10),
    createdAt: firebase.firestore.FieldValue.serverTimestamp()
  };
  try {
    await db.collection('complaints').add(data);
    toast('Saved', 'success');
    closeModal('complaintModal');
    ['complaintRoom','complaintType','complaintSubject','complaintBody','complaintStatus'].forEach(i => {
      const el = document.getElementById(i); if (el) el.value = el.tagName==='SELECT' ? el.options[0].value : '';
    });
    await loadComplaints();
  } catch(e) { toast('Error: ' + e.message, 'error'); }
}

async function resolveComplaint(id) {
  await db.collection('complaints').doc(id).update({ status: 'resolved' });
  toast('Marked resolved', 'success');
  await loadComplaints();
}

async function deleteComplaint(id) {
  if (!confirm('Delete this record?')) return;
  await db.collection('complaints').doc(id).delete();
  await loadComplaints();
}

// ══════════════════════════════════════════════════════════════════════════════
// DOCUMENTS VIEW
// ══════════════════════════════════════════════════════════════════════════════

async function loadDocuments() {
  // Aggregate documents from all tenants
  state.documents = [];
  state.tenants.forEach(t => {
    if (t.documents?.length) {
      t.documents.forEach(d => state.documents.push({ ...d, tenantName: t.name, roomId: t.roomId }));
    }
  });
  renderDocs(state.documents);
}

function renderDocs(docs) {
  const wrap = document.getElementById('docsContainer');
  if (!docs.length) { wrap.innerHTML = '<p class="empty-msg">No documents uploaded. Add a tenant with documents to see them here.</p>'; return; }
  wrap.innerHTML = docs.map(d => {
    const room = state.rooms.find(r => r.id === d.roomId);
    const icon = d.type?.includes('pdf') ? 'fa-file-pdf' : d.type?.includes('image') ? 'fa-file-image' : 'fa-file';
    return `<div class="doc-card">
      <div class="doc-icon"><i class="fa-solid ${icon}"></i></div>
      <div>
        <div class="doc-name"><a href="${d.url}" target="_blank" style="color:var(--accent);text-decoration:none">${esc(d.name)}</a></div>
        <div class="doc-meta">${esc(d.tenantName)} · ${room ? esc(room.name) : '—'}</div>
        <div class="doc-meta">${d.uploadedAt ? new Date(d.uploadedAt).toLocaleDateString() : '—'}</div>
      </div>
    </div>`;
  }).join('');
}

function filterDocs() {
  const v = document.getElementById('docRoomFilter').value;
  renderDocs(v ? state.documents.filter(d => d.roomId === v) : state.documents);
}

// ══════════════════════════════════════════════════════════════════════════════
// DASHBOARD
// ══════════════════════════════════════════════════════════════════════════════

function refreshDashboard() {
  const total    = state.rooms.length;
  const occupied = state.rooms.filter(r => r.status === 'occupied').length;
  const vacant   = total - occupied;
  const unpaidBills = state.bills.filter(b => !b.paid);
  const revenue  = state.bills.filter(b => b.paid).reduce((sum,b) => sum + (b.total||0), 0);

  document.getElementById('stat-rooms').textContent    = total;
  document.getElementById('stat-occupied').textContent = occupied;
  document.getElementById('stat-vacant').textContent   = vacant;
  document.getElementById('stat-revenue').textContent  = '$' + fmt(revenue);

  // Recent activity
  renderActivity();

  // Pending
  const pend = document.getElementById('pendingPayments');
  if (!unpaidBills.length) { pend.innerHTML = '<p class="empty-msg">All bills settled. ✓</p>'; }
  else pend.innerHTML = unpaidBills.slice(0,8).map(b => {
    const room = state.rooms.find(r => r.id === b.roomId);
    return `<div class="pending-item">
      <div class="pending-room">${room ? esc(room.name) : '—'} — ${b.month}</div>
      <div class="pending-amt">$${fmt(b.total)} due</div>
    </div>`;
  }).join('');
}

// Simulated activity log (stored in localStorage for session)
let activityLog = JSON.parse(localStorage.getItem('rl_activity') || '[]');
function logActivity(msg) {
  activityLog.unshift({ msg, time: new Date().toISOString() });
  if (activityLog.length > 30) activityLog = activityLog.slice(0,30);
  localStorage.setItem('rl_activity', JSON.stringify(activityLog));
  renderActivity();
}
function renderActivity() {
  const el = document.getElementById('recentActivity');
  if (!activityLog.length) { el.innerHTML = '<p class="empty-msg">No recent activity.</p>'; return; }
  el.innerHTML = activityLog.slice(0,10).map(a => `
    <div class="activity-item">
      <div class="activity-dot"></div>
      <div class="activity-text">${esc(a.msg)}</div>
      <div class="activity-time">${timeAgo(a.time)}</div>
    </div>`).join('');
}

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 60000) return 'just now';
  if (diff < 3600000) return Math.floor(diff/60000) + 'm ago';
  if (diff < 86400000) return Math.floor(diff/3600000) + 'h ago';
  return Math.floor(diff/86400000) + 'd ago';
}

// ══════════════════════════════════════════════════════════════════════════════
// DROPDOWNS — populate room selects
// ══════════════════════════════════════════════════════════════════════════════

function populateRoomDropdowns() {
  const options = '<option value="">All Rooms</option>' + state.rooms.map(r => `<option value="${r.id}">${esc(r.name)}</option>`).join('');
  const blankOptions = '<option value="">Select room…</option>' + state.rooms.map(r => `<option value="${r.id}">${esc(r.name)}</option>`).join('');
  const complaintOpt = '<option value="">General (no room)</option>' + state.rooms.map(r => `<option value="${r.id}">${esc(r.name)}</option>`).join('');

  ['readingRoomFilter','billingRoomFilter','historyRoomFilter','complaintRoomFilter','docRoomFilter'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = options;
  });
  ['readingRoom','billRoom'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = blankOptions;
  });
  const cRoom = document.getElementById('complaintRoom');
  if (cRoom) cRoom.innerHTML = complaintOpt;

  // Reload docs since tenants may have updated
  loadDocuments();
}

// ══════════════════════════════════════════════════════════════════════════════
// HELPERS
// ══════════════════════════════════════════════════════════════════════════════

function esc(str) {
  if (str == null) return '';
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function fmt(n, decimals=2) {
  const num = parseFloat(n);
  if (isNaN(num)) return '0.00';
  return num.toFixed(decimals);
}

function toast(msg, type='info') {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = `toast ${type}`;
  el.classList.remove('hidden');
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.add('hidden'), 3000);
}

// Close modal on overlay click
document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', e => {
    if (e.target === overlay) overlay.classList.remove('open');
  });
});
