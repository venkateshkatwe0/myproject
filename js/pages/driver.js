/**
 * ============================================================================
 * Vehicle Parking Permit Register - Driver Portal Scripts
 * Engine 2: Interface & Access (Frontend)
 * ============================================================================
 * Handles Driver Dashboard & Profile (Step 5) and will expand with
 * Vehicles, Slots, Reservations, Bookings, and History in Steps 6-8.
 */

(function (window, document) {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    const page = document.body.getAttribute('data-page');
    if (!page || !window.AppUI) return;

    const navMap = {
      'driver-dashboard': { nav: 'dashboard', title: 'Driver Dashboard', init: initDriverDashboard },
      'driver-profile': { nav: 'profile', title: 'My Profile & Privacy', init: initDriverProfile },
      'driver-register-vehicle': { nav: 'register-vehicle', title: 'Register Vehicle', init: initRegisterVehicle },
      'driver-vehicles': { nav: 'vehicles', title: 'My Vehicles', init: initDriverVehicles },
      'driver-slots': { nav: 'slots', title: 'Parking Slot Availability', init: initDriverSlots },
      'driver-reservation': { nav: 'reservation', title: 'Reserve Parking', init: initDriverReservation },
      'driver-bookings': { nav: 'bookings', title: 'My Bookings', init: initDriverBookings },
      'driver-history': { nav: 'history', title: 'Parking History & Receipts', init: initDriverHistory }
    };

    const config = navMap[page];
    if (!config) return;

    const currentUser = window.AppUI.renderDashboardShell({
      role: 'Driver',
      activeNav: config.nav,
      pageTitle: config.title
    });

    if (currentUser && typeof config.init === 'function') {
      config.init(currentUser);
    }
  });

  async function initDriverDashboard(user) {
    const welcomeNameEl = document.getElementById('driverWelcomeName');
    const welcomeSubEl = document.getElementById('driverWelcomeSubtitle');
    if (welcomeNameEl) welcomeNameEl.textContent = 'Welcome back, ' + user.name;
    if (welcomeSubEl) welcomeSubEl.textContent = 'Signed in as Driver (' + user.email + ') • Campus Parking Portal';

    try {
      const [vehicles, bookings, slots, sessions, notifications] = await Promise.all([
        window.API.vehicles.list({ userId: user.userId }),
        window.API.bookings.list({ userId: user.userId }),
        window.API.slots.list(),
        window.API.sessions.list({ userId: user.userId }),
        window.API.notifications.list(user.userId)
      ]);

      const activeBookings = bookings.filter(function (b) {
        return b.status === 'Pending' || b.status === 'Confirmed';
      });
      const availableSlots = slots.filter(function (s) { return s.status === 'Available'; });
      const activeSessions = sessions.filter(function (s) { return s.status === 'Active'; });

      setText('kpiDriverVehicles', vehicles.length);
      setText('kpiDriverBookings', activeBookings.length);
      setText('kpiAvailableSlots', availableSlots.length);
      setText('kpiActiveSessions', activeSessions.length);

      renderActiveSessionBanner(activeSessions);
      renderRecentActivity(notifications, bookings, sessions);
      renderRecentBookingsTable(bookings.slice(0, 5));
    } catch (err) {
      window.AppUI.showToast('Dashboard Error', err.message || 'Unable to load driver overview.', 'danger');
    }
  }

  function renderActiveSessionBanner(activeSessions) {
    const container = document.getElementById('driverActiveSessionPanel');
    if (!container) return;

    if (activeSessions.length === 0) {
      container.innerHTML =
        '<div class="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">' +
          '<div>' +
            '<div class="fw-semibold text-dark"><i class="bi bi-check-circle text-success me-2"></i>No Active Parking Session</div>' +
            '<div class="small text-muted">None of your vehicles are currently checked into a campus parking slot.</div>' +
          '</div>' +
          '<a href="reservation.html" class="btn btn-primary btn-sm flex-shrink-0"><i class="bi bi-calendar-plus me-1"></i>Reserve a Slot</a>' +
        '</div>';
      return;
    }

    container.innerHTML = activeSessions.map(function (s) {
      return '<div class="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-3 p-3 rounded-3 border border-primary-subtle bg-primary-subtle bg-opacity-25">' +
        '<div>' +
          '<div class="d-flex align-items-center gap-2 mb-1">' +
            window.AppUI.statusBadge('Active') +
            '<span class="fw-bold tabular-nums">' + window.AppUI.escapeHtml(s.registrationNo) + '</span>' +
            '<span class="badge bg-light text-dark border">' + window.AppUI.escapeHtml(s.vehicleType) + '</span>' +
          '</div>' +
          '<div class="small text-dark">' +
            'Parked in <strong>' + window.AppUI.escapeHtml(s.slotCode) + '</strong> (' + window.AppUI.escapeHtml(s.zoneName) + ') &bull; ' +
            'Entry: <span class="tabular-nums">' + window.AppUI.formatDateTime(s.entryTime) + '</span> &bull; ' +
            'Session: <span class="tabular-nums">' + window.AppUI.escapeHtml(s.sessionId) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="d-flex gap-2 flex-shrink-0">' +
          '<a href="vehicles.html" class="btn btn-outline-primary btn-sm">View Vehicle Lock</a>' +
          '<a href="history.html" class="btn btn-primary btn-sm">Session Details</a>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  function renderRecentActivity(notifications, bookings, sessions) {
    const feedEl = document.getElementById('driverRecentActivity');
    if (!feedEl) return;

    const items = [];
    notifications.slice(0, 4).forEach(function (n) {
      items.push({
        icon: n.type === 'success' ? 'bi-check-circle-fill text-success' : (n.type === 'warning' ? 'bi-exclamation-triangle-fill text-warning' : 'bi-info-circle-fill text-primary'),
        title: n.title,
        desc: n.message,
        time: n.createdAt
      });
    });

    if (items.length === 0) {
      bookings.slice(0, 2).forEach(function (b) {
        items.push({
          icon: 'bi-calendar-event text-primary',
          title: 'Booking ' + b.bookingId,
          desc: b.registrationNo + ' at ' + b.slotCode + ' (' + b.status + ')',
          time: b.createdAt
        });
      });
      sessions.slice(0, 2).forEach(function (s) {
        items.push({
          icon: 'bi-clock-history text-secondary',
          title: 'Session ' + s.sessionId,
          desc: s.registrationNo + ' (' + s.status + ')',
          time: s.entryTime
        });
      });
    }

    if (items.length === 0) {
      feedEl.innerHTML = '<p class="text-muted small mb-0">No recent activity recorded yet.</p>';
      return;
    }

    feedEl.innerHTML = '<div class="list-group list-group-flush">' +
      items.map(function (item) {
        return '<div class="list-group-item px-0 py-2">' +
          '<div class="d-flex align-items-start gap-2">' +
            '<i class="bi ' + item.icon + ' mt-1"></i>' +
            '<div class="flex-grow-1">' +
              '<div class="d-flex justify-content-between gap-2">' +
                '<span class="fw-semibold small">' + window.AppUI.escapeHtml(item.title) + '</span>' +
                '<span class="text-muted tabular-nums" style="font-size:0.74rem;">' + window.AppUI.formatDateTime(item.time) + '</span>' +
              '</div>' +
              '<div class="small text-muted">' + window.AppUI.escapeHtml(item.desc) + '</div>' +
            '</div>' +
          '</div>' +
        '</div>';
      }).join('') +
    '</div>';
  }

  function renderRecentBookingsTable(bookings) {
    const tbody = document.getElementById('driverRecentBookingsBody');
    if (!tbody) return;

    if (bookings.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-4">No bookings found. <a href="reservation.html">Reserve a parking slot</a>.</td></tr>';
      return;
    }

    tbody.innerHTML = bookings.map(function (b) {
      return '<tr>' +
        '<td class="fw-semibold tabular-nums">' + window.AppUI.escapeHtml(b.bookingId) + '</td>' +
        '<td class="tabular-nums">' + window.AppUI.escapeHtml(b.registrationNo) + '</td>' +
        '<td><span class="fw-semibold">' + window.AppUI.escapeHtml(b.slotCode) + '</span><div class="small text-muted">' + window.AppUI.escapeHtml(b.zoneName) + '</div></td>' +
        '<td class="small tabular-nums">' + window.AppUI.formatDateTime(b.arrivalTime) + '</td>' +
        '<td>' + window.AppUI.statusBadge(b.status) + '</td>' +
      '</tr>';
    }).join('');
  }

  function initDriverProfile(user) {
    setText('profileNameDisplay', user.name);
    setText('profileEmailDisplay', user.email);
    setText('profileRoleDisplay', user.role);
    setText('profileStatusDisplay', user.status);
    setText('profileCreatedDisplay', window.AppUI.formatDateTime(user.createdAt));

    const nameInput = document.getElementById('profileFullName');
    const emailInput = document.getElementById('profileEmail');
    const phoneInput = document.getElementById('profilePhone');
    if (nameInput) nameInput.value = user.name || '';
    if (emailInput) emailInput.value = user.email || '';
    if (phoneInput) phoneInput.value = user.phone || '';

    const form = document.getElementById('driverProfileForm');
    if (!form) return;

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      window.Validation.clearFormValidation(form);

      let valid = true;
      if (!window.Validation.isRequired(nameInput.value) || nameInput.value.trim().length < 3) {
        window.Validation.setFieldError(nameInput, 'Full name must be at least 3 characters.');
        valid = false;
      } else {
        window.Validation.setFieldValid(nameInput);
      }

      if (!window.Validation.isValidPhone(phoneInput.value)) {
        window.Validation.setFieldError(phoneInput, 'Enter a valid 10 to 15 digit phone number.');
        valid = false;
      } else {
        window.Validation.setFieldValid(phoneInput);
      }

      if (!valid) return;

      try {
        const updated = await window.API.auth.updateProfile(user.userId, {
          name: nameInput.value.trim(),
          phone: phoneInput.value.trim()
        });
        window.AppUI.setCurrentUser(updated, false);
        setText('profileNameDisplay', updated.name);
        window.AppUI.showToast('Profile Updated', 'Your contact details were updated in the demo session.', 'success');
      } catch (err) {
        window.AppUI.showToast('Update Failed', err.message || 'Unable to update profile.', 'danger');
      }
    });
  }

  function setText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  }

  /* ========================================================================
   * MODULE 5: REGISTER VEHICLE
   * ======================================================================== */
  async function initRegisterVehicle(user) {
    const form = document.getElementById('registerVehicleForm');
    if (!form) return;

    const regNoEl = document.getElementById('vehRegNo');
    const typeEl = document.getElementById('vehType');
    const makeModelEl = document.getElementById('vehMakeModel');
    const colourEl = document.getElementById('vehColour');
    const ownerNameEl = document.getElementById('vehOwnerName');
    const ownerPhoneEl = document.getElementById('vehOwnerPhone');
    const notesEl = document.getElementById('vehNotes');
    const clearBtn = document.getElementById('clearVehicleFormBtn');
    const dupWarnEl = document.getElementById('duplicateRegWarning');
    const dupWarnTextEl = document.getElementById('duplicateRegWarningText');
    const alertEl = document.getElementById('registerVehicleAlert');

    if (ownerNameEl) ownerNameEl.value = user.name || '';
    if (ownerPhoneEl) ownerPhoneEl.value = user.phone || '';

    let existingVehicles = [];
    try {
      const [vehicles, tariffs] = await Promise.all([
        window.API.vehicles.list({ userId: user.userId }),
        window.API.tariffs.list()
      ]);
      existingVehicles = vehicles;
      const tariffBox = document.getElementById('vehTariffQuickList');
      if (tariffBox) {
        tariffBox.innerHTML = tariffs.map(function (t) {
          return '<div class="d-flex justify-content-between py-1 border-bottom">' +
            '<span>' + window.AppUI.escapeHtml(t.vehicleType) + '</span>' +
            '<span class="fw-semibold tabular-nums">' + window.AppUI.formatCurrency(t.baseCharge) + ' + ' + window.AppUI.formatCurrency(t.hourlyRate) + '/hr</span>' +
          '</div>';
        }).join('');
      }
    } catch (e) {
      // Non-blocking
    }

    function checkDuplicateReg() {
      const clean = window.Validation.normalizeRegNo(regNoEl.value);
      const isDup = clean.length > 0 && existingVehicles.some(function (v) {
        return window.Validation.normalizeRegNo(v.registrationNo) === clean;
      });
      if (dupWarnEl) {
        if (isDup) {
          dupWarnTextEl.textContent = 'Warning: Vehicle ' + clean + ' is already registered in your profile (FR 04).';
          dupWarnEl.classList.remove('d-none');
        } else {
          dupWarnEl.classList.add('d-none');
        }
      }
      return isDup;
    }

    regNoEl.addEventListener('input', checkDuplicateReg);

    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        form.reset();
        if (ownerNameEl) ownerNameEl.value = user.name || '';
        if (ownerPhoneEl) ownerPhoneEl.value = user.phone || '';
        window.Validation.clearFormValidation(form);
        if (dupWarnEl) dupWarnEl.classList.add('d-none');
        if (alertEl) alertEl.classList.add('d-none');
      });
    }

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (alertEl) alertEl.classList.add('d-none');
      window.Validation.clearFormValidation(form);

      let valid = true;

      if (!window.Validation.isValidVehicleRegNo(regNoEl.value)) {
        window.Validation.setFieldError(regNoEl, 'Enter a valid registration number (e.g., KA25AB1234).');
        valid = false;
      } else {
        window.Validation.setFieldValid(regNoEl);
      }

      if (!window.Validation.isRequired(typeEl.value)) {
        window.Validation.setFieldError(typeEl, 'Please select a vehicle type.');
        valid = false;
      } else {
        window.Validation.setFieldValid(typeEl);
      }

      if (!window.Validation.isRequired(makeModelEl.value)) {
        window.Validation.setFieldError(makeModelEl, 'Please enter vehicle make and model.');
        valid = false;
      } else {
        window.Validation.setFieldValid(makeModelEl);
      }

      if (!window.Validation.isRequired(colourEl.value)) {
        window.Validation.setFieldError(colourEl, 'Please enter vehicle colour.');
        valid = false;
      } else {
        window.Validation.setFieldValid(colourEl);
      }

      if (!window.Validation.isRequired(ownerNameEl.value)) {
        window.Validation.setFieldError(ownerNameEl, 'Owner name is required.');
        valid = false;
      } else {
        window.Validation.setFieldValid(ownerNameEl);
      }

      if (!window.Validation.isValidPhone(ownerPhoneEl.value)) {
        window.Validation.setFieldError(ownerPhoneEl, 'Enter a valid 10 to 15 digit phone number.');
        valid = false;
      } else {
        window.Validation.setFieldValid(ownerPhoneEl);
      }

      if (!valid) return;

      try {
        const created = await window.API.vehicles.create({
          userId: user.userId,
          registrationNo: regNoEl.value,
          type: typeEl.value,
          makeModel: makeModelEl.value,
          colour: colourEl.value,
          ownerName: ownerNameEl.value,
          ownerPhone: ownerPhoneEl.value,
          notes: notesEl ? notesEl.value : ''
        });
        existingVehicles.push(created);
        if (alertEl) {
          alertEl.className = 'alert alert-success';
          alertEl.innerHTML = '<i class="bi bi-check-circle-fill me-2"></i>Vehicle <strong>' +
            window.AppUI.escapeHtml(created.registrationNo) + '</strong> added successfully! ' +
            '<a href="vehicles.html" class="alert-link">View My Vehicles</a>';
          alertEl.classList.remove('d-none');
        }
        window.AppUI.showToast('Vehicle Registered', created.registrationNo + ' added to your profile.', 'success');
        form.reset();
        if (ownerNameEl) ownerNameEl.value = user.name || '';
        if (ownerPhoneEl) ownerPhoneEl.value = user.phone || '';
        window.Validation.clearFormValidation(form);
        if (dupWarnEl) dupWarnEl.classList.add('d-none');
      } catch (err) {
        if (alertEl) {
          alertEl.className = 'alert alert-danger';
          alertEl.textContent = err.message || 'Unable to register vehicle.';
          alertEl.classList.remove('d-none');
        }
        window.AppUI.showToast('Registration Blocked', err.message, 'danger');
      }
    });
  }

  /* ========================================================================
   * MODULE 6: VEHICLE MANAGEMENT
   * ======================================================================== */
  async function initDriverVehicles(user) {
    const tbody = document.getElementById('driverVehiclesBody');
    const searchInput = document.getElementById('vehicleSearchInput');
    const typeFilter = document.getElementById('vehicleTypeFilter');
    const editForm = document.getElementById('editVehicleForm');
    if (!tbody) return;

    let allVehicles = [];

    async function loadVehicles() {
      try {
        allVehicles = await window.API.vehicles.list({ userId: user.userId });
        renderTable();
      } catch (err) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-danger py-4">Failed to load vehicles.</td></tr>';
      }
    }

    function renderTable() {
      const q = (searchInput ? searchInput.value : '').trim().toLowerCase();
      const selectedType = typeFilter ? typeFilter.value : 'All';

      const filtered = allVehicles.filter(function (v) {
        const matchesType = selectedType === 'All' || v.type === selectedType;
        const matchesQuery = !q ||
          v.registrationNo.toLowerCase().includes(q) ||
          (v.makeModel || '').toLowerCase().includes(q) ||
          (v.colour || '').toLowerCase().includes(q) ||
          (v.ownerName || '').toLowerCase().includes(q);
        return matchesType && matchesQuery;
      });

      setText('vehicleCountCaption', 'Showing ' + filtered.length + ' of ' + allVehicles.length + ' registered vehicles');

      if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-4">No matching vehicles found.</td></tr>';
        return;
      }

      tbody.innerHTML = filtered.map(function (v) {
        const locked = Boolean(v.hasActiveSession);
        const statusHtml = locked
          ? '<span class="status-pill status-occupied"><i class="bi bi-lock-fill"></i>In Active Session</span>' +
            '<div class="small text-muted mt-1">Session ' + window.AppUI.escapeHtml(v.activeSessionId) + '</div>'
          : '<span class="status-pill status-available"><i class="bi bi-check-circle-fill"></i>Ready / Idle</span>';

        return '<tr>' +
          '<td class="fw-bold tabular-nums">' + window.AppUI.escapeHtml(v.registrationNo) + '</td>' +
          '<td><span class="badge bg-primary-subtle text-primary border border-primary-subtle">' + window.AppUI.escapeHtml(v.type) + '</span></td>' +
          '<td><div class="fw-medium">' + window.AppUI.escapeHtml(v.makeModel) + '</div><div class="small text-muted">' + window.AppUI.escapeHtml(v.colour) + '</div></td>' +
          '<td><div class="small fw-medium">' + window.AppUI.escapeHtml(v.ownerName) + '</div><div class="small text-muted tabular-nums">' + window.AppUI.escapeHtml(v.ownerPhone) + '</div></td>' +
          '<td>' + statusHtml + '</td>' +
          '<td class="text-end text-nowrap">' +
            '<button type="button" class="btn btn-outline-secondary btn-sm me-1" data-action="view" data-id="' + v.vehicleId + '" title="View details"><i class="bi bi-eye"></i></button>' +
            '<button type="button" class="btn btn-outline-primary btn-sm me-1" data-action="edit" data-id="' + v.vehicleId + '" ' + (locked ? 'disabled title="Locked during active parking session"' : 'title="Edit vehicle"') + '><i class="bi bi-pencil"></i></button>' +
            '<button type="button" class="btn btn-outline-danger btn-sm" data-action="delete" data-id="' + v.vehicleId + '" ' + (locked ? 'disabled title="Locked during active parking session"' : 'title="Remove vehicle"') + '><i class="bi bi-trash"></i></button>' +
          '</td>' +
        '</tr>';
      }).join('');
    }

    if (searchInput) searchInput.addEventListener('input', renderTable);
    if (typeFilter) typeFilter.addEventListener('change', renderTable);

    tbody.addEventListener('click', async function (e) {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-action');
      const id = btn.getAttribute('data-id');
      const vehicle = allVehicles.find(function (v) { return v.vehicleId === id; });
      if (!vehicle) return;

      if (action === 'view') {
        const body = document.getElementById('viewVehicleModalBody');
        body.innerHTML =
          '<dl class="row small mb-0">' +
            '<dt class="col-5 text-muted mb-2">Registration No.</dt><dd class="col-7 fw-bold tabular-nums mb-2">' + window.AppUI.escapeHtml(vehicle.registrationNo) + '</dd>' +
            '<dt class="col-5 text-muted mb-2">Vehicle Type</dt><dd class="col-7 mb-2">' + window.AppUI.escapeHtml(vehicle.type) + '</dd>' +
            '<dt class="col-5 text-muted mb-2">Make &amp; Model</dt><dd class="col-7 mb-2">' + window.AppUI.escapeHtml(vehicle.makeModel) + '</dd>' +
            '<dt class="col-5 text-muted mb-2">Colour</dt><dd class="col-7 mb-2">' + window.AppUI.escapeHtml(vehicle.colour) + '</dd>' +
            '<dt class="col-5 text-muted mb-2">Owner</dt><dd class="col-7 mb-2">' + window.AppUI.escapeHtml(vehicle.ownerName) + ' (' + window.AppUI.escapeHtml(vehicle.ownerPhone) + ')</dd>' +
            '<dt class="col-5 text-muted mb-2">Status</dt><dd class="col-7 mb-2">' + (vehicle.hasActiveSession ? 'In Active Session (' + window.AppUI.escapeHtml(vehicle.activeSessionId) + ')' : 'Ready for Booking') + '</dd>' +
            '<dt class="col-5 text-muted">Notes</dt><dd class="col-7">' + window.AppUI.escapeHtml(vehicle.notes || 'None') + '</dd>' +
          '</dl>';
        new window.bootstrap.Modal(document.getElementById('viewVehicleModal')).show();
      } else if (action === 'edit') {
        if (vehicle.hasActiveSession) {
          window.AppUI.showToast('Edit Locked', 'Vehicles in an active parking session cannot be edited (FR 03).', 'warning');
          return;
        }
        document.getElementById('editVehId').value = vehicle.vehicleId;
        document.getElementById('editVehRegNo').value = vehicle.registrationNo;
        document.getElementById('editVehType').value = vehicle.type;
        document.getElementById('editVehMakeModel').value = vehicle.makeModel;
        document.getElementById('editVehColour').value = vehicle.colour;
        document.getElementById('editVehOwnerName').value = vehicle.ownerName;
        document.getElementById('editVehOwnerPhone').value = vehicle.ownerPhone;
        document.getElementById('editVehNotes').value = vehicle.notes || '';
        window.Validation.clearFormValidation(editForm);
        new window.bootstrap.Modal(document.getElementById('editVehicleModal')).show();
      } else if (action === 'delete') {
        if (vehicle.hasActiveSession) {
          window.AppUI.showToast('Remove Locked', 'Vehicles in an active parking session cannot be removed (FR 03).', 'warning');
          return;
        }
        const ok = await window.AppUI.confirmAction({
          title: 'Remove Vehicle',
          message: 'Remove ' + vehicle.registrationNo + ' (' + vehicle.makeModel + ') from your registered vehicles?',
          confirmText: 'Remove Vehicle',
          confirmVariant: 'danger'
        });
        if (!ok) return;
        try {
          await window.API.vehicles.remove(vehicle.vehicleId);
          window.AppUI.showToast('Vehicle Removed', vehicle.registrationNo + ' was removed.', 'success');
          await loadVehicles();
        } catch (err) {
          window.AppUI.showToast('Removal Blocked', err.message, 'danger');
        }
      }
    });

    if (editForm) {
      editForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        window.Validation.clearFormValidation(editForm);
        const regInput = document.getElementById('editVehRegNo');
        const makeInput = document.getElementById('editVehMakeModel');
        const colourInput = document.getElementById('editVehColour');
        const ownerInput = document.getElementById('editVehOwnerName');
        const phoneInput = document.getElementById('editVehOwnerPhone');

        let valid = true;
        if (!window.Validation.isValidVehicleRegNo(regInput.value)) {
          window.Validation.setFieldError(regInput, 'Invalid registration number.');
          valid = false;
        }
        if (!window.Validation.isRequired(makeInput.value)) {
          window.Validation.setFieldError(makeInput, 'Make & model required.');
          valid = false;
        }
        if (!window.Validation.isRequired(colourInput.value)) {
          window.Validation.setFieldError(colourInput, 'Colour required.');
          valid = false;
        }
        if (!window.Validation.isRequired(ownerInput.value)) {
          window.Validation.setFieldError(ownerInput, 'Owner name required.');
          valid = false;
        }
        if (!window.Validation.isValidPhone(phoneInput.value)) {
          window.Validation.setFieldError(phoneInput, 'Valid phone required.');
          valid = false;
        }
        if (!valid) return;

        try {
          await window.API.vehicles.update(document.getElementById('editVehId').value, {
            registrationNo: regInput.value,
            type: document.getElementById('editVehType').value,
            makeModel: makeInput.value.trim(),
            colour: colourInput.value.trim(),
            ownerName: ownerInput.value.trim(),
            ownerPhone: phoneInput.value.trim(),
            notes: document.getElementById('editVehNotes').value.trim()
          });
          const modalInstance = window.bootstrap.Modal.getInstance(document.getElementById('editVehicleModal'));
          if (modalInstance) modalInstance.hide();
          window.AppUI.showToast('Vehicle Updated', 'Vehicle details saved in demo session.', 'success');
          await loadVehicles();
        } catch (err) {
          window.AppUI.showToast('Update Failed', err.message, 'danger');
        }
      });
    }

    await loadVehicles();
  }

  /* ========================================================================
   * MODULE 7: PARKING SLOT AVAILABILITY
   * ======================================================================== */
  async function initDriverSlots() {
    const gridEl = document.getElementById('parkingSlotsGrid');
    const zoneSelect = document.getElementById('slotZoneFilter');
    const typeSelect = document.getElementById('slotTypeFilter');
    const statusSelect = document.getElementById('slotStatusFilter');
    const resetBtn = document.getElementById('resetSlotFiltersBtn');
    if (!gridEl) return;

    let allSlots = [];

    try {
      const [zones, slots] = await Promise.all([
        window.API.zones.list(),
        window.API.slots.list()
      ]);
      allSlots = slots;

      if (zoneSelect) {
        zoneSelect.innerHTML = '<option value="All">All Zones</option>' +
          zones.map(function (z) {
            return '<option value="' + window.AppUI.escapeHtml(z.zoneId) + '">' + window.AppUI.escapeHtml(z.name) + '</option>';
          }).join('');
      }

      updateKpis(allSlots);
      renderGrid();
    } catch (err) {
      gridEl.innerHTML = '<div class="text-danger small">Unable to load parking slots.</div>';
    }

    function updateKpis(slots) {
      setText('slotKpiTotal', slots.length);
      setText('slotKpiAvailable', slots.filter(function (s) { return s.status === 'Available'; }).length);
      setText('slotKpiOccupied', slots.filter(function (s) { return s.status === 'Occupied'; }).length);
      setText('slotKpiReserved', slots.filter(function (s) { return s.status === 'Reserved'; }).length);
      setText('slotKpiUnavailable', slots.filter(function (s) { return s.status === 'Unavailable'; }).length);
    }

    function renderGrid() {
      const zVal = zoneSelect ? zoneSelect.value : 'All';
      const tVal = typeSelect ? typeSelect.value : 'All';
      const sVal = statusSelect ? statusSelect.value : 'All';

      const filtered = allSlots.filter(function (slot) {
        const matchZ = zVal === 'All' || slot.zoneId === zVal;
        const matchT = tVal === 'All' || slot.slotType === tVal;
        const matchS = sVal === 'All' || slot.status === sVal;
        return matchZ && matchT && matchS;
      });

      setText('slotsFilterSummary', 'Showing ' + filtered.length + ' of ' + allSlots.length + ' parking slots');

      if (filtered.length === 0) {
        gridEl.innerHTML = '<div class="text-muted py-4">No parking slots match the selected filters.</div>';
        return;
      }

      const typeIcons = {
        'Two-wheeler': 'bi-bicycle',
        'Car': 'bi-car-front-fill',
        'SUV': 'bi-truck-front-fill',
        'Electric Vehicle': 'bi-ev-front-fill'
      };

      gridEl.innerHTML = filtered.map(function (slot) {
        const statusSlug = slot.status.toLowerCase();
        const icon = typeIcons[slot.slotType] || 'bi-p-square';
        const isAvailable = slot.status === 'Available';
        const actionHtml = isAvailable
          ? '<a href="reservation.html?slotId=' + encodeURIComponent(slot.slotId) + '&zoneId=' + encodeURIComponent(slot.zoneId) + '" class="btn btn-outline-success btn-sm w-100 mt-1">' +
              '<i class="bi bi-calendar-plus me-1"></i>Reserve Slot' +
            '</a>'
          : (slot.maintenanceNote
              ? '<div class="text-muted" style="font-size:0.75rem;"><i class="bi bi-tools me-1"></i>' + window.AppUI.escapeHtml(slot.maintenanceNote) + '</div>'
              : '<div class="text-muted" style="font-size:0.75rem;">Not open for instant booking</div>');

        return '<div class="slot-card slot-' + statusSlug + '">' +
          '<div class="d-flex justify-content-between align-items-start gap-2">' +
            '<div>' +
              '<div class="slot-code tabular-nums">' + window.AppUI.escapeHtml(slot.slotCode) + '</div>' +
              '<div class="small text-muted">' + window.AppUI.escapeHtml(slot.zoneName) + '</div>' +
            '</div>' +
            window.AppUI.statusBadge(slot.status) +
          '</div>' +
          '<div class="d-flex align-items-center gap-2 small fw-medium text-dark">' +
            '<i class="bi ' + icon + ' text-primary"></i>' +
            '<span>' + window.AppUI.escapeHtml(slot.slotType) + '</span>' +
          '</div>' +
          actionHtml +
        '</div>';
      }).join('');
    }

    [zoneSelect, typeSelect, statusSelect].forEach(function (el) {
      if (el) el.addEventListener('change', renderGrid);
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        if (zoneSelect) zoneSelect.value = 'All';
        if (typeSelect) typeSelect.value = 'All';
        if (statusSelect) statusSelect.value = 'All';
        renderGrid();
      });
    }
  }

  /* ========================================================================
   * MODULE 8: PARKING RESERVATION
   * ======================================================================== */
  async function initDriverReservation(user) {
    const form = document.getElementById('reservationForm');
    if (!form) return;

    const vehEl = document.getElementById('resVehicle');
    const zoneEl = document.getElementById('resZone');
    const slotEl = document.getElementById('resSlot');
    const arrivalEl = document.getElementById('resArrival');
    const departureEl = document.getElementById('resDeparture');
    const resetBtn = document.getElementById('resetReservationBtn');
    const alertEl = document.getElementById('reservationAlert');
    const compatGridEl = document.getElementById('compatibleSlotsGrid');

    // Default arrival +30m, departure +2h30m
    const now = new Date();
    const defaultStart = new Date(now.getTime() + 30 * 60000);
    const defaultEnd = new Date(now.getTime() + 150 * 60000);
    arrivalEl.value = toLocalDatetimeValue(defaultStart);
    departureEl.value = toLocalDatetimeValue(defaultEnd);

    let vehicles = [];
    let zones = [];
    let slots = [];
    let tariffs = [];

    try {
      const results = await Promise.all([
        window.API.vehicles.list({ userId: user.userId }),
        window.API.zones.list(),
        window.API.slots.list(),
        window.API.tariffs.list()
      ]);
      vehicles = results[0];
      zones = results[1];
      slots = results[2];
      tariffs = results[3];

      vehEl.innerHTML = '<option value="">Choose vehicle...</option>' +
        vehicles.map(function (v) {
          return '<option value="' + v.vehicleId + '">' +
            window.AppUI.escapeHtml(v.registrationNo + ' (' + v.type + ' - ' + v.makeModel + ')') +
          '</option>';
        }).join('');

      zoneEl.innerHTML = '<option value="">Choose zone...</option>' +
        zones.map(function (z) {
          return '<option value="' + z.zoneId + '">' + window.AppUI.escapeHtml(z.name) + '</option>';
        }).join('');

      // Check URL query params from parking-slots.html
      const params = new URLSearchParams(window.location.search);
      const qSlotId = params.get('slotId');
      const qZoneId = params.get('zoneId');
      if (qZoneId) zoneEl.value = qZoneId;

      if (qSlotId) {
        const targetSlot = slots.find(function (s) { return s.slotId === qSlotId; });
        if (targetSlot) {
          zoneEl.value = targetSlot.zoneId;
          const matchingVeh = vehicles.find(function (v) { return v.type === targetSlot.slotType; });
          if (matchingVeh) vehEl.value = matchingVeh.vehicleId;
        }
      } else if (vehicles.length > 0) {
        vehEl.value = vehicles[0].vehicleId;
      }

      refreshEligibleSlots(qSlotId);
      updateSummary();
    } catch (err) {
      window.AppUI.showToast('Load Error', 'Unable to initialize reservation form.', 'danger');
    }

    function refreshEligibleSlots(preferredSlotId) {
      const selectedVeh = vehicles.find(function (v) { return v.vehicleId === vehEl.value; });
      const selectedZoneId = zoneEl.value;

      const eligible = slots.filter(function (s) {
        const matchZone = !selectedZoneId || s.zoneId === selectedZoneId;
        const matchType = !selectedVeh || s.slotType === selectedVeh.type;
        const usable = s.status === 'Available' || s.status === 'Reserved';
        return matchZone && matchType && usable;
      });

      if (eligible.length === 0) {
        slotEl.innerHTML = '<option value="">No compatible slots in selected zone</option>';
      } else {
        slotEl.innerHTML = '<option value="">Choose compatible slot...</option>' +
          eligible.map(function (s) {
            return '<option value="' + s.slotId + '">' +
              window.AppUI.escapeHtml(s.slotCode + ' — ' + s.zoneName + ' (' + s.status + ')') +
            '</option>';
          }).join('');
        if (preferredSlotId && eligible.some(function (s) { return s.slotId === preferredSlotId; })) {
          slotEl.value = preferredSlotId;
        } else {
          const firstAvail = eligible.find(function (s) { return s.status === 'Available'; }) || eligible[0];
          if (firstAvail) slotEl.value = firstAvail.slotId;
        }
      }

      const isJavaPermitMode = !window.APP_CONFIG.USE_MOCK_DATA && slots.length === 0;
      setText('compatibleSlotsCount', isJavaPermitMode ? 'Permit Application Mode (Java /permits/apply)' : eligible.length + ' compatible slot(s)');
      if (compatGridEl) {
        if (isJavaPermitMode) {
          compatGridEl.innerHTML = '<div class="text-muted small">Connected to Java Permit Backend: select your vehicle and arrival/departure dates to submit a permit application directly for administrator approval.</div>';
        } else if (eligible.length === 0) {
          compatGridEl.innerHTML = '<div class="text-muted small">No matching Available/Reserved slots found for this combination. Try another zone.</div>';
        } else {
          compatGridEl.innerHTML = eligible.map(function (s) {
            const isSelected = slotEl.value === s.slotId;
            return '<div class="slot-card slot-' + s.status.toLowerCase() + (isSelected ? ' border-primary border-2' : '') + '" style="cursor:pointer;" data-pick-slot="' + s.slotId + '" data-pick-zone="' + s.zoneId + '">' +
              '<div class="d-flex justify-content-between align-items-center">' +
                '<span class="slot-code tabular-nums">' + window.AppUI.escapeHtml(s.slotCode) + '</span>' +
                window.AppUI.statusBadge(s.status) +
              '</div>' +
              '<div class="small text-muted">' + window.AppUI.escapeHtml(s.zoneName) + '</div>' +
              '<div class="small fw-semibold text-primary">' + (isSelected ? 'Selected' : 'Click to select') + '</div>' +
            '</div>';
          }).join('');
        }
      }
    }

    if (compatGridEl) {
      compatGridEl.addEventListener('click', function (e) {
        const card = e.target.closest('[data-pick-slot]');
        if (!card) return;
        zoneEl.value = card.getAttribute('data-pick-zone');
        refreshEligibleSlots(card.getAttribute('data-pick-slot'));
        updateSummary();
      });
    }

    function updateSummary() {
      const veh = vehicles.find(function (v) { return v.vehicleId === vehEl.value; });
      const zone = zones.find(function (z) { return z.zoneId === zoneEl.value; });
      const slot = slots.find(function (s) { return s.slotId === slotEl.value; });

      setText('sumVehicle', veh ? veh.registrationNo + ' (' + veh.makeModel + ')' : '—');
      setText('sumVehType', veh ? veh.type : '—');
      setText('sumZone', zone ? zone.name : (slot ? slot.zoneName : '—'));
      setText('sumSlot', slot ? slot.slotCode : '—');
      setText('sumArrival', arrivalEl.value ? window.AppUI.formatDateTime(arrivalEl.value) : '—');
      setText('sumDeparture', departureEl.value ? window.AppUI.formatDateTime(departureEl.value) : '—');

      if (window.Validation.isValidDateWindow(arrivalEl.value, departureEl.value)) {
        const mins = Math.ceil((new Date(departureEl.value) - new Date(arrivalEl.value)) / 60000);
        const hrs = Math.ceil(mins / 60);
        setText('sumDuration', Math.floor(mins / 60) + 'h ' + (mins % 60) + 'm (' + hrs + ' billable hr unit' + (hrs > 1 ? 's' : '') + ')');
        if (veh) {
          const t = tariffs.find(function (tf) { return tf.vehicleType === veh.type; });
          const est = t ? (Number(t.baseCharge) + hrs * Number(t.hourlyRate)) : 0;
          setText('sumEstFee', window.AppUI.formatCurrency(est));
        } else {
          setText('sumEstFee', '—');
        }
      } else {
        setText('sumDuration', 'Invalid time window');
        setText('sumEstFee', '—');
      }
    }

    vehEl.addEventListener('change', function () {
      refreshEligibleSlots();
      updateSummary();
    });
    zoneEl.addEventListener('change', function () {
      refreshEligibleSlots();
      updateSummary();
    });
    slotEl.addEventListener('change', function () {
      refreshEligibleSlots(slotEl.value);
      updateSummary();
    });
    arrivalEl.addEventListener('change', updateSummary);
    departureEl.addEventListener('change', updateSummary);

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        form.reset();
        arrivalEl.value = toLocalDatetimeValue(defaultStart);
        departureEl.value = toLocalDatetimeValue(defaultEnd);
        window.Validation.clearFormValidation(form);
        if (alertEl) alertEl.classList.add('d-none');
        refreshEligibleSlots();
        updateSummary();
      });
    }

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (alertEl) alertEl.classList.add('d-none');
      window.Validation.clearFormValidation(form);

      const isJavaPermitMode = !window.APP_CONFIG.USE_MOCK_DATA && slots.length === 0;
      let valid = true;
      if (!vehEl.value) {
        window.Validation.setFieldError(vehEl, 'Select a registered vehicle.');
        valid = false;
      }
      if (!isJavaPermitMode && !zoneEl.value) {
        window.Validation.setFieldError(zoneEl, 'Select a parking zone.');
        valid = false;
      }
      if (!isJavaPermitMode && !slotEl.value) {
        window.Validation.setFieldError(slotEl, 'Select an eligible slot.');
        valid = false;
      }
      if (!arrivalEl.value) {
        window.Validation.setFieldError(arrivalEl, 'Select arrival time.');
        valid = false;
      }
      if (!window.Validation.isValidDateWindow(arrivalEl.value, departureEl.value)) {
        window.Validation.setFieldError(departureEl, 'Departure must occur after arrival (BR 03).');
        valid = false;
      }
      if (!valid) return;

      const selectedSlot = slots.find(function (s) { return s.slotId === slotEl.value; });
      const ok = await window.AppUI.confirmAction({
        title: isJavaPermitMode ? 'Submit Parking Permit Application' : 'Confirm Parking Reservation',
        message: (isJavaPermitMode ? 'Submit permit application from ' : ('Confirm booking for slot ' + (selectedSlot ? selectedSlot.slotCode : '') + ' from ')) +
          window.AppUI.formatDateTime(arrivalEl.value) + ' to ' + window.AppUI.formatDateTime(departureEl.value) + '?',
        confirmText: isJavaPermitMode ? 'Submit Permit' : 'Confirm Booking',
        confirmVariant: 'primary'
      });
      if (!ok) return;

      try {
        const booking = await window.API.bookings.create({
          userId: user.userId,
          applicantId: user.applicantId,
          vehicleId: vehEl.value,
          slotId: slotEl.value || null,
          arrivalTime: arrivalEl.value,
          departureTime: departureEl.value
        });
        slots = await window.API.slots.list();
        refreshEligibleSlots();
        updateSummary();
        if (alertEl) {
          alertEl.className = 'alert alert-success';
          alertEl.innerHTML = '<i class="bi bi-check-circle-fill me-2"></i>Booking <strong>' +
            window.AppUI.escapeHtml(booking.bookingId) + '</strong> confirmed! ' +
            '<a href="bookings.html" class="alert-link">View My Bookings</a>';
          alertEl.classList.remove('d-none');
        }
        window.AppUI.showToast('Booking Confirmed', 'Reference ' + booking.bookingId + ' created.', 'success');
      } catch (err) {
        if (alertEl) {
          alertEl.className = 'alert alert-danger';
          alertEl.textContent = err.message || 'Unable to create booking.';
          alertEl.classList.remove('d-none');
        }
        window.AppUI.showToast('Booking Blocked', err.message, 'danger');
      }
    });
  }

  function toLocalDatetimeValue(date) {
    const pad = function (n) { return String(n).padStart(2, '0'); };
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) +
      'T' + pad(date.getHours()) + ':' + pad(date.getMinutes());
  }

  /* ========================================================================
   * MODULE 9: MY BOOKINGS
   * ======================================================================== */
  async function initDriverBookings(user) {
    const tbody = document.getElementById('driverBookingsBody');
    const searchInput = document.getElementById('bookingSearchInput');
    const statusFilter = document.getElementById('bookingStatusFilter');
    if (!tbody) return;

    let allBookings = [];

    async function loadBookings() {
      try {
        allBookings = await window.API.bookings.list({ userId: user.userId });
        renderTable();
      } catch (err) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center text-danger py-4">Failed to load bookings.</td></tr>';
      }
    }

    function renderTable() {
      const q = (searchInput ? searchInput.value : '').trim().toLowerCase();
      const sVal = statusFilter ? statusFilter.value : 'All';

      const filtered = allBookings.filter(function (b) {
        const matchStatus = sVal === 'All' || b.status === sVal;
        const matchQ = !q ||
          b.bookingId.toLowerCase().includes(q) ||
          b.registrationNo.toLowerCase().includes(q) ||
          b.slotCode.toLowerCase().includes(q);
        return matchStatus && matchQ;
      });

      setText('bookingCountCaption', 'Showing ' + filtered.length + ' of ' + allBookings.length + ' bookings');

      if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4">No bookings match your search/filter.</td></tr>';
        return;
      }

      tbody.innerHTML = filtered.map(function (b) {
        const canCancel = b.status === 'Pending' || b.status === 'Confirmed';
        return '<tr>' +
          '<td class="fw-bold tabular-nums">' + window.AppUI.escapeHtml(b.bookingId) + '</td>' +
          '<td><div class="fw-semibold tabular-nums">' + window.AppUI.escapeHtml(b.registrationNo) + '</div><div class="small text-muted">' + window.AppUI.escapeHtml(b.vehicleType) + '</div></td>' +
          '<td><div class="fw-semibold">' + window.AppUI.escapeHtml(b.slotCode) + '</div><div class="small text-muted">' + window.AppUI.escapeHtml(b.zoneName) + '</div></td>' +
          '<td class="small tabular-nums">' + window.AppUI.formatDateTime(b.arrivalTime) + '</td>' +
          '<td class="small tabular-nums">' + window.AppUI.formatDateTime(b.departureTime) + '</td>' +
          '<td>' + window.AppUI.statusBadge(b.status) + '</td>' +
          '<td class="text-end text-nowrap">' +
            '<button type="button" class="btn btn-outline-secondary btn-sm me-1" data-booking-action="view" data-id="' + b.bookingId + '"><i class="bi bi-eye"></i></button>' +
            (canCancel
              ? '<button type="button" class="btn btn-outline-danger btn-sm" data-booking-action="cancel" data-id="' + b.bookingId + '"><i class="bi bi-x-circle me-1"></i>Cancel</button>'
              : '<span class="text-muted small">—</span>') +
          '</td>' +
        '</tr>';
      }).join('');
    }

    if (searchInput) searchInput.addEventListener('input', renderTable);
    if (statusFilter) statusFilter.addEventListener('change', renderTable);

    tbody.addEventListener('click', async function (e) {
      const btn = e.target.closest('button[data-booking-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-booking-action');
      const id = btn.getAttribute('data-id');
      const booking = allBookings.find(function (b) { return b.bookingId === id; });
      if (!booking) return;

      if (action === 'view') {
        document.getElementById('bookingDetailBody').innerHTML =
          '<dl class="row small mb-0">' +
            '<dt class="col-5 text-muted mb-2">Booking Ref</dt><dd class="col-7 fw-bold tabular-nums mb-2">' + window.AppUI.escapeHtml(booking.bookingId) + '</dd>' +
            '<dt class="col-5 text-muted mb-2">Vehicle</dt><dd class="col-7 mb-2">' + window.AppUI.escapeHtml(booking.registrationNo + ' (' + booking.vehicleType + ')') + '</dd>' +
            '<dt class="col-5 text-muted mb-2">Parking Slot</dt><dd class="col-7 mb-2">' + window.AppUI.escapeHtml(booking.slotCode + ' — ' + booking.zoneName) + '</dd>' +
            '<dt class="col-5 text-muted mb-2">Arrival Window</dt><dd class="col-7 tabular-nums mb-2">' + window.AppUI.formatDateTime(booking.arrivalTime) + '</dd>' +
            '<dt class="col-5 text-muted mb-2">Departure Window</dt><dd class="col-7 tabular-nums mb-2">' + window.AppUI.formatDateTime(booking.departureTime) + '</dd>' +
            '<dt class="col-5 text-muted mb-2">Status</dt><dd class="col-7 mb-2">' + window.AppUI.statusBadge(booking.status) + '</dd>' +
            '<dt class="col-5 text-muted">Requested At</dt><dd class="col-7 tabular-nums">' + window.AppUI.formatDateTime(booking.createdAt) + '</dd>' +
          '</dl>';
        new window.bootstrap.Modal(document.getElementById('bookingDetailModal')).show();
      } else if (action === 'cancel') {
        const ok = await window.AppUI.confirmAction({
          title: 'Cancel Booking',
          message: 'Cancel reservation ' + booking.bookingId + ' for slot ' + booking.slotCode + '?',
          confirmText: 'Yes, Cancel Booking',
          confirmVariant: 'danger'
        });
        if (!ok) return;
        try {
          await window.API.bookings.cancel(booking.bookingId, user);
          window.AppUI.showToast('Booking Cancelled', booking.bookingId + ' has been cancelled.', 'warning');
          await loadBookings();
        } catch (err) {
          window.AppUI.showToast('Action Failed', err.message, 'danger');
        }
      }
    });

    await loadBookings();
  }

  /* ========================================================================
   * PARKING HISTORY & RECEIPTS
   * ======================================================================== */
  async function initDriverHistory(user) {
    const tbody = document.getElementById('driverHistoryBody');
    const statusFilter = document.getElementById('historyStatusFilter');
    if (!tbody) return;

    let allSessions = [];

    async function loadHistory() {
      try {
        allSessions = await window.API.sessions.list({ userId: user.userId });
        renderTable();
      } catch (err) {
        tbody.innerHTML = '<tr><td colspan="8" class="text-center text-danger py-4">Failed to load parking history.</td></tr>';
      }
    }

    function renderTable() {
      const sVal = statusFilter ? statusFilter.value : 'All';
      const filtered = allSessions.filter(function (s) {
        return sVal === 'All' || s.status === sVal;
      });

      setText('historyCountCaption', 'Showing ' + filtered.length + ' parking session(s)');

      if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted py-4">No parking sessions found.</td></tr>';
        return;
      }

      tbody.innerHTML = filtered.map(function (s) {
        const receiptBtn = s.receiptNo
          ? '<button type="button" class="btn btn-outline-primary btn-sm" data-receipt="' + s.receiptNo + '"><i class="bi bi-receipt me-1"></i>' + window.AppUI.escapeHtml(s.receiptNo) + '</button>'
          : '<span class="text-muted small">Pending exit</span>';

        return '<tr>' +
          '<td class="fw-bold tabular-nums">' + window.AppUI.escapeHtml(s.sessionId) + '<div class="mt-1">' + window.AppUI.statusBadge(s.status) + '</div></td>' +
          '<td><div class="fw-semibold tabular-nums">' + window.AppUI.escapeHtml(s.registrationNo) + '</div><div class="small text-muted">' + window.AppUI.escapeHtml(s.vehicleType) + '</div></td>' +
          '<td><div class="fw-semibold">' + window.AppUI.escapeHtml(s.slotCode) + '</div><div class="small text-muted">' + window.AppUI.escapeHtml(s.zoneName) + '</div></td>' +
          '<td class="small tabular-nums">' + window.AppUI.formatDateTime(s.entryTime) + '</td>' +
          '<td class="small tabular-nums">' + window.AppUI.formatDateTime(s.exitTime) + '</td>' +
          '<td class="fw-semibold tabular-nums">' + (s.status === 'Active' ? 'Running' : window.AppUI.formatCurrency(s.calculatedFee)) + '</td>' +
          '<td>' + window.AppUI.statusBadge(s.paymentStatus) + '</td>' +
          '<td class="text-end">' + receiptBtn + '</td>' +
        '</tr>';
      }).join('');
    }

    if (statusFilter) statusFilter.addEventListener('change', renderTable);

    tbody.addEventListener('click', async function (e) {
      const btn = e.target.closest('button[data-receipt]');
      if (!btn) return;
      const receiptNo = btn.getAttribute('data-receipt');
      try {
        const r = await window.API.payments.getReceipt(receiptNo);
        const snap = r.appliedRateSnapshot || {};
        document.getElementById('receiptModalBody').innerHTML =
          '<div class="receipt-box">' +
            '<div class="text-center border-bottom pb-3 mb-3">' +
              '<div class="fw-bold text-primary">VEHICLE PARKING PERMIT REGISTER</div>' +
              '<div class="small text-muted">KLE Technological University &bull; Official Payment Receipt</div>' +
              '<div class="fw-bold fs-5 mt-2 tabular-nums">' + window.AppUI.escapeHtml(r.receiptNo) + '</div>' +
            '</div>' +
            '<dl class="row small mb-2">' +
              '<dt class="col-5 text-muted mb-1">Session ID</dt><dd class="col-7 tabular-nums mb-1">' + window.AppUI.escapeHtml(r.sessionId) + '</dd>' +
              '<dt class="col-5 text-muted mb-1">Vehicle</dt><dd class="col-7 fw-semibold tabular-nums mb-1">' + window.AppUI.escapeHtml(r.registrationNo + ' (' + r.vehicleType + ')') + '</dd>' +
              '<dt class="col-5 text-muted mb-1">Slot &amp; Zone</dt><dd class="col-7 mb-1">' + window.AppUI.escapeHtml(r.slotCode + ' — ' + r.zoneName) + '</dd>' +
              '<dt class="col-5 text-muted mb-1">Entry Time</dt><dd class="col-7 tabular-nums mb-1">' + window.AppUI.formatDateTime(r.entryTime) + '</dd>' +
              '<dt class="col-5 text-muted mb-1">Exit Time</dt><dd class="col-7 tabular-nums mb-1">' + window.AppUI.formatDateTime(r.exitTime) + '</dd>' +
              '<dt class="col-5 text-muted mb-1">Tariff Snapshot</dt><dd class="col-7 tabular-nums mb-1">Base ' + window.AppUI.formatCurrency(snap.baseCharge || 0) + ' + ' + window.AppUI.formatCurrency(snap.hourlyRate || 0) + '/hr (' + (snap.gracePeriodMinutes || 10) + 'm grace)</dd>' +
              '<dt class="col-5 text-muted mb-1">Payment Method</dt><dd class="col-7 mb-1">' + window.AppUI.escapeHtml(r.method) + ' (' + window.AppUI.escapeHtml(r.referenceNo) + ')</dd>' +
              '<dt class="col-5 text-muted mb-1">Payment Status</dt><dd class="col-7 mb-1">' + window.AppUI.statusBadge(r.paymentStatus) + '</dd>' +
            '</dl>' +
            '<div class="border-top pt-2 mt-2 d-flex justify-content-between align-items-center">' +
              '<span class="fw-bold">Total Amount Paid</span>' +
              '<span class="fs-5 fw-bold text-primary tabular-nums">' + window.AppUI.formatCurrency(r.amount) + '</span>' +
            '</div>' +
          '</div>';
        new window.bootstrap.Modal(document.getElementById('receiptModal')).show();
      } catch (err) {
        window.AppUI.showToast('Receipt Error', err.message, 'danger');
      }
    });

    await loadHistory();
  }
})(window, document);
