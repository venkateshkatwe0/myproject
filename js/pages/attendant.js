/**
 * ============================================================================
 * Vehicle Parking Permit Register - Parking Attendant Portal (Module 10)
 * Engine 2: Interface & Access (Frontend)
 * ============================================================================
 * Implements FR 10-FR 16, UC 03, UC 04, and SRS Section 6.3 exception handling.
 */

(function (window, document) {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    if (!window.AppUI) return;
    const currentUser = window.AppUI.renderDashboardShell({
      role: 'Parking Attendant',
      activeNav: 'dashboard',
      pageTitle: 'Attendant Gate Desk'
    });
    if (currentUser) {
      initAttendantDashboard(currentUser);
    }
  });

  async function initAttendantDashboard(attendantUser) {
    const zoneSelect = document.getElementById('attendantZoneSelector');
    const lookupForm = document.getElementById('vehicleLookupForm');
    const entryForm = document.getElementById('recordEntryForm');
    const exitForm = document.getElementById('exitSessionForm');
    const maintForm = document.getElementById('slotMaintenanceForm');
    const sessionSearch = document.getElementById('attSessionSearch');
    const sessionStatusFilter = document.getElementById('attSessionStatusFilter');

    let zones = [];
    let slots = [];
    let sessions = [];
    let vehicles = [];
    let bookings = [];

    const entryTimeInput = document.getElementById('entryTimeInput');
    if (entryTimeInput) entryTimeInput.value = toLocalDatetime(new Date());

    async function refreshAll() {
      const results = await Promise.all([
        window.API.zones.list(),
        window.API.slots.list(),
        window.API.sessions.list(),
        window.API.vehicles.list(),
        window.API.bookings.list()
      ]);
      zones = results[0];
      slots = results[1];
      sessions = results[2];
      vehicles = results[3];
      bookings = results[4];

      if (zoneSelect && zoneSelect.options.length === 0) {
        zoneSelect.innerHTML = '<option value="All">All Campus Zones</option>' +
          zones.map(function (z) {
            return '<option value="' + z.zoneId + '">' + window.AppUI.escapeHtml(z.name) + '</option>';
          }).join('');
        zoneSelect.value = attendantUser.assignedZoneId || 'Z1';
      }

      const assignedZone = zones.find(function (z) { return z.zoneId === (attendantUser.assignedZoneId || 'Z1'); });
      setText('attendantWelcomeHeading', 'Gate Desk — ' + attendantUser.name);
      setText('attendantAssignedZoneBadge', assignedZone ? assignedZone.name : 'Campus Gate');
      setText('attendantDutyInfo', 'Attendant ID #' + attendantUser.userId + ' (' + attendantUser.email + ') • Assigned to ' + (assignedZone ? assignedZone.name : 'All Zones'));

      renderZoneStatsAndGrid();
      populateEntrySlotDropdown();
      renderSessionsTable();
    }

    function renderZoneStatsAndGrid() {
      const activeZoneId = zoneSelect ? zoneSelect.value : 'All';
      const scopedSlots = activeZoneId === 'All' ? slots : slots.filter(function (s) { return s.zoneId === activeZoneId; });

      setText('attKpiAvailable', scopedSlots.filter(function (s) { return s.status === 'Available'; }).length);
      setText('attKpiOccupied', scopedSlots.filter(function (s) { return s.status === 'Occupied'; }).length);
      setText('attKpiReserved', scopedSlots.filter(function (s) { return s.status === 'Reserved'; }).length);
      setText('attKpiActiveSessions', sessions.filter(function (s) { return s.status === 'Active'; }).length);

      const gridEl = document.getElementById('attZoneSlotsGrid');
      if (!gridEl) return;

      gridEl.innerHTML = scopedSlots.map(function (slot) {
        const slug = slot.status.toLowerCase();
        let actionBtn = '';
        if (slot.status === 'Available') {
          actionBtn = '<button type="button" class="btn btn-outline-secondary btn-sm w-100 mt-1" data-maint-slot="' + slot.slotId + '" data-target="Unavailable">Mark Maintenance</button>';
        } else if (slot.status === 'Unavailable') {
          actionBtn = '<button type="button" class="btn btn-outline-success btn-sm w-100 mt-1" data-maint-slot="' + slot.slotId + '" data-target="Available">Restore Available</button>';
        } else {
          actionBtn = '<div class="small text-muted">Active / Held</div>';
        }

        return '<div class="slot-card slot-' + slug + '">' +
          '<div class="d-flex justify-content-between align-items-start gap-2">' +
            '<div><div class="slot-code tabular-nums">' + window.AppUI.escapeHtml(slot.slotCode) + '</div>' +
            '<div class="small text-muted">' + window.AppUI.escapeHtml(slot.zoneName) + '</div></div>' +
            window.AppUI.statusBadge(slot.status) +
          '</div>' +
          '<div class="small fw-medium">' + window.AppUI.escapeHtml(slot.slotType) + '</div>' +
          (slot.maintenanceNote ? '<div class="small text-muted"><i class="bi bi-tools me-1"></i>' + window.AppUI.escapeHtml(slot.maintenanceNote) + '</div>' : '') +
          actionBtn +
        '</div>';
      }).join('');
    }

    function populateEntrySlotDropdown() {
      const slotSelect = document.getElementById('entrySlotId');
      if (!slotSelect) return;
      const eligible = slots.filter(function (s) { return s.status === 'Available' || s.status === 'Reserved'; });
      slotSelect.innerHTML = '<option value="">Select available or reserved slot...</option>' +
        eligible.map(function (s) {
          return '<option value="' + s.slotId + '">' +
            window.AppUI.escapeHtml(s.slotCode + ' — ' + s.slotType + ' (' + s.zoneName + ') [' + s.status + ']') +
          '</option>';
        }).join('');
    }

    function renderSessionsTable() {
      const tbody = document.getElementById('attSessionsBody');
      if (!tbody) return;

      const q = (sessionSearch ? sessionSearch.value : '').trim().toLowerCase();
      const sFilter = sessionStatusFilter ? sessionStatusFilter.value : 'Active';

      const filtered = sessions.filter(function (s) {
        const matchStatus = sFilter === 'All' || s.status === sFilter;
        const matchQ = !q ||
          s.sessionId.toLowerCase().includes(q) ||
          s.registrationNo.toLowerCase().includes(q) ||
          s.slotCode.toLowerCase().includes(q);
        return matchStatus && matchQ;
      });

      setText('attSessionsCaption', 'Showing ' + filtered.length + ' session(s)');

      if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4">No matching parking sessions found.</td></tr>';
        return;
      }

      tbody.innerHTML = filtered.map(function (s) {
        const isActive = s.status === 'Active';
        return '<tr>' +
          '<td class="fw-bold tabular-nums">' + window.AppUI.escapeHtml(s.sessionId) + '</td>' +
          '<td><div class="fw-semibold tabular-nums">' + window.AppUI.escapeHtml(s.registrationNo) + '</div><div class="small text-muted">' + window.AppUI.escapeHtml(s.vehicleType) + ' &bull; ' + window.AppUI.escapeHtml(s.driverName) + '</div></td>' +
          '<td><div class="fw-semibold">' + window.AppUI.escapeHtml(s.slotCode) + '</div><div class="small text-muted">' + window.AppUI.escapeHtml(s.zoneName) + '</div></td>' +
          '<td class="small tabular-nums">' + window.AppUI.formatDateTime(s.entryTime) + '</td>' +
          '<td class="small">' + window.AppUI.escapeHtml(s.entryAttendantName) + '</td>' +
          '<td>' + window.AppUI.statusBadge(s.status) + '</td>' +
          '<td class="text-end text-nowrap">' +
            '<button type="button" class="btn btn-outline-secondary btn-sm me-1" data-att-action="details" data-id="' + s.sessionId + '"><i class="bi bi-eye"></i></button>' +
            (isActive
              ? '<button type="button" class="btn btn-danger btn-sm" data-att-action="exit" data-id="' + s.sessionId + '"><i class="bi bi-box-arrow-right me-1"></i>Process Exit</button>'
              : (s.receiptNo ? '<button type="button" class="btn btn-outline-primary btn-sm" data-att-action="receipt" data-receipt="' + s.receiptNo + '"><i class="bi bi-receipt me-1"></i>Receipt</button>' : '')) +
          '</td>' +
        '</tr>';
      }).join('');
    }

    // Lookup Vehicle Registration Number
    if (lookupForm) {
      lookupForm.addEventListener('submit', function (e) {
        e.preventDefault();
        window.Validation.clearFormValidation(lookupForm);
        const input = document.getElementById('lookupRegInput');
        const box = document.getElementById('lookupResultBox');
        if (!window.Validation.isValidVehicleRegNo(input.value)) {
          window.Validation.setFieldError(input, 'Enter a valid registration number.');
          return;
        }
        window.Validation.setFieldValid(input);
        const plate = window.Validation.normalizeRegNo(input.value);

        const vehicle = vehicles.find(function (v) { return window.Validation.normalizeRegNo(v.registrationNo) === plate; });
        if (!vehicle) {
          box.innerHTML = '<div class="text-danger fw-semibold"><i class="bi bi-x-circle me-1"></i>No registered vehicle found for <code>' + window.AppUI.escapeHtml(plate) + '</code>.</div>';
          return;
        }

        const activeSes = sessions.find(function (s) { return s.vehicleId === vehicle.vehicleId && s.status === 'Active'; });
        const confirmedBk = bookings.find(function (b) { return b.vehicleId === vehicle.vehicleId && b.status === 'Confirmed'; });

        let html =
          '<div class="d-flex justify-content-between align-items-center mb-2">' +
            '<span class="fw-bold fs-6 text-dark tabular-nums">' + window.AppUI.escapeHtml(vehicle.registrationNo) + '</span>' +
            '<span class="badge bg-primary-subtle text-primary">' + window.AppUI.escapeHtml(vehicle.type) + '</span>' +
          '</div>' +
          '<div class="mb-2">Model: <strong>' + window.AppUI.escapeHtml(vehicle.makeModel) + '</strong> &bull; Owner: ' + window.AppUI.escapeHtml(vehicle.ownerName) + '</div>';

        if (activeSes) {
          html += '<div class="alert alert-danger py-2 px-3 mb-2"><strong>Active Session:</strong> ' +
            window.AppUI.escapeHtml(activeSes.sessionId) + ' at slot <strong>' + window.AppUI.escapeHtml(activeSes.slotCode) + '</strong> since ' +
            window.AppUI.formatDateTime(activeSes.entryTime) + '.</div>';
        } else if (confirmedBk) {
          html += '<div class="alert alert-success py-2 px-3 mb-2"><strong>Confirmed Booking:</strong> ' +
            window.AppUI.escapeHtml(confirmedBk.bookingId) + ' for slot <strong>' + window.AppUI.escapeHtml(confirmedBk.slotCode) + '</strong>.</div>' +
            '<button type="button" class="btn btn-success btn-sm" id="prefillFromLookupBtn">Prefill Entry Form</button>';
        } else {
          html += '<div class="alert alert-info py-2 px-3 mb-2">No active booking. Eligible for walk-in compatible slot assignment (SRS 6.3).</div>' +
            '<button type="button" class="btn btn-primary btn-sm" id="prefillWalkInBtn">Prefill Walk-in Entry</button>';
        }

        box.innerHTML = html;

        const prefillBkBtn = document.getElementById('prefillFromLookupBtn');
        if (prefillBkBtn && confirmedBk) {
          prefillBkBtn.addEventListener('click', function () {
            document.getElementById('entryRegNo').value = vehicle.registrationNo;
            document.getElementById('entryBookingId').value = confirmedBk.bookingId;
            document.getElementById('entrySlotId').value = confirmedBk.slotId;
          });
        }
        const prefillWalkBtn = document.getElementById('prefillWalkInBtn');
        if (prefillWalkBtn) {
          prefillWalkBtn.addEventListener('click', function () {
            document.getElementById('entryRegNo').value = vehicle.registrationNo;
            document.getElementById('entryBookingId').value = '';
            const compatSlot = slots.find(function (s) { return s.slotType === vehicle.type && s.status === 'Available'; });
            if (compatSlot) document.getElementById('entrySlotId').value = compatSlot.slotId;
          });
        }
      });
    }

    // Record Entry Form
    if (entryForm) {
      entryForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const alertEl = document.getElementById('entryAlert');
        alertEl.classList.add('d-none');
        window.Validation.clearFormValidation(entryForm);

        const regInput = document.getElementById('entryRegNo');
        const bookingInput = document.getElementById('entryBookingId');
        const slotSelect = document.getElementById('entrySlotId');
        const timeInput = document.getElementById('entryTimeInput');

        let valid = true;
        if (!window.Validation.isValidVehicleRegNo(regInput.value)) {
          window.Validation.setFieldError(regInput, 'Enter a valid registration number.');
          valid = false;
        }
        if (!slotSelect.value) {
          window.Validation.setFieldError(slotSelect, 'Select an eligible slot.');
          valid = false;
        }
        if (!valid) return;

        try {
          const ses = await window.API.sessions.recordEntry({
            registrationNo: regInput.value,
            bookingId: bookingInput.value.trim() || null,
            slotId: slotSelect.value,
            entryTime: timeInput.value || new Date().toISOString().slice(0, 19)
          }, attendantUser);

          alertEl.className = 'alert alert-success';
          alertEl.innerHTML = '<i class="bi bi-check-circle-fill me-2"></i>Entry recorded! Session <strong>' +
            window.AppUI.escapeHtml(ses.sessionId) + '</strong> started and slot marked Occupied.';
          alertEl.classList.remove('d-none');
          window.AppUI.showToast('Vehicle Entry Recorded', 'Session ' + ses.sessionId + ' is now Active.', 'success');
          entryForm.reset();
          entryTimeInput.value = toLocalDatetime(new Date());
          await refreshAll();
        } catch (err) {
          alertEl.className = 'alert alert-danger';
          alertEl.textContent = err.message || 'Entry failed.';
          alertEl.classList.remove('d-none');
          window.AppUI.showToast('Entry Blocked', err.message, 'danger');
        }
      });

      const clearBtn = document.getElementById('clearEntryFormBtn');
      if (clearBtn) {
        clearBtn.addEventListener('click', function () {
          entryForm.reset();
          entryTimeInput.value = toLocalDatetime(new Date());
          window.Validation.clearFormValidation(entryForm);
          document.getElementById('entryAlert').classList.add('d-none');
        });
      }
    }

    // Sessions Table Actions (Details, Process Exit, Receipt)
    const sessionsBody = document.getElementById('attSessionsBody');
    if (sessionsBody) {
      sessionsBody.addEventListener('click', async function (e) {
        const btn = e.target.closest('button[data-att-action]');
        if (!btn) return;
        const action = btn.getAttribute('data-att-action');
        const sessionId = btn.getAttribute('data-id');

        if (action === 'details') {
          const ses = sessions.find(function (s) { return s.sessionId === sessionId; });
          if (!ses) return;
          document.getElementById('attDetailModalTitle').textContent = 'Session ' + ses.sessionId;
          document.getElementById('attDetailModalBody').innerHTML =
            '<dl class="row small mb-0">' +
              '<dt class="col-5 text-muted mb-2">Vehicle</dt><dd class="col-7 fw-bold tabular-nums mb-2">' + window.AppUI.escapeHtml(ses.registrationNo + ' (' + ses.vehicleType + ')') + '</dd>' +
              '<dt class="col-5 text-muted mb-2">Driver</dt><dd class="col-7 mb-2">' + window.AppUI.escapeHtml(ses.driverName) + '</dd>' +
              '<dt class="col-5 text-muted mb-2">Slot &amp; Zone</dt><dd class="col-7 mb-2">' + window.AppUI.escapeHtml(ses.slotCode + ' — ' + ses.zoneName) + '</dd>' +
              '<dt class="col-5 text-muted mb-2">Entry Time</dt><dd class="col-7 tabular-nums mb-2">' + window.AppUI.formatDateTime(ses.entryTime) + '</dd>' +
              '<dt class="col-5 text-muted mb-2">Exit Time</dt><dd class="col-7 tabular-nums mb-2">' + window.AppUI.formatDateTime(ses.exitTime) + '</dd>' +
              '<dt class="col-5 text-muted mb-2">Logged By</dt><dd class="col-7 mb-2">' + window.AppUI.escapeHtml(ses.entryAttendantName) + '</dd>' +
              '<dt class="col-5 text-muted mb-2">Session Status</dt><dd class="col-7 mb-2">' + window.AppUI.statusBadge(ses.status) + '</dd>' +
              '<dt class="col-5 text-muted">Payment Status</dt><dd class="col-7">' + window.AppUI.statusBadge(ses.paymentStatus) + '</dd>' +
            '</dl>';
          new window.bootstrap.Modal(document.getElementById('attSessionDetailModal')).show();
        } else if (action === 'exit') {
          await openExitModal(sessionId);
        } else if (action === 'receipt') {
          const rNo = btn.getAttribute('data-receipt');
          await showReceiptModal(rNo);
        }
      });
    }

    async function openExitModal(sessionId) {
      document.getElementById('exitSessionId').value = sessionId;
      document.getElementById('exitTimeInput').value = toLocalDatetime(new Date());
      document.getElementById('exitExtraCharge').value = 0;
      document.getElementById('exitDiscount').value = 0;
      document.getElementById('exitPayStatus').value = 'Successful';
      document.getElementById('exitPayRef').value = 'UPI-' + Date.now().toString().slice(-6);
      await updateExitFeePreview();
      new window.bootstrap.Modal(document.getElementById('exitSessionModal')).show();
    }

    async function updateExitFeePreview() {
      const sessionId = document.getElementById('exitSessionId').value;
      const exitTime = document.getElementById('exitTimeInput').value;
      const extra = document.getElementById('exitExtraCharge').value;
      const discount = document.getElementById('exitDiscount').value;
      const card = document.getElementById('exitFeeSummaryCard');
      try {
        const preview = await window.API.sessions.previewExit(sessionId, exitTime, extra, discount);
        card.innerHTML =
          '<div class="d-flex justify-content-between align-items-center mb-2">' +
            '<span class="fw-bold">Fee Calculation Preview (FR 13 &amp; FR 14)</span>' +
            '<span class="badge bg-primary-subtle text-primary">' + window.AppUI.escapeHtml(preview.vehicleType) + ' (' + preview.tariffVersion + ')</span>' +
          '</div>' +
          '<div class="row g-2 small">' +
            '<div class="col-sm-6">Entry: <strong class="tabular-nums">' + window.AppUI.formatDateTime(preview.entryTime) + '</strong></div>' +
            '<div class="col-sm-6">Duration: <strong>' + preview.totalMinutes + ' mins</strong> (Grace: ' + preview.gracePeriodMinutes + 'm)</div>' +
            '<div class="col-sm-6">Base Charge: <strong class="tabular-nums">' + window.AppUI.formatCurrency(preview.baseCharge) + '</strong></div>' +
            '<div class="col-sm-6">Hourly (' + preview.billableHours + ' hr &times; ' + window.AppUI.formatCurrency(preview.hourlyRate) + '): <strong class="tabular-nums">' + window.AppUI.formatCurrency(preview.billableHours * preview.hourlyRate) + '</strong></div>' +
          '</div>' +
          '<hr class="my-2">' +
          '<div class="d-flex justify-content-between align-items-center">' +
            '<span class="fw-bold">Total Amount Due</span>' +
            '<span class="fs-4 fw-bold text-primary tabular-nums">' + window.AppUI.formatCurrency(preview.amountDue) + '</span>' +
          '</div>';
        document.getElementById('exitAmountPaid').value = preview.amountDue.toFixed(2);
      } catch (err) {
        card.innerHTML = '<div class="text-danger small">' + window.AppUI.escapeHtml(err.message) + '</div>';
      }
    }

    ['exitTimeInput', 'exitExtraCharge', 'exitDiscount'].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) el.addEventListener('change', updateExitFeePreview);
    });

    if (exitForm) {
      exitForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const sessionId = document.getElementById('exitSessionId').value;
        try {
          const result = await window.API.sessions.recordExit(sessionId, {
            exitTime: document.getElementById('exitTimeInput').value,
            additionalCharges: document.getElementById('exitExtraCharge').value,
            discount: document.getElementById('exitDiscount').value,
            method: document.getElementById('exitPayMethod').value,
            paymentStatus: document.getElementById('exitPayStatus').value,
            amountPaid: document.getElementById('exitAmountPaid').value,
            referenceNo: document.getElementById('exitPayRef').value.trim()
          }, attendantUser);

          const modal = window.bootstrap.Modal.getInstance(document.getElementById('exitSessionModal'));
          if (modal) modal.hide();

          window.AppUI.showToast('Session Closed', 'Slot released and payment recorded (' + result.payment.paymentStatus + ').', 'success');
          await refreshAll();
          if (result.payment.receiptNo) {
            await showReceiptModal(result.payment.receiptNo);
          }
        } catch (err) {
          window.AppUI.showToast('Exit Failed', err.message, 'danger');
        }
      });
    }

    async function showReceiptModal(receiptNo) {
      const r = await window.API.payments.getReceipt(receiptNo);
      const snap = r.appliedRateSnapshot || {};
      document.getElementById('attDetailModalTitle').textContent = 'Payment Receipt — ' + r.receiptNo;
      document.getElementById('attDetailModalBody').innerHTML =
        '<div class="receipt-box">' +
          '<div class="text-center border-bottom pb-2 mb-3">' +
            '<div class="fw-bold text-primary">VEHICLE PARKING PERMIT REGISTER</div>' +
            '<div class="small text-muted">Gate Receipt &bull; ' + window.AppUI.escapeHtml(r.receiptNo) + '</div>' +
          '</div>' +
          '<dl class="row small mb-2">' +
            '<dt class="col-5 text-muted mb-1">Session ID</dt><dd class="col-7 tabular-nums mb-1">' + window.AppUI.escapeHtml(r.sessionId) + '</dd>' +
            '<dt class="col-5 text-muted mb-1">Vehicle</dt><dd class="col-7 fw-bold tabular-nums mb-1">' + window.AppUI.escapeHtml(r.registrationNo + ' (' + r.vehicleType + ')') + '</dd>' +
            '<dt class="col-5 text-muted mb-1">Slot &amp; Zone</dt><dd class="col-7 mb-1">' + window.AppUI.escapeHtml(r.slotCode + ' — ' + r.zoneName) + '</dd>' +
            '<dt class="col-5 text-muted mb-1">Entry / Exit</dt><dd class="col-7 tabular-nums mb-1">' + window.AppUI.formatDateTime(r.entryTime) + ' &rarr; ' + window.AppUI.formatDateTime(r.exitTime) + '</dd>' +
            '<dt class="col-5 text-muted mb-1">Applied Tariff</dt><dd class="col-7 tabular-nums mb-1">Base ' + window.AppUI.formatCurrency(snap.baseCharge || 0) + ' + ' + window.AppUI.formatCurrency(snap.hourlyRate || 0) + '/hr</dd>' +
            '<dt class="col-5 text-muted mb-1">Method / Ref</dt><dd class="col-7 mb-1">' + window.AppUI.escapeHtml(r.method + ' (' + r.referenceNo + ')') + '</dd>' +
          '</dl>' +
          '<div class="border-top pt-2 d-flex justify-content-between">' +
            '<span class="fw-bold">Paid Total</span>' +
            '<span class="fs-5 fw-bold text-primary tabular-nums">' + window.AppUI.formatCurrency(r.amount) + '</span>' +
          '</div>' +
        '</div>';
      new window.bootstrap.Modal(document.getElementById('attSessionDetailModal')).show();
    }

    // Zone Slot Maintenance Toggle (SRS 6.3)
    const zoneGrid = document.getElementById('attZoneSlotsGrid');
    if (zoneGrid) {
      zoneGrid.addEventListener('click', function (e) {
        const btn = e.target.closest('button[data-maint-slot]');
        if (!btn) return;
        const slotId = btn.getAttribute('data-maint-slot');
        const targetStatus = btn.getAttribute('data-target');
        const slot = slots.find(function (s) { return s.slotId === slotId; });
        if (!slot) return;

        document.getElementById('maintSlotId').value = slotId;
        document.getElementById('maintTargetStatus').value = targetStatus;
        document.getElementById('maintPromptText').textContent =
          'Change slot ' + slot.slotCode + ' status from ' + slot.status + ' to ' + targetStatus + '. An audit event will be recorded (SRS 6.3).';
        document.getElementById('maintReasonInput').value = targetStatus === 'Available' ? 'Maintenance completed' : '';
        new window.bootstrap.Modal(document.getElementById('slotMaintenanceModal')).show();
      });
    }

    if (maintForm) {
      maintForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        window.Validation.clearFormValidation(maintForm);
        const slotId = document.getElementById('maintSlotId').value;
        const targetStatus = document.getElementById('maintTargetStatus').value;
        const reasonEl = document.getElementById('maintReasonInput');
        const reason = reasonEl.value.trim();
        if (!window.Validation.isRequired(reason)) {
          window.Validation.setFieldError(reasonEl, 'Please provide a maintenance audit reason.');
          return;
        }

        try {
          await window.API.slots.updateStatus(slotId, targetStatus, reason, attendantUser);
          const modal = window.bootstrap.Modal.getInstance(document.getElementById('slotMaintenanceModal'));
          if (modal) modal.hide();
          window.AppUI.showToast('Slot Updated', 'Slot status updated and audit note logged.', 'success');
          await refreshAll();
        } catch (err) {
          window.AppUI.showToast('Update Failed', err.message, 'danger');
        }
      });
    }

    if (zoneSelect) zoneSelect.addEventListener('change', renderZoneStatsAndGrid);
    if (sessionSearch) sessionSearch.addEventListener('input', renderSessionsTable);
    if (sessionStatusFilter) sessionStatusFilter.addEventListener('change', renderSessionsTable);

    await refreshAll();
  }

  function toLocalDatetime(date) {
    const pad = function (n) { return String(n).padStart(2, '0'); };
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) +
      'T' + pad(date.getHours()) + ':' + pad(date.getMinutes());
  }

  function setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }
})(window, document);
