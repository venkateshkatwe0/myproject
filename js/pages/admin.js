/**
 * ============================================================================
 * Vehicle Parking Permit Register - Administrator Portal Scripts
 * Engine 2: Interface & Access (Frontend)
 * ============================================================================
 * Handles Modules 11 (Step 10) and Module 12 Reports/Payments (Step 11).
 */

(function (window, document) {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    const page = document.body.getAttribute('data-page');
    if (!page || !window.AppUI) return;

    const map = {
      'admin-dashboard': { nav: 'dashboard', title: 'Administrator Dashboard', init: initAdminDashboard },
      'admin-users': { nav: 'users', title: 'Manage Users', init: initAdminUsers },
      'admin-vehicles': { nav: 'vehicles', title: 'Manage Vehicles', init: initAdminVehicles },
      'admin-zones': { nav: 'zones', title: 'Manage Parking Zones', init: initAdminZones },
      'admin-slots': { nav: 'slots', title: 'Manage Parking Slots', init: initAdminSlots },
      'admin-tariffs': { nav: 'tariffs', title: 'Manage Tariffs', init: initAdminTariffs },
      'admin-bookings': { nav: 'bookings', title: 'Manage Bookings', init: initAdminBookings },
      'admin-sessions': { nav: 'sessions', title: 'Parking Sessions', init: initAdminSessions },
      'admin-audit': { nav: 'audit', title: 'Audit Logs', init: initAdminAudit }
    };

    const cfg = map[page];
    if (!cfg) return;

    const currentUser = window.AppUI.renderDashboardShell({
      role: 'Administrator',
      activeNav: cfg.nav,
      pageTitle: cfg.title
    });
    if (currentUser && typeof cfg.init === 'function') {
      cfg.init(currentUser);
    }
  });

  function setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  /* ========================================================================
   * ADMIN DASHBOARD
   * ======================================================================== */
  async function initAdminDashboard() {
    try {
      const [slots, zones, sessions, payments, audits] = await Promise.all([
        window.API.slots.list(),
        window.API.zones.list(),
        window.API.sessions.list(),
        window.API.payments.list(),
        window.API.auditLogs.list()
      ]);

      const avail = slots.filter(function (s) { return s.status === 'Available'; }).length;
      const occ = slots.filter(function (s) { return s.status === 'Occupied'; }).length;
      const res = slots.filter(function (s) { return s.status === 'Reserved'; }).length;
      const unavail = slots.filter(function (s) { return s.status === 'Unavailable'; }).length;
      const activeSes = sessions.filter(function (s) { return s.status === 'Active'; });
      const revenue = payments
        .filter(function (p) { return p.paymentStatus === 'Successful'; })
        .reduce(function (sum, p) { return sum + Number(p.amount || 0); }, 0);
      const pendingPay = payments.filter(function (p) { return p.paymentStatus === 'Pending'; }).length;

      setText('admKpiTotalCapacity', slots.length);
      setText('admKpiAvailable', avail);
      setText('admKpiOccupied', occ);
      setText('admKpiReserved', res);
      setText('admKpiActiveSessions', activeSes.length);
      setText('admKpiRevenue', window.AppUI.formatCurrency(revenue));
      setText('admKpiPendingPay', pendingPay);
      setText('admKpiUnavailable', unavail);

      const zoneBody = document.getElementById('admZoneSummaryBody');
      if (zoneBody) {
        zoneBody.innerHTML = zones.map(function (z) {
          const zs = slots.filter(function (s) { return s.zoneId === z.zoneId; });
          return '<tr>' +
            '<td><div class="fw-semibold">' + window.AppUI.escapeHtml(z.name) + '</div><div class="small text-muted">' + window.AppUI.escapeHtml(z.code) + '</div></td>' +
            '<td class="fw-bold text-success tabular-nums">' + zs.filter(function (s) { return s.status === 'Available'; }).length + '</td>' +
            '<td class="fw-bold text-danger tabular-nums">' + zs.filter(function (s) { return s.status === 'Occupied'; }).length + '</td>' +
            '<td class="fw-bold tabular-nums" style="color:#ea580c;">' + zs.filter(function (s) { return s.status === 'Reserved'; }).length + '</td>' +
            '<td class="fw-bold text-secondary tabular-nums">' + zs.filter(function (s) { return s.status === 'Unavailable'; }).length + '</td>' +
          '</tr>';
        }).join('');
      }

      const auditFeed = document.getElementById('admRecentAuditFeed');
      if (auditFeed) {
        auditFeed.innerHTML = '<div class="list-group list-group-flush">' +
          audits.slice(0, 4).map(function (a) {
            return '<div class="list-group-item px-0 py-2">' +
              '<div class="d-flex justify-content-between small">' +
                '<span class="fw-bold text-primary">' + window.AppUI.escapeHtml(a.action) + '</span>' +
                '<span class="text-muted tabular-nums">' + window.AppUI.formatDateTime(a.timestamp) + '</span>' +
              '</div>' +
              '<div class="small">' + window.AppUI.escapeHtml(a.actor) + ' &bull; Target: <strong>' + window.AppUI.escapeHtml(a.targetId) + '</strong></div>' +
              '<div class="small text-muted">' + window.AppUI.escapeHtml(a.reason) + '</div>' +
            '</div>';
          }).join('') +
        '</div>';
      }

      const sesBody = document.getElementById('admActiveSessionsBody');
      if (sesBody) {
        if (activeSes.length === 0) {
          sesBody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-3">No active sessions right now.</td></tr>';
        } else {
          sesBody.innerHTML = activeSes.map(function (s) {
            return '<tr>' +
              '<td class="fw-bold tabular-nums">' + window.AppUI.escapeHtml(s.sessionId) + '</td>' +
              '<td class="tabular-nums">' + window.AppUI.escapeHtml(s.registrationNo) + ' (' + window.AppUI.escapeHtml(s.vehicleType) + ')</td>' +
              '<td>' + window.AppUI.escapeHtml(s.driverName) + '</td>' +
              '<td>' + window.AppUI.escapeHtml(s.slotCode + ' — ' + s.zoneName) + '</td>' +
              '<td class="small tabular-nums">' + window.AppUI.formatDateTime(s.entryTime) + '</td>' +
              '<td>' + window.AppUI.statusBadge(s.status) + '</td>' +
            '</tr>';
          }).join('');
        }
      }
    } catch (err) {
      window.AppUI.showToast('Load Error', err.message, 'danger');
    }
  }

  /* ========================================================================
   * MANAGE USERS
   * ======================================================================== */
  async function initAdminUsers(adminUser) {
    const tbody = document.getElementById('admUsersBody');
    const searchEl = document.getElementById('admUserSearch');
    const roleEl = document.getElementById('admUserRoleFilter');
    const statusEl = document.getElementById('admUserStatusFilter');
    if (!tbody) return;

    let users = [];
    async function load() {
      users = await window.API.users.list();
      render();
    }

    function render() {
      const q = (searchEl.value || '').trim().toLowerCase();
      const rVal = roleEl.value;
      const sVal = statusEl.value;

      const filtered = users.filter(function (u) {
        const matchQ = !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || (u.phone || '').includes(q);
        const matchR = rVal === 'All' || u.role === rVal;
        const matchS = sVal === 'All' || u.status === sVal;
        return matchQ && matchR && matchS;
      });
      setText('admUsersCaption', 'Showing ' + filtered.length + ' of ' + users.length + ' user accounts');

      tbody.innerHTML = filtered.map(function (u) {
        const isActive = u.status === 'Active';
        return '<tr>' +
          '<td class="fw-bold tabular-nums">#' + u.userId + '</td>' +
          '<td><div class="fw-semibold">' + window.AppUI.escapeHtml(u.name) + '</div><div class="small text-muted">' + window.AppUI.escapeHtml(u.email) + ' &bull; ' + window.AppUI.escapeHtml(u.phone) + '</div></td>' +
          '<td>' +
            '<select class="form-select form-select-sm" style="max-width: 190px;" data-role-user="' + u.userId + '">' +
              '<option value="Driver"' + (u.role === 'Driver' ? ' selected' : '') + '>Driver</option>' +
              '<option value="Parking Attendant"' + (u.role === 'Parking Attendant' ? ' selected' : '') + '>Parking Attendant</option>' +
              '<option value="Administrator"' + (u.role === 'Administrator' ? ' selected' : '') + '>Administrator</option>' +
            '</select>' +
          '</td>' +
          '<td>' + window.AppUI.statusBadge(u.status) + '</td>' +
          '<td class="text-end">' +
            '<button type="button" class="btn btn-sm btn-outline-' + (isActive ? 'danger' : 'success') + '" data-toggle-user="' + u.userId + '" data-next-status="' + (isActive ? 'Inactive' : 'Active') + '">' +
              (isActive ? 'Deactivate' : 'Activate') +
            '</button>' +
          '</td>' +
        '</tr>';
      }).join('');
    }

    tbody.addEventListener('change', async function (e) {
      const sel = e.target.closest('select[data-role-user]');
      if (!sel) return;
      const id = sel.getAttribute('data-role-user');
      await window.API.users.updateRole(id, sel.value, adminUser);
      window.AppUI.showToast('Role Updated', 'User role changed and audit event logged.', 'success');
      await load();
    });

    tbody.addEventListener('click', async function (e) {
      const btn = e.target.closest('button[data-toggle-user]');
      if (!btn) return;
      const id = btn.getAttribute('data-toggle-user');
      const nextStatus = btn.getAttribute('data-next-status');
      await window.API.users.updateStatus(id, nextStatus, adminUser);
      window.AppUI.showToast('Account Status Updated', 'Account set to ' + nextStatus + '.', 'info');
      await load();
    });

    [searchEl, roleEl, statusEl].forEach(function (el) {
      el.addEventListener('input', render);
      el.addEventListener('change', render);
    });
    await load();
  }

  /* ========================================================================
   * MANAGE VEHICLES
   * ======================================================================== */
  async function initAdminVehicles() {
    const tbody = document.getElementById('admVehiclesBody');
    const searchEl = document.getElementById('admVehicleSearch');
    const typeEl = document.getElementById('admVehicleTypeFilter');
    if (!tbody) return;

    const vehicles = await window.API.vehicles.list();

    function render() {
      const q = (searchEl.value || '').trim().toLowerCase();
      const tVal = typeEl.value;
      const filtered = vehicles.filter(function (v) {
        const matchT = tVal === 'All' || v.type === tVal;
        const matchQ = !q || v.registrationNo.toLowerCase().includes(q) || (v.ownerName || '').toLowerCase().includes(q) || (v.makeModel || '').toLowerCase().includes(q);
        return matchT && matchQ;
      });
      setText('admVehiclesCaption', 'Showing ' + filtered.length + ' of ' + vehicles.length + ' registered vehicles');

      tbody.innerHTML = filtered.map(function (v) {
        return '<tr>' +
          '<td class="fw-bold tabular-nums">' + window.AppUI.escapeHtml(v.registrationNo) + '</td>' +
          '<td><span class="badge bg-primary-subtle text-primary">' + window.AppUI.escapeHtml(v.type) + '</span></td>' +
          '<td><div>' + window.AppUI.escapeHtml(v.makeModel) + '</div><div class="small text-muted">' + window.AppUI.escapeHtml(v.colour) + '</div></td>' +
          '<td><div>' + window.AppUI.escapeHtml(v.ownerName) + '</div><div class="small text-muted tabular-nums">' + window.AppUI.escapeHtml(v.ownerPhone) + '</div></td>' +
          '<td>' + (v.hasActiveSession ? window.AppUI.statusBadge('Active') : '<span class="status-pill status-available">Idle</span>') + '</td>' +
        '</tr>';
      }).join('');
    }

    searchEl.addEventListener('input', render);
    typeEl.addEventListener('change', render);
    render();
  }

  /* ========================================================================
   * MANAGE ZONES
   * ======================================================================== */
  async function initAdminZones(adminUser) {
    const tbody = document.getElementById('admZonesBody');
    const form = document.getElementById('createZoneForm');
    if (!tbody) return;

    async function load() {
      const [zones, slots] = await Promise.all([window.API.zones.list(), window.API.slots.list()]);
      tbody.innerHTML = zones.map(function (z) {
        const zs = slots.filter(function (s) { return s.zoneId === z.zoneId; });
        const avail = zs.filter(function (s) { return s.status === 'Available'; }).length;
        return '<tr>' +
          '<td class="fw-bold tabular-nums">' + window.AppUI.escapeHtml(z.code) + '</td>' +
          '<td><div class="fw-semibold">' + window.AppUI.escapeHtml(z.name) + '</div><div class="small text-muted">' + window.AppUI.escapeHtml(z.location) + '</div></td>' +
          '<td class="tabular-nums">' + zs.length + ' / ' + z.capacity + '</td>' +
          '<td class="fw-bold text-success tabular-nums">' + avail + '</td>' +
          '<td>' + window.AppUI.statusBadge(z.status) + '</td>' +
        '</tr>';
      }).join('');
    }

    if (form) {
      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        try {
          await window.API.zones.create({
            code: document.getElementById('zoneCodeInput').value,
            name: document.getElementById('zoneNameInput').value,
            location: document.getElementById('zoneLocationInput').value,
            capacity: document.getElementById('zoneCapacityInput').value
          }, adminUser);
          form.reset();
          window.AppUI.showToast('Zone Created', 'New parking zone added.', 'success');
          await load();
        } catch (err) {
          window.AppUI.showToast('Create Failed', err.message, 'danger');
        }
      });
    }
    await load();
  }

  /* ========================================================================
   * MANAGE SLOTS
   * ======================================================================== */
  async function initAdminSlots(adminUser) {
    const tbody = document.getElementById('admSlotsBody');
    const form = document.getElementById('createSlotForm');
    const newZoneEl = document.getElementById('newSlotZone');
    const filterZoneEl = document.getElementById('admSlotZoneFilter');
    const filterStatusEl = document.getElementById('admSlotStatusFilter');
    if (!tbody) return;

    let slots = [];
    async function load() {
      const results = await Promise.all([window.API.zones.list(), window.API.slots.list()]);
      const zones = results[0];
      slots = results[1];

      if (newZoneEl && newZoneEl.options.length === 0) {
        newZoneEl.innerHTML = zones.map(function (z) {
          return '<option value="' + z.zoneId + '">' + window.AppUI.escapeHtml(z.name) + '</option>';
        }).join('');
      }
      if (filterZoneEl && filterZoneEl.options.length === 0) {
        filterZoneEl.innerHTML = '<option value="All">All Zones</option>' + zones.map(function (z) {
          return '<option value="' + z.zoneId + '">' + window.AppUI.escapeHtml(z.name) + '</option>';
        }).join('');
      }
      render();
    }

    function render() {
      const zVal = filterZoneEl.value;
      const sVal = filterStatusEl.value;
      const filtered = slots.filter(function (s) {
        return (zVal === 'All' || s.zoneId === zVal) && (sVal === 'All' || s.status === sVal);
      });
      tbody.innerHTML = filtered.map(function (s) {
        let actionBtn = '<span class="text-muted small">In use</span>';
        if (s.status === 'Available') {
          actionBtn = '<button type="button" class="btn btn-outline-secondary btn-sm" data-slot-toggle="' + s.slotId + '" data-next="Unavailable">Disable</button>';
        } else if (s.status === 'Unavailable') {
          actionBtn = '<button type="button" class="btn btn-outline-success btn-sm" data-slot-toggle="' + s.slotId + '" data-next="Available">Enable</button>';
        }
        return '<tr>' +
          '<td class="fw-bold tabular-nums">' + window.AppUI.escapeHtml(s.slotCode) + '</td>' +
          '<td class="small">' + window.AppUI.escapeHtml(s.zoneName) + '</td>' +
          '<td>' + window.AppUI.escapeHtml(s.slotType) + '</td>' +
          '<td>' + window.AppUI.statusBadge(s.status) + '</td>' +
          '<td class="text-end">' + actionBtn + '</td>' +
        '</tr>';
      }).join('');
    }

    if (form) {
      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        try {
          await window.API.slots.create({
            zoneId: newZoneEl.value,
            slotCode: document.getElementById('newSlotCode').value,
            slotType: document.getElementById('newSlotType').value,
            status: document.getElementById('newSlotStatus').value
          }, adminUser);
          form.reset();
          window.AppUI.showToast('Slot Added', 'New parking slot created.', 'success');
          await load();
        } catch (err) {
          window.AppUI.showToast('Create Failed', err.message, 'danger');
        }
      });
    }

    tbody.addEventListener('click', async function (e) {
      const btn = e.target.closest('button[data-slot-toggle]');
      if (!btn) return;
      await window.API.slots.updateStatus(
        btn.getAttribute('data-slot-toggle'),
        btn.getAttribute('data-next'),
        'Admin slot maintenance status update',
        adminUser
      );
      window.AppUI.showToast('Slot Updated', 'Operational status changed.', 'info');
      await load();
    });

    filterZoneEl.addEventListener('change', render);
    filterStatusEl.addEventListener('change', render);
    await load();
  }

  /* ========================================================================
   * MANAGE TARIFFS
   * ======================================================================== */
  async function initAdminTariffs(adminUser) {
    const tbody = document.getElementById('admTariffsBody');
    const form = document.getElementById('editTariffForm');
    if (!tbody) return;

    let tariffs = [];
    async function load() {
      tariffs = await window.API.tariffs.list();
      tbody.innerHTML = tariffs.map(function (t) {
        return '<tr>' +
          '<td class="fw-bold">' + window.AppUI.escapeHtml(t.vehicleType) + '</td>' +
          '<td class="tabular-nums">' + window.AppUI.formatCurrency(t.baseCharge) + '</td>' +
          '<td class="tabular-nums">' + window.AppUI.formatCurrency(t.hourlyRate) + ' / hr</td>' +
          '<td class="tabular-nums">' + t.gracePeriodMinutes + ' mins</td>' +
          '<td><span class="badge bg-light text-dark border">' + window.AppUI.escapeHtml(t.version) + '</span></td>' +
          '<td>' + window.AppUI.statusBadge(t.status) + '</td>' +
          '<td class="text-end"><button type="button" class="btn btn-outline-primary btn-sm" data-edit-tariff="' + t.tariffId + '"><i class="bi bi-pencil me-1"></i>Edit</button></td>' +
        '</tr>';
      }).join('');
    }

    tbody.addEventListener('click', function (e) {
      const btn = e.target.closest('button[data-edit-tariff]');
      if (!btn) return;
      const t = tariffs.find(function (item) { return item.tariffId === btn.getAttribute('data-edit-tariff'); });
      if (!t) return;
      document.getElementById('editTariffId').value = t.tariffId;
      document.getElementById('editTariffType').value = t.vehicleType;
      document.getElementById('editTariffBase').value = t.baseCharge;
      document.getElementById('editTariffHourly').value = t.hourlyRate;
      document.getElementById('editTariffGrace').value = t.gracePeriodMinutes;
      document.getElementById('editTariffVersion').value = t.version;
      new window.bootstrap.Modal(document.getElementById('editTariffModal')).show();
    });

    if (form) {
      form.addEventListener('submit', async function (e) {
        e.preventDefault();
        await window.API.tariffs.update(document.getElementById('editTariffId').value, {
          baseCharge: document.getElementById('editTariffBase').value,
          hourlyRate: document.getElementById('editTariffHourly').value,
          gracePeriodMinutes: document.getElementById('editTariffGrace').value,
          version: document.getElementById('editTariffVersion').value
        }, adminUser);
        const modal = window.bootstrap.Modal.getInstance(document.getElementById('editTariffModal'));
        if (modal) modal.hide();
        window.AppUI.showToast('Tariff Saved', 'Tariff updated and audit log recorded.', 'success');
        await load();
      });
    }

    await load();
  }

  /* ========================================================================
   * MANAGE BOOKINGS / PERMIT APPROVALS
   * ======================================================================== */
  async function initAdminBookings(adminUser) {
    const tbody = document.getElementById('admBookingsBody');
    const searchEl = document.getElementById('admBookingSearch');
    const statusEl = document.getElementById('admBookingStatusFilter');
    if (!tbody) return;

    let bookings = [];
    async function load() {
      bookings = await window.API.bookings.list();
      render();
    }

    function render() {
      const q = (searchEl.value || '').trim().toLowerCase();
      const sVal = statusEl.value;
      const filtered = bookings.filter(function (b) {
        const matchS = sVal === 'All' || b.status === sVal;
        const matchQ = !q || b.bookingId.toLowerCase().includes(q) || b.registrationNo.toLowerCase().includes(q) || b.driverName.toLowerCase().includes(q);
        return matchS && matchQ;
      });
      setText('admBookingsCaption', 'Showing ' + filtered.length + ' of ' + bookings.length + ' booking/permit requests');

      tbody.innerHTML = filtered.map(function (b) {
        let actions = '<span class="text-muted small">—</span>';
        if (b.status === 'Pending') {
          actions =
            '<button type="button" class="btn btn-success btn-sm me-1" data-bk-approve="' + b.bookingId + '">Approve</button>' +
            '<button type="button" class="btn btn-outline-danger btn-sm" data-bk-cancel="' + b.bookingId + '">Reject</button>';
        } else if (b.status === 'Confirmed') {
          actions = '<button type="button" class="btn btn-outline-danger btn-sm" data-bk-cancel="' + b.bookingId + '">Cancel</button>';
        }
        return '<tr>' +
          '<td class="fw-bold tabular-nums">' + window.AppUI.escapeHtml(b.bookingId) + '</td>' +
          '<td><div class="fw-semibold">' + window.AppUI.escapeHtml(b.driverName) + '</div><div class="small text-muted tabular-nums">' + window.AppUI.escapeHtml(b.registrationNo + ' (' + b.vehicleType + ')') + '</div></td>' +
          '<td><div class="fw-semibold">' + window.AppUI.escapeHtml(b.slotCode) + '</div><div class="small text-muted">' + window.AppUI.escapeHtml(b.zoneName) + '</div></td>' +
          '<td class="small tabular-nums">' + window.AppUI.formatDateTime(b.arrivalTime) + '<br>' + window.AppUI.formatDateTime(b.departureTime) + '</td>' +
          '<td>' + window.AppUI.statusBadge(b.status) + '</td>' +
          '<td class="text-end text-nowrap">' + actions + '</td>' +
        '</tr>';
      }).join('');
    }

    tbody.addEventListener('click', async function (e) {
      const approveBtn = e.target.closest('button[data-bk-approve]');
      const cancelBtn = e.target.closest('button[data-bk-cancel]');
      if (approveBtn) {
        await window.API.bookings.approve(approveBtn.getAttribute('data-bk-approve'), adminUser);
        window.AppUI.showToast('Permit Approved', 'Booking confirmed and driver notified.', 'success');
        await load();
      } else if (cancelBtn) {
        const id = cancelBtn.getAttribute('data-bk-cancel');
        const ok = await window.AppUI.confirmAction({
          title: 'Cancel / Reject Booking',
          message: 'Proceed with cancelling booking ' + id + '?',
          confirmText: 'Confirm Cancel',
          confirmVariant: 'danger'
        });
        if (!ok) return;
        await window.API.bookings.cancel(id, adminUser);
        window.AppUI.showToast('Booking Cancelled', id + ' cancelled and logged.', 'warning');
        await load();
      }
    });

    searchEl.addEventListener('input', render);
    statusEl.addEventListener('change', render);
    await load();
  }

  /* ========================================================================
   * PARKING SESSIONS
   * ======================================================================== */
  async function initAdminSessions() {
    const tbody = document.getElementById('admSessionsBody');
    const searchEl = document.getElementById('admSessionSearch');
    const statusEl = document.getElementById('admSessionStatusFilter');
    if (!tbody) return;

    const sessions = await window.API.sessions.list();

    function render() {
      const q = (searchEl.value || '').trim().toLowerCase();
      const sVal = statusEl.value;
      const filtered = sessions.filter(function (s) {
        const matchS = sVal === 'All' || s.status === sVal;
        const matchQ = !q || s.sessionId.toLowerCase().includes(q) || s.registrationNo.toLowerCase().includes(q) || s.slotCode.toLowerCase().includes(q);
        return matchS && matchQ;
      });
      setText('admSessionsCaption', 'Showing ' + filtered.length + ' of ' + sessions.length + ' parking sessions');

      tbody.innerHTML = filtered.map(function (s) {
        return '<tr>' +
          '<td class="fw-bold tabular-nums">' + window.AppUI.escapeHtml(s.sessionId) + '</td>' +
          '<td><div class="fw-semibold tabular-nums">' + window.AppUI.escapeHtml(s.registrationNo) + '</div><div class="small text-muted">' + window.AppUI.escapeHtml(s.driverName + ' • ' + s.vehicleType) + '</div></td>' +
          '<td><div class="fw-semibold">' + window.AppUI.escapeHtml(s.slotCode) + '</div><div class="small text-muted">' + window.AppUI.escapeHtml(s.zoneName) + '</div></td>' +
          '<td class="small tabular-nums">' + window.AppUI.formatDateTime(s.entryTime) + '<br>' + window.AppUI.formatDateTime(s.exitTime) + '</td>' +
          '<td class="fw-semibold tabular-nums">' + (s.status === 'Active' ? 'Running' : window.AppUI.formatCurrency(s.calculatedFee)) + '</td>' +
          '<td>' + window.AppUI.statusBadge(s.paymentStatus) + (s.receiptNo ? '<div class="small text-muted tabular-nums">' + window.AppUI.escapeHtml(s.receiptNo) + '</div>' : '') + '</td>' +
          '<td>' + window.AppUI.statusBadge(s.status) + '</td>' +
        '</tr>';
      }).join('');
    }

    searchEl.addEventListener('input', render);
    statusEl.addEventListener('change', render);
    render();
  }

  /* ========================================================================
   * AUDIT LOGS
   * ======================================================================== */
  async function initAdminAudit() {
    const tbody = document.getElementById('admAuditBody');
    const searchEl = document.getElementById('admAuditSearch');
    if (!tbody) return;

    const logs = await window.API.auditLogs.list();

    function render() {
      const q = (searchEl.value || '').trim().toLowerCase();
      const filtered = logs.filter(function (a) {
        return !q ||
          a.action.toLowerCase().includes(q) ||
          a.actor.toLowerCase().includes(q) ||
          a.targetId.toLowerCase().includes(q) ||
          (a.reason || '').toLowerCase().includes(q);
      });
      setText('admAuditCaption', 'Showing ' + filtered.length + ' audit event(s)');

      tbody.innerHTML = filtered.map(function (a) {
        return '<tr>' +
          '<td class="fw-bold tabular-nums">' + window.AppUI.escapeHtml(a.eventId) + '</td>' +
          '<td class="small tabular-nums">' + window.AppUI.formatDateTime(a.timestamp) + '</td>' +
          '<td><div class="fw-semibold">' + window.AppUI.escapeHtml(a.actor) + '</div><div class="small text-muted">' + window.AppUI.escapeHtml(a.actorRole) + '</div></td>' +
          '<td><span class="badge bg-primary-subtle text-primary">' + window.AppUI.escapeHtml(a.action) + '</span></td>' +
          '<td class="fw-medium">' + window.AppUI.escapeHtml(a.targetId) + '</td>' +
          '<td class="small text-muted">' + window.AppUI.escapeHtml(a.reason) + '</td>' +
        '</tr>';
      }).join('');
    }

    searchEl.addEventListener('input', render);
    render();
  }
})(window, document);
