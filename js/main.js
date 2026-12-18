/**
 * ============================================================================
 * Vehicle Parking Permit Register - Shared UI Shell & Utilities
 * Engine 2: Interface & Access (Frontend)
 * ============================================================================
 */

(function (window, document) {
  'use strict';

  const SESSION_USER_KEY = 'vppr_current_user';

  function getRelativeRootPrefix() {
    const path = window.location.pathname.replace(/\\/g, '/');
    if (path.includes('/driver/') || path.includes('/attendant/') || path.includes('/admin/')) {
      return '../';
    }
    return './';
  }

  function getCurrentUser() {
    try {
      const raw = window.sessionStorage.getItem(SESSION_USER_KEY) || window.localStorage.getItem(SESSION_USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function setCurrentUser(user, remember) {
    try {
      if (!user) {
        window.sessionStorage.removeItem(SESSION_USER_KEY);
        window.localStorage.removeItem(SESSION_USER_KEY);
        return;
      }
      const serialized = JSON.stringify(user);
      if (remember) {
        window.localStorage.setItem(SESSION_USER_KEY, serialized);
      } else {
        window.sessionStorage.setItem(SESSION_USER_KEY, serialized);
      }
    } catch (e) {
      // Ignore storage errors
    }
  }

  async function logout() {
    if (window.API && window.API.auth && typeof window.API.auth.logout === 'function') {
      await window.API.auth.logout();
    } else if (window.API) {
      window.API.setAuthToken(null);
    }
    setCurrentUser(null);
    window.location.href = getRelativeRootPrefix() + 'login.html';
  }

  function getDashboardPathForRole(role) {
    const prefix = getRelativeRootPrefix();
    if (role === 'Administrator') return prefix + 'admin/dashboard.html';
    if (role === 'Parking Attendant') return prefix + 'attendant/dashboard.html';
    return prefix + 'driver/dashboard.html';
  }

  /**
   * Guards role-specific pages. In mock demo mode, auto-seeds a matching
   * default demo user if none is logged in so evaluators can open pages directly.
   */
  function ensureRoleAccess(expectedRole) {
    let user = getCurrentUser();
    if (!user && window.APP_CONFIG && window.APP_CONFIG.USE_MOCK_DATA && window.MockStore) {
      const state = window.MockStore.getState();
      user = state.users.find(function (u) { return u.role === expectedRole && u.status === 'Active'; }) || state.users[0];
      setCurrentUser(user, false);
    }
    if (!user) {
      window.location.href = getRelativeRootPrefix() + 'login.html';
      return null;
    }
    if (expectedRole && user.role !== expectedRole) {
      window.location.href = getDashboardPathForRole(user.role);
      return null;
    }
    return user;
  }

  function getSidebarItems(role) {
    const prefix = getRelativeRootPrefix();
    if (role === 'Administrator') {
      return [
        { id: 'dashboard', label: 'Dashboard', icon: 'bi-speedometer2', href: prefix + 'admin/dashboard.html' },
        { id: 'users', label: 'Manage Users', icon: 'bi-people', href: prefix + 'admin/users.html' },
        { id: 'vehicles', label: 'Manage Vehicles', icon: 'bi-car-front', href: prefix + 'admin/vehicles.html' },
        { id: 'zones', label: 'Manage Zones', icon: 'bi-geo-alt', href: prefix + 'admin/zones.html' },
        { id: 'slots', label: 'Manage Parking Slots', icon: 'bi-grid-3x3-gap', href: prefix + 'admin/slots.html' },
        { id: 'tariffs', label: 'Manage Tariffs', icon: 'bi-currency-rupee', href: prefix + 'admin/tariffs.html' },
        { id: 'bookings', label: 'Manage Bookings', icon: 'bi-calendar-check', href: prefix + 'admin/bookings.html' },
        { id: 'sessions', label: 'Parking Sessions', icon: 'bi-clock-history', href: prefix + 'admin/sessions.html' },
        { id: 'reports', label: 'Reports', icon: 'bi-bar-chart-line', href: prefix + 'admin/reports.html' },
        { id: 'audit', label: 'Audit Logs', icon: 'bi-shield-check', href: prefix + 'admin/audit-logs.html' }
      ];
    }
    if (role === 'Parking Attendant') {
      return [
        { id: 'dashboard', label: 'Attendant Gate Desk', icon: 'bi-shield-shaded', href: prefix + 'attendant/dashboard.html' },
        { id: 'slots-preview', label: 'Live Slot Grid', icon: 'bi-grid-3x3-gap', href: prefix + 'attendant/dashboard.html#zone-slots-section' },
        { id: 'entry-exit', label: 'Entry & Exit Log', icon: 'bi-arrow-left-right', href: prefix + 'attendant/dashboard.html#sessions-section' }
      ];
    }
    return [
      { id: 'dashboard', label: 'Dashboard', icon: 'bi-speedometer2', href: prefix + 'driver/dashboard.html' },
      { id: 'vehicles', label: 'My Vehicles', icon: 'bi-car-front', href: prefix + 'driver/vehicles.html' },
      { id: 'register-vehicle', label: 'Register Vehicle', icon: 'bi-plus-circle', href: prefix + 'driver/register-vehicle.html' },
      { id: 'slots', label: 'Slot Availability', icon: 'bi-grid-3x3-gap', href: prefix + 'driver/parking-slots.html' },
      { id: 'reservation', label: 'Reserve Parking', icon: 'bi-calendar-plus', href: prefix + 'driver/reservation.html' },
      { id: 'bookings', label: 'My Bookings', icon: 'bi-journal-bookmark', href: prefix + 'driver/bookings.html' },
      { id: 'history', label: 'Parking History', icon: 'bi-receipt', href: prefix + 'driver/history.html' },
      { id: 'profile', label: 'Profile', icon: 'bi-person-circle', href: prefix + 'driver/profile.html' }
    ];
  }

  function renderDashboardShell(options) {
    const opts = options || {};
    const user = ensureRoleAccess(opts.role);
    if (!user) return null;

    const prefix = getRelativeRootPrefix();
    const navItems = getSidebarItems(user.role);
    const initials = String(user.name || 'U')
      .split(/\s+/)
      .slice(0, 2)
      .map(function (p) { return p.charAt(0).toUpperCase(); })
      .join('');

    const sidebarEl = document.getElementById('appSidebar');
    if (sidebarEl) {
      const linksHtml = navItems.map(function (item) {
        const activeClass = item.id === opts.activeNav ? 'active' : '';
        return '<a href="' + item.href + '" class="sidebar-link ' + activeClass + '">' +
          '<i class="bi ' + item.icon + '"></i>' +
          '<span>' + escapeHtml(item.label) + '</span>' +
          '</a>';
      }).join('');

      sidebarEl.innerHTML =
        '<div class="sidebar-header">' +
          '<img src="' + prefix + 'assets/images/logo.svg" alt="VPPR Logo" class="brand-logo">' +
          '<div>' +
            '<div class="sidebar-brand-title">VPPR Campus</div>' +
            '<div class="sidebar-brand-subtitle">' + escapeHtml(user.role) + '</div>' +
          '</div>' +
        '</div>' +
        '<nav class="sidebar-nav" aria-label="Sidebar Navigation">' +
          '<div class="sidebar-section-label">Navigation</div>' +
          linksHtml +
        '</nav>' +
        '<div class="sidebar-footer">' +
          '<button type="button" id="sidebarLogoutBtn" class="sidebar-link w-100 border-0 bg-transparent text-start text-danger">' +
            '<i class="bi bi-box-arrow-left"></i>' +
            '<span>Logout</span>' +
          '</button>' +
        '</div>';
    }

    const topbarEl = document.getElementById('appTopbar');
    if (topbarEl) {
      topbarEl.innerHTML =
        '<div class="d-flex align-items-center gap-3">' +
          '<button type="button" id="sidebarToggleBtn" class="btn btn-outline-secondary btn-sm d-lg-none" aria-label="Toggle navigation">' +
            '<i class="bi bi-list fs-5"></i>' +
          '</button>' +
          '<h1 class="topbar-page-title">' + escapeHtml(opts.pageTitle || 'Dashboard') + '</h1>' +
        '</div>' +
        '<div class="d-flex align-items-center gap-2 gap-md-3">' +
          (window.APP_CONFIG && window.APP_CONFIG.USE_MOCK_DATA
            ? '<button type="button" id="resetDemoBtn" class="btn btn-outline-primary btn-sm d-none d-sm-inline-flex align-items-center gap-1" title="Reset mock session data">' +
                '<i class="bi bi-arrow-counterclockwise"></i><span>Reset Demo</span>' +
              '</button>'
            : '') +
          '<div class="dropdown">' +
            '<button class="btn btn-light btn-sm d-flex align-items-center gap-2 border" type="button" data-bs-toggle="dropdown" aria-expanded="false">' +
              '<span class="user-avatar-circle">' + escapeHtml(initials) + '</span>' +
              '<span class="d-none d-md-inline text-start">' +
                '<span class="d-block fw-semibold small lh-1">' + escapeHtml(user.name) + '</span>' +
                '<span class="text-muted" style="font-size:0.72rem;">' + escapeHtml(user.role) + '</span>' +
              '</span>' +
              '<i class="bi bi-chevron-down small text-muted"></i>' +
            '</button>' +
            '<ul class="dropdown-menu dropdown-menu-end shadow-sm">' +
              '<li class="px-3 py-2 border-bottom"><div class="fw-semibold small">' + escapeHtml(user.name) + '</div><div class="text-muted small">' + escapeHtml(user.email) + '</div></li>' +
              (user.role === 'Driver' ? '<li><a class="dropdown-item" href="' + prefix + 'driver/profile.html"><i class="bi bi-person me-2"></i>My Profile</a></li>' : '') +
              '<li><a class="dropdown-item" href="' + prefix + 'index.html"><i class="bi bi-house me-2"></i>Landing Page</a></li>' +
              '<li><hr class="dropdown-divider"></li>' +
              '<li><button type="button" class="dropdown-item text-danger" id="topbarLogoutBtn"><i class="bi bi-box-arrow-right me-2"></i>Logout</button></li>' +
            '</ul>' +
          '</div>' +
        '</div>';
    }

    const bannerEl = document.getElementById('mockBanner');
    if (bannerEl) {
      if (window.APP_CONFIG && window.APP_CONFIG.USE_MOCK_DATA) {
        bannerEl.className = 'mock-mode-banner d-flex align-items-center justify-content-between flex-wrap gap-2';
        bannerEl.innerHTML =
          '<div><i class="bi bi-info-circle me-1"></i><strong>Engine 2 Demo Mode:</strong> Using browser-session mock data. Changes are temporary for UI demonstration and are not saved to a database.</div>' +
          '<span class="badge bg-primary-subtle text-primary border border-primary-subtle">API Ready: ' + escapeHtml(window.APP_CONFIG.API_BASE_URL) + '</span>';
      } else {
        bannerEl.classList.add('d-none');
      }
    }

    wireShellEvents();
    return user;
  }

  function wireShellEvents() {
    const sidebar = document.getElementById('appSidebar');
    const backdrop = document.getElementById('sidebarBackdrop');
    const toggleBtn = document.getElementById('sidebarToggleBtn');

    function closeDrawer() {
      if (sidebar) sidebar.classList.remove('open');
      if (backdrop) backdrop.classList.remove('show');
    }

    if (toggleBtn && sidebar) {
      toggleBtn.addEventListener('click', function () {
        sidebar.classList.toggle('open');
        if (backdrop) backdrop.classList.toggle('show');
      });
    }
    if (backdrop) {
      backdrop.addEventListener('click', closeDrawer);
    }

    const logoutBtns = [document.getElementById('sidebarLogoutBtn'), document.getElementById('topbarLogoutBtn')];
    logoutBtns.forEach(function (btn) {
      if (btn) btn.addEventListener('click', logout);
    });

    const resetBtn = document.getElementById('resetDemoBtn');
    if (resetBtn && window.MockStore) {
      resetBtn.addEventListener('click', function () {
        window.MockStore.resetState();
        showToast('Demo Data Reset', 'Sample dataset restored to initial SRS state.', 'info');
        window.setTimeout(function () {
          window.location.reload();
        }, 700);
      });
    }
  }

  function initPasswordToggles() {
    document.querySelectorAll('[data-toggle-password]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const targetId = btn.getAttribute('data-toggle-password');
        const input = document.getElementById(targetId);
        if (!input) return;
        const icon = btn.querySelector('i');
        if (input.type === 'password') {
          input.type = 'text';
          if (icon) icon.className = 'bi bi-eye-slash';
          btn.setAttribute('aria-label', 'Hide password');
        } else {
          input.type = 'password';
          if (icon) icon.className = 'bi bi-eye';
          btn.setAttribute('aria-label', 'Show password');
        }
      });
    });
  }

  function showToast(title, message, type) {
    let container = document.getElementById('vpprToastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'vpprToastContainer';
      container.className = 'toast-container position-fixed top-0 end-0 p-3 toast-container-custom';
      document.body.appendChild(container);
    }

    const tone = type || 'primary';
    const iconMap = {
      success: 'bi-check-circle-fill text-success',
      danger: 'bi-exclamation-octagon-fill text-danger',
      warning: 'bi-exclamation-triangle-fill text-warning',
      info: 'bi-info-circle-fill text-primary',
      primary: 'bi-info-circle-fill text-primary'
    };

    const toastEl = document.createElement('div');
    toastEl.className = 'toast align-items-center border-0 shadow';
    toastEl.setAttribute('role', 'alert');
    toastEl.innerHTML =
      '<div class="d-flex p-2">' +
        '<div class="toast-body d-flex align-items-start gap-2">' +
          '<i class="bi ' + (iconMap[tone] || iconMap.primary) + ' fs-5"></i>' +
          '<div><div class="fw-semibold">' + escapeHtml(title) + '</div><div class="small text-muted">' + escapeHtml(message) + '</div></div>' +
        '</div>' +
        '<button type="button" class="btn-close me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>' +
      '</div>';

    container.appendChild(toastEl);
    if (window.bootstrap && window.bootstrap.Toast) {
      const bsToast = new window.bootstrap.Toast(toastEl, { delay: 3800 });
      toastEl.addEventListener('hidden.bs.toast', function () {
        toastEl.remove();
      });
      bsToast.show();
    }
  }

  function confirmAction(options) {
    const opts = options || {};
    return new Promise(function (resolve) {
      let modalEl = document.getElementById('vpprConfirmModal');
      if (!modalEl) {
        modalEl = document.createElement('div');
        modalEl.id = 'vpprConfirmModal';
        modalEl.className = 'modal fade';
        modalEl.tabIndex = -1;
        modalEl.innerHTML =
          '<div class="modal-dialog modal-dialog-centered">' +
            '<div class="modal-content">' +
              '<div class="modal-header">' +
                '<h5 class="modal-title" id="vpprConfirmTitle"></h5>' +
                '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>' +
              '</div>' +
              '<div class="modal-body" id="vpprConfirmBody"></div>' +
              '<div class="modal-footer">' +
                '<button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal" id="vpprConfirmCancel">Cancel</button>' +
                '<button type="button" class="btn btn-primary" id="vpprConfirmOk">Confirm</button>' +
              '</div>' +
            '</div>' +
          '</div>';
        document.body.appendChild(modalEl);
      }

      document.getElementById('vpprConfirmTitle').textContent = opts.title || 'Confirm Action';
      document.getElementById('vpprConfirmBody').textContent = opts.message || 'Are you sure you want to proceed?';
      const okBtn = document.getElementById('vpprConfirmOk');
      okBtn.textContent = opts.confirmText || 'Confirm';
      okBtn.className = 'btn btn-' + (opts.confirmVariant || 'primary');

      const bsModal = new window.bootstrap.Modal(modalEl);
      let settled = false;

      function onConfirm() {
        settled = true;
        cleanup();
        bsModal.hide();
        resolve(true);
      }

      function onHidden() {
        if (!settled) {
          cleanup();
          resolve(false);
        }
      }

      function cleanup() {
        okBtn.removeEventListener('click', onConfirm);
        modalEl.removeEventListener('hidden.bs.modal', onHidden);
      }

      okBtn.addEventListener('click', onConfirm);
      modalEl.addEventListener('hidden.bs.modal', onHidden);
      bsModal.show();
    });
  }

  function escapeHtml(str) {
    return String(str === undefined || str === null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatCurrency(amount) {
    const sym = (window.APP_CONFIG && window.APP_CONFIG.CURRENCY_SYMBOL) || '₹';
    return sym + Number(amount || 0).toFixed(2);
  }

  function formatDateTime(isoStr) {
    if (!isoStr) return '—';
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return isoStr;
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function statusBadge(status) {
    const slug = String(status || 'unknown').toLowerCase().replace(/\s+/g, '-');
    return '<span class="status-pill status-' + slug + '">' + escapeHtml(status) + '</span>';
  }

  window.AppUI = {
    getCurrentUser: getCurrentUser,
    setCurrentUser: setCurrentUser,
    logout: logout,
    getDashboardPathForRole: getDashboardPathForRole,
    ensureRoleAccess: ensureRoleAccess,
    renderDashboardShell: renderDashboardShell,
    initPasswordToggles: initPasswordToggles,
    showToast: showToast,
    confirmAction: confirmAction,
    escapeHtml: escapeHtml,
    formatCurrency: formatCurrency,
    formatDateTime: formatDateTime,
    statusBadge: statusBadge
  };
})(window, document);
