/**
 * ============================================================================
 * Vehicle Parking Permit Register - Landing Page Script
 * Engine 2: Interface & Access (Frontend)
 * ============================================================================
 * Populates live mock capacity preview and active tariff table on index.html
 * using the centralized API service layer.
 */

(function (window, document) {
  'use strict';

  document.addEventListener('DOMContentLoaded', async function () {
    await Promise.all([loadCapacityPreview(), loadTariffPreview()]);
  });

  async function loadCapacityPreview() {
    const countsContainer = document.getElementById('landingCapacityStats');
    const zoneListEl = document.getElementById('landingZoneBreakdown');
    if (!countsContainer || !window.API) return;

    try {
      const [slots, zones] = await Promise.all([
        window.API.slots.list(),
        window.API.zones.list()
      ]);

      const available = slots.filter(function (s) { return s.status === 'Available'; }).length;
      const occupied = slots.filter(function (s) { return s.status === 'Occupied'; }).length;
      const reserved = slots.filter(function (s) { return s.status === 'Reserved'; }).length;
      const unavailable = slots.filter(function (s) { return s.status === 'Unavailable'; }).length;

      countsContainer.innerHTML =
        '<div class="col-6"><div class="p-3 rounded-3 border bg-light">' +
          '<div class="small text-muted fw-medium">Available</div>' +
          '<div class="fs-4 fw-bold text-success tabular-nums">' + available + '</div>' +
        '</div></div>' +
        '<div class="col-6"><div class="p-3 rounded-3 border bg-light">' +
          '<div class="small text-muted fw-medium">Occupied</div>' +
          '<div class="fs-4 fw-bold text-danger tabular-nums">' + occupied + '</div>' +
        '</div></div>' +
        '<div class="col-6"><div class="p-3 rounded-3 border bg-light">' +
          '<div class="small text-muted fw-medium">Reserved</div>' +
          '<div class="fs-4 fw-bold text-warning tabular-nums" style="color:#ea580c !important;">' + reserved + '</div>' +
        '</div></div>' +
        '<div class="col-6"><div class="p-3 rounded-3 border bg-light">' +
          '<div class="small text-muted fw-medium">Total Slots</div>' +
          '<div class="fs-4 fw-bold text-primary tabular-nums">' + slots.length + ' <span class="fs-6 fw-normal text-muted">(' + unavailable + ' maint.)</span></div>' +
        '</div></div>';

      if (zoneListEl) {
        zoneListEl.innerHTML = zones.map(function (z) {
          const zSlots = slots.filter(function (s) { return s.zoneId === z.zoneId; });
          const zAvail = zSlots.filter(function (s) { return s.status === 'Available'; }).length;
          return '<div class="d-flex align-items-center justify-content-between py-2 border-bottom">' +
            '<div><div class="fw-semibold small">' + window.AppUI.escapeHtml(z.name) + '</div>' +
            '<div class="text-muted" style="font-size:0.75rem;">' + window.AppUI.escapeHtml(z.location) + '</div></div>' +
            '<span class="status-pill status-available tabular-nums">' + zAvail + ' / ' + zSlots.length + ' Free</span>' +
          '</div>';
        }).join('');
      }
    } catch (err) {
      countsContainer.innerHTML = '<div class="col-12 text-danger small">Unable to load capacity preview.</div>';
    }
  }

  async function loadTariffPreview() {
    const tbody = document.getElementById('landingTariffBody');
    if (!tbody || !window.API) return;

    try {
      const tariffs = await window.API.tariffs.list();
      tbody.innerHTML = tariffs.map(function (t) {
        return '<tr>' +
          '<td class="fw-semibold">' + window.AppUI.escapeHtml(t.vehicleType) + '</td>' +
          '<td class="tabular-nums">' + window.AppUI.formatCurrency(t.baseCharge) + '</td>' +
          '<td class="tabular-nums">' + window.AppUI.formatCurrency(t.hourlyRate) + ' / hr</td>' +
          '<td class="tabular-nums">' + t.gracePeriodMinutes + ' mins</td>' +
          '<td>' + window.AppUI.statusBadge(t.status) + '</td>' +
        '</tr>';
      }).join('');
    } catch (err) {
      tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-3">Tariff data unavailable.</td></tr>';
    }
  }
})(window, document);
