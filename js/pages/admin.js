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
      'admin-reports': { nav: 'reports', title: 'Reports & Payment Interface', init: initAdminReports },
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
      try {
        await window.API.users.updateRole(id, sel.value, adminUser);
        window.AppUI.showToast('Role Updated', 'User role changed and audit event logged.', 'success');
      } catch (err) {
        window.AppUI.showToast('Action Notice', err.message, 'warning');
      }
      await load();
    });

    tbody.addEventListener('click', async function (e) {
      const btn = e.target.closest('button[data-toggle-user]');
      if (!btn) return;
      const id = btn.getAttribute('data-toggle-user');
      const nextStatus = btn.getAttribute('data-next-status');
      try {
        await window.API.users.updateStatus(id, nextStatus, adminUser);
        window.AppUI.showToast('Account Status Updated', 'Account set to ' + nextStatus + '.', 'info');
      } catch (err) {
        window.AppUI.showToast('Update Failed', err.message, 'danger');
      }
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
        window.Validation.clearFormValidation(form);
        const codeEl = document.getElementById('zoneCodeInput');
        const nameEl = document.getElementById('zoneNameInput');
        const locEl = document.getElementById('zoneLocationInput');
        const capEl = document.getElementById('zoneCapacityInput');
        let valid = true;
        if (!window.Validation.isRequired(codeEl.value)) {
          window.Validation.setFieldError(codeEl, 'Unique zone code is required.');
          valid = false;
        }
        if (!window.Validation.isRequired(nameEl.value)) {
          window.Validation.setFieldError(nameEl, 'Zone name is required.');
          valid = false;
        }
        if (!window.Validation.isRequired(locEl.value)) {
          window.Validation.setFieldError(locEl, 'Location is required.');
          valid = false;
        }
        if (!(Number(capEl.value) > 0)) {
          window.Validation.setFieldError(capEl, 'Capacity must be greater than 0.');
          valid = false;
        }
        if (!valid) return;

        try {
          await window.API.zones.create({
            code: codeEl.value,
            name: nameEl.value,
            location: locEl.value,
            capacity: capEl.value
          }, adminUser);
          form.reset();
          window.Validation.clearFormValidation(form);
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
        window.Validation.clearFormValidation(form);
        const slotCodeEl = document.getElementById('newSlotCode');
        if (!window.Validation.isValidSlotCode(slotCodeEl.value)) {
          window.Validation.setFieldError(slotCodeEl, 'Enter a valid unique slot code (e.g., A-109).');
          return;
        }
        try {
          await window.API.slots.create({
            zoneId: newZoneEl.value,
            slotCode: slotCodeEl.value,
            slotType: document.getElementById('newSlotType').value,
            status: document.getElementById('newSlotStatus').value
          }, adminUser);
          form.reset();
          window.Validation.clearFormValidation(form);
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
        window.Validation.clearFormValidation(form);
        const baseEl = document.getElementById('editTariffBase');
        const hourlyEl = document.getElementById('editTariffHourly');
        const graceEl = document.getElementById('editTariffGrace');
        const verEl = document.getElementById('editTariffVersion');
        let valid = true;
        if (baseEl.value === '' || Number(baseEl.value) < 0) {
          window.Validation.setFieldError(baseEl, 'Base charge must be 0 or higher.');
          valid = false;
        }
        if (hourlyEl.value === '' || Number(hourlyEl.value) < 0) {
          window.Validation.setFieldError(hourlyEl, 'Hourly rate must be 0 or higher.');
          valid = false;
        }
        if (graceEl.value === '' || Number(graceEl.value) < 0) {
          window.Validation.setFieldError(graceEl, 'Grace period must be 0 or higher.');
          valid = false;
        }
        if (!window.Validation.isRequired(verEl.value)) {
          window.Validation.setFieldError(verEl, 'Version tag is required.');
          valid = false;
        }
        if (!valid) return;

        try {
          await window.API.tariffs.update(document.getElementById('editTariffId').value, {
            baseCharge: baseEl.value,
            hourlyRate: hourlyEl.value,
            gracePeriodMinutes: graceEl.value,
            version: verEl.value.trim()
          }, adminUser);
          const modal = window.bootstrap.Modal.getInstance(document.getElementById('editTariffModal'));
          if (modal) modal.hide();
          window.AppUI.showToast('Tariff Saved', 'Tariff updated and audit log recorded.', 'success');
          await load();
        } catch (err) {
          window.AppUI.showToast('Update Failed', err.message, 'danger');
        }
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
        try {
          await window.API.bookings.approve(approveBtn.getAttribute('data-bk-approve'), adminUser);
          window.AppUI.showToast('Permit Approved', 'Booking confirmed and driver notified.', 'success');
        } catch (err) {
          window.AppUI.showToast('Approval Failed', err.message, 'danger');
        }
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
        try {
          await window.API.bookings.cancel(id, adminUser);
          window.AppUI.showToast('Booking Cancelled', id + ' cancelled and logged.', 'warning');
        } catch (err) {
          window.AppUI.showToast('Action Failed', err.message, 'danger');
        }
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

  /* ========================================================================
   * MODULE 12: REPORTS & PAYMENT INTERFACE (FR 13 - FR 18, SRS 17)
   * ======================================================================== */
  async function initAdminReports() {
    const thead = document.getElementById('reportTableHead');
    const tbody = document.getElementById('reportTableBody');
    const summaryEl = document.getElementById('reportSummaryCards');
    const fromDateEl = document.getElementById('repFromDate');
    const toDateEl = document.getElementById('repToDate');
    const zoneEl = document.getElementById('repZoneFilter');
    const typeEl = document.getElementById('repTypeFilter');
    const payEl = document.getElementById('repPaymentFilter');
    const resetBtn = document.getElementById('repResetBtn');
    const exportBtn = document.getElementById('exportReportCsvBtn');
    const tabNav = document.getElementById('reportTabNav');
    if (!thead || !tbody) return;

    let activeTab = 'occupancy';
    let currentHeaders = [];
    let currentCsvRows = [];

    const dataset = await window.API.reports.getSummary();
    const zones = dataset.zones || [];
    const slots = dataset.slots || [];
    const sessions = dataset.sessions || [];
    const payments = dataset.payments || [];
    const bookings = dataset.bookings || [];
    const auditLogs = dataset.auditLogs || [];

    if (zoneEl) {
      zoneEl.innerHTML = '<option value="All">All Zones</option>' +
        zones.map(function (z) {
          return '<option value="' + window.AppUI.escapeHtml(z.zoneId) + '">' + window.AppUI.escapeHtml(z.name) + '</option>';
        }).join('');
    }

    function inDateRange(isoStr) {
      if (!isoStr) return true;
      const d = String(isoStr).slice(0, 10);
      if (fromDateEl && fromDateEl.value && d < fromDateEl.value) return false;
      if (toDateEl && toDateEl.value && d > toDateEl.value) return false;
      return true;
    }

    function renderReport() {
      const zVal = zoneEl ? zoneEl.value : 'All';
      const tVal = typeEl ? typeEl.value : 'All';
      const pVal = payEl ? payEl.value : 'All';
      const tzLabel = (window.APP_CONFIG && window.APP_CONFIG.TIMEZONE_LABEL) || 'IST (Asia/Kolkata)';
      const rangeText = (fromDateEl && fromDateEl.value ? fromDateEl.value : 'Start') + ' to ' +
        (toDateEl && toDateEl.value ? toDateEl.value : 'Present');

      setText('reportMetaBanner', 'Time Zone: ' + tzLabel + ' • Date Range: ' + rangeText);
      setText('activeReportScope', 'Time Zone: ' + tzLabel + ' • Date Range: ' + rangeText);

      const titleMap = {
        occupancy: 'Occupancy Report',
        activity: 'Vehicle Activity Report',
        revenue: 'Revenue & Payments Report',
        reservation: 'Reservation Report',
        audit: 'Audit Report'
      };
      setText('activeReportTitle', titleMap[activeTab] || 'Report');

      if (activeTab === 'occupancy') {
        const filteredSlots = slots.filter(function (s) {
          return (zVal === 'All' || s.zoneId === zVal) && (tVal === 'All' || s.slotType === tVal);
        });
        const scopedZones = zones.filter(function (z) { return zVal === 'All' || z.zoneId === zVal; });

        const avail = filteredSlots.filter(function (s) { return s.status === 'Available'; }).length;
        const occ = filteredSlots.filter(function (s) { return s.status === 'Occupied'; }).length;
        const res = filteredSlots.filter(function (s) { return s.status === 'Reserved'; }).length;
        const unavail = filteredSlots.filter(function (s) { return s.status === 'Unavailable'; }).length;

        renderKpis([
          { label: 'Available Slots', val: avail, cls: 'text-success' },
          { label: 'Occupied Slots', val: occ, cls: 'text-danger' },
          { label: 'Reserved Slots', val: res, cls: 'text-warning' },
          { label: 'Unavailable Slots', val: unavail, cls: 'text-secondary' }
        ]);

        currentHeaders = ['Zone Code', 'Zone Name', 'Total Slots', 'Available', 'Occupied', 'Reserved', 'Unavailable'];
        const rows = scopedZones.map(function (z) {
          const zs = filteredSlots.filter(function (s) { return s.zoneId === z.zoneId; });
          return [
            z.code,
            z.name,
            zs.length,
            zs.filter(function (s) { return s.status === 'Available'; }).length,
            zs.filter(function (s) { return s.status === 'Occupied'; }).length,
            zs.filter(function (s) { return s.status === 'Reserved'; }).length,
            zs.filter(function (s) { return s.status === 'Unavailable'; }).length
          ];
        });
        renderTable(currentHeaders, rows);
      } else if (activeTab === 'activity') {
        const filtered = sessions.filter(function (s) {
          return (zVal === 'All' || s.zoneId === zVal) &&
            (tVal === 'All' || s.vehicleType === tVal) &&
            (pVal === 'All' || s.paymentStatus === pVal) &&
            inDateRange(s.entryTime);
        });
        const closed = filtered.filter(function (s) { return s.status === 'Closed' && s.exitTime; });
        const avgMins = closed.length === 0 ? 0 : Math.round(
          closed.reduce(function (acc, s) {
            return acc + Math.max(0, (new Date(s.exitTime) - new Date(s.entryTime)) / 60000);
          }, 0) / closed.length
        );

        renderKpis([
          { label: 'Total Entries', val: filtered.length, cls: 'text-primary' },
          { label: 'Completed Exits', val: closed.length, cls: 'text-success' },
          { label: 'Active Sessions', val: filtered.filter(function (s) { return s.status === 'Active'; }).length, cls: 'text-danger' },
          { label: 'Avg Duration', val: avgMins + ' mins', cls: 'text-dark' }
        ]);

        currentHeaders = ['Session ID', 'Vehicle', 'Type', 'Slot & Zone', 'Entry Time', 'Exit Time', 'Status'];
        const rows = filtered.map(function (s) {
          return [
            s.sessionId,
            s.registrationNo,
            s.vehicleType,
            s.slotCode + ' (' + s.zoneName + ')',
            window.AppUI.formatDateTime(s.entryTime),
            window.AppUI.formatDateTime(s.exitTime),
            s.status
          ];
        });
        renderTable(currentHeaders, rows);
      } else if (activeTab === 'revenue') {
        const filtered = payments.filter(function (p) {
          return (zVal === 'All' || p.zoneId === zVal) &&
            (tVal === 'All' || p.vehicleType === tVal) &&
            (pVal === 'All' || p.paymentStatus === pVal) &&
            inDateRange(p.paidAt || p.entryTime);
        });

        const collected = filtered
          .filter(function (p) { return p.paymentStatus === 'Successful'; })
          .reduce(function (sum, p) { return sum + Number(p.amount || 0); }, 0);
        const discounts = filtered.reduce(function (sum, p) { return sum + Number(p.discount || 0); }, 0);
        const pendingCount = filtered.filter(function (p) { return p.paymentStatus === 'Pending'; }).length;

        renderKpis([
          { label: 'Collected Revenue', val: window.AppUI.formatCurrency(collected), cls: 'text-success' },
          { label: 'Total Discounts', val: window.AppUI.formatCurrency(discounts), cls: 'text-primary' },
          { label: 'Successful Payments', val: filtered.filter(function (p) { return p.paymentStatus === 'Successful'; }).length, cls: 'text-success' },
          { label: 'Pending Payments', val: pendingCount, cls: 'text-warning' }
        ]);

        currentHeaders = ['Payment ID', 'Session / Vehicle', 'Type', 'Method', 'Amount Due', 'Status', 'Receipt / Inspect'];
        currentCsvRows = filtered.map(function (p) {
          return [
            p.paymentId,
            p.sessionId + ' (' + p.registrationNo + ')',
            p.vehicleType,
            p.method,
            Number(p.amount || 0).toFixed(2),
            p.paymentStatus,
            p.receiptNo || 'Pending'
          ];
        });

        thead.innerHTML = '<tr>' + currentHeaders.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr>';
        setText('activeReportCount', filtered.length + ' row(s)');
        if (filtered.length === 0) {
          tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4">No payment records match the selected filters.</td></tr>';
        } else {
          tbody.innerHTML = filtered.map(function (p) {
            return '<tr>' +
              '<td class="fw-bold tabular-nums">' + window.AppUI.escapeHtml(p.paymentId) + '</td>' +
              '<td><div class="fw-semibold tabular-nums">' + window.AppUI.escapeHtml(p.sessionId) + '</div><div class="small text-muted">' + window.AppUI.escapeHtml(p.registrationNo + ' • ' + p.slotCode) + '</div></td>' +
              '<td>' + window.AppUI.escapeHtml(p.vehicleType) + '</td>' +
              '<td>' + window.AppUI.escapeHtml(p.method) + '<div class="small text-muted tabular-nums">' + window.AppUI.escapeHtml(p.referenceNo) + '</div></td>' +
              '<td class="fw-bold tabular-nums">' + window.AppUI.formatCurrency(p.amount) + '</td>' +
              '<td>' + window.AppUI.statusBadge(p.paymentStatus) + '</td>' +
              '<td><button type="button" class="btn btn-outline-primary btn-sm" data-inspect-pay="' + window.AppUI.escapeHtml(p.paymentId) + '"><i class="bi bi-receipt me-1"></i>Inspect</button></td>' +
            '</tr>';
          }).join('');
        }
        return;
      } else if (activeTab === 'reservation') {
        const filtered = bookings.filter(function (b) {
          return (zVal === 'All' || b.zoneId === zVal) &&
            (tVal === 'All' || b.vehicleType === tVal) &&
            inDateRange(b.arrivalTime);
        });

        renderKpis([
          { label: 'Confirmed', val: filtered.filter(function (b) { return b.status === 'Confirmed'; }).length, cls: 'text-success' },
          { label: 'Completed', val: filtered.filter(function (b) { return b.status === 'Completed'; }).length, cls: 'text-primary' },
          { label: 'Cancelled', val: filtered.filter(function (b) { return b.status === 'Cancelled'; }).length, cls: 'text-danger' },
          { label: 'Expired / Pending', val: filtered.filter(function (b) { return b.status === 'Expired' || b.status === 'Pending'; }).length, cls: 'text-warning' }
        ]);

        currentHeaders = ['Booking Ref', 'Driver', 'Vehicle', 'Type', 'Slot & Zone', 'Arrival', 'Status'];
        const rows = filtered.map(function (b) {
          return [
            b.bookingId,
            b.driverName,
            b.registrationNo,
            b.vehicleType,
            b.slotCode + ' (' + b.zoneName + ')',
            window.AppUI.formatDateTime(b.arrivalTime),
            b.status
          ];
        });
        renderTable(currentHeaders, rows);
      } else if (activeTab === 'audit') {
        const filtered = auditLogs.filter(function (a) {
          return inDateRange(a.timestamp);
        });

        renderKpis([
          { label: 'Total Audit Events', val: filtered.length, cls: 'text-primary' },
          { label: 'Tariff Events', val: filtered.filter(function (a) { return String(a.action).includes('TARIFF'); }).length, cls: 'text-dark' },
          { label: 'Slot Events', val: filtered.filter(function (a) { return String(a.action).includes('SLOT'); }).length, cls: 'text-warning' },
          { label: 'Account / Permit', val: filtered.filter(function (a) { return String(a.action).includes('USER') || String(a.action).includes('BOOKING'); }).length, cls: 'text-success' }
        ]);

        currentHeaders = ['Event ID', 'Timestamp', 'Actor', 'Action', 'Target', 'Reason'];
        const rows = filtered.map(function (a) {
          return [
            a.eventId,
            window.AppUI.formatDateTime(a.timestamp),
            a.actor + ' (' + a.actorRole + ')',
            a.action,
            a.targetId,
            a.reason || '—'
          ];
        });
        renderTable(currentHeaders, rows);
      }
    }

    function renderKpis(items) {
      if (!summaryEl) return;
      summaryEl.innerHTML = items.map(function (it) {
        return '<div class="col-6 col-lg-3">' +
          '<div class="kpi-card">' +
            '<div class="kpi-label">' + window.AppUI.escapeHtml(it.label) + '</div>' +
            '<div class="kpi-value tabular-nums ' + it.cls + '">' + window.AppUI.escapeHtml(it.val) + '</div>' +
          '</div>' +
        '</div>';
      }).join('');
    }

    function renderTable(headers, rows) {
      currentCsvRows = rows;
      thead.innerHTML = '<tr>' + headers.map(function (h) { return '<th>' + window.AppUI.escapeHtml(h) + '</th>'; }).join('') + '</tr>';
      setText('activeReportCount', rows.length + ' row(s)');
      if (rows.length === 0) {
        tbody.innerHTML = '<tr><td colspan="' + headers.length + '" class="text-center text-muted py-4">No matching records for the selected filters.</td></tr>';
        return;
      }
      tbody.innerHTML = rows.map(function (row) {
        return '<tr>' + row.map(function (cell, idx) {
          if (idx === row.length - 1 && ['Active', 'Closed', 'Confirmed', 'Cancelled', 'Expired', 'Completed', 'Pending'].includes(String(cell))) {
            return '<td>' + window.AppUI.statusBadge(cell) + '</td>';
          }
          return '<td class="' + (idx === 0 ? 'fw-semibold tabular-nums' : '') + '">' + window.AppUI.escapeHtml(cell) + '</td>';
        }).join('') + '</tr>';
      }).join('');
    }

    function inspectPayment(paymentId) {
      const p = payments.find(function (item) { return item.paymentId === paymentId; });
      if (!p) return;
      const snap = p.appliedRateSnapshot || {};
      const inspector = document.getElementById('paymentInspectorContainer');
      const receiptHtml =
        '<div class="receipt-box">' +
          '<div class="d-flex justify-content-between align-items-start border-bottom pb-2 mb-3">' +
            '<div>' +
              '<div class="fw-bold text-primary">VEHICLE PARKING PERMIT REGISTER</div>' +
              '<div class="small text-muted">Payment &amp; Receipt Details &bull; ' + window.AppUI.escapeHtml(p.receiptNo || 'Receipt Pending') + '</div>' +
            '</div>' +
            window.AppUI.statusBadge(p.paymentStatus) +
          '</div>' +
          '<dl class="row small mb-2">' +
            '<dt class="col-5 text-muted mb-1">Session ID</dt><dd class="col-7 tabular-nums mb-1">' + window.AppUI.escapeHtml(p.sessionId) + '</dd>' +
            '<dt class="col-5 text-muted mb-1">Vehicle &amp; Type</dt><dd class="col-7 fw-semibold mb-1">' + window.AppUI.escapeHtml(p.registrationNo + ' (' + p.vehicleType + ')') + '</dd>' +
            '<dt class="col-5 text-muted mb-1">Entry Time</dt><dd class="col-7 tabular-nums mb-1">' + window.AppUI.formatDateTime(p.entryTime) + '</dd>' +
            '<dt class="col-5 text-muted mb-1">Exit Time</dt><dd class="col-7 tabular-nums mb-1">' + window.AppUI.formatDateTime(p.exitTime) + '</dd>' +
            '<dt class="col-5 text-muted mb-1">Payment Method</dt><dd class="col-7 mb-1">' + window.AppUI.escapeHtml(p.method + ' (' + p.referenceNo + ')') + '</dd>' +
            '<dt class="col-5 text-muted mb-1">Tariff Applied</dt><dd class="col-7 tabular-nums mb-1">' + (snap.baseCharge !== undefined ? ('Base ' + window.AppUI.formatCurrency(snap.baseCharge) + ' + ' + window.AppUI.formatCurrency(snap.hourlyRate) + '/hr') : 'Pending exit calculation') + '</dd>' +
          '</dl>' +
          '<div class="border-top pt-2 d-flex justify-content-between align-items-center">' +
            '<span class="fw-bold">Amount Due / Paid</span>' +
            '<span class="fs-5 fw-bold text-primary tabular-nums">' + window.AppUI.formatCurrency(p.amount) + '</span>' +
          '</div>' +
        '</div>';

      if (inspector) {
        inspector.innerHTML = receiptHtml;
      }
      const modalBody = document.getElementById('adminReceiptBody');
      if (modalBody) {
        modalBody.innerHTML = receiptHtml;
        new window.bootstrap.Modal(document.getElementById('adminReceiptModal')).show();
      }
    }

    if (tabNav) {
      tabNav.addEventListener('click', function (e) {
        const btn = e.target.closest('button[data-report-tab]');
        if (!btn) return;
        tabNav.querySelectorAll('.nav-link').forEach(function (el) { el.classList.remove('active'); });
        btn.classList.add('active');
        activeTab = btn.getAttribute('data-report-tab');
        renderReport();
      });
    }

    tbody.addEventListener('click', function (e) {
      const btn = e.target.closest('button[data-inspect-pay]');
      if (btn) inspectPayment(btn.getAttribute('data-inspect-pay'));
    });

    [fromDateEl, toDateEl, zoneEl, typeEl, payEl].forEach(function (el) {
      if (el) el.addEventListener('change', renderReport);
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        if (fromDateEl) fromDateEl.value = '';
        if (toDateEl) toDateEl.value = '';
        if (zoneEl) zoneEl.value = 'All';
        if (typeEl) typeEl.value = 'All';
        if (payEl) payEl.value = 'All';
        renderReport();
      });
    }

    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        if (currentHeaders.length === 0) return;
        const lines = [currentHeaders.join(',')].concat(
          currentCsvRows.map(function (r) {
            return r.map(function (v) {
              return '"' + String(v === undefined || v === null ? '' : v).replace(/"/g, '""') + '"';
            }).join(',');
          })
        );
        const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'vppr_' + activeTab + '_report.csv';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        window.AppUI.showToast('CSV Exported', 'Downloaded vppr_' + activeTab + '_report.csv.', 'success');
      });
    }

    if (payments.length > 0) {
      const firstPay = payments[0];
      const inspector = document.getElementById('paymentInspectorContainer');
      if (inspector) {
        inspector.innerHTML = '<div class="small text-muted mb-2">Latest transaction preview (click <strong>Revenue &amp; Payments</strong> &rarr; <strong>Inspect</strong> to view any receipt):</div>' +
          '<div class="d-flex flex-wrap align-items-center justify-content-between gap-2 p-3 border rounded-3 bg-light">' +
            '<div><strong>' + window.AppUI.escapeHtml(firstPay.paymentId) + '</strong> &bull; ' + window.AppUI.escapeHtml(firstPay.registrationNo) + ' (' + window.AppUI.escapeHtml(firstPay.method) + ')</div>' +
            '<div class="d-flex align-items-center gap-2">' +
              '<span class="fw-bold text-primary tabular-nums">' + window.AppUI.formatCurrency(firstPay.amount) + '</span>' +
              '<button type="button" class="btn btn-outline-primary btn-sm" id="previewLatestReceiptBtn">Open Receipt</button>' +
            '</div>' +
          '</div>';
        const prevBtn = document.getElementById('previewLatestReceiptBtn');
        if (prevBtn) prevBtn.addEventListener('click', function () { inspectPayment(firstPay.paymentId); });
      }
    }

    renderReport();
  }
})(window, document);
