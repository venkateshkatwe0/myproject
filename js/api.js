/**
 * ============================================================================
 * Vehicle Parking Permit Register - API Service Layer (Fetch API)
 * Engine 2: Interface & Access (Frontend)
 * ============================================================================
 * Supports two clean modes controlled by APP_CONFIG.USE_MOCK_DATA:
 *   - true  : Local browser-session mock store (js/mock-data.js)
 *   - false : Live Python Flask + MySQL REST backend (http://127.0.0.1:5000/api)
 *             using JWT Bearer authentication and JSON request/response bodies.
 */

(function (window) {
  'use strict';

  const TOKEN_KEY = 'vppr_auth_token';

  function getAuthToken() {
    try {
      return window.sessionStorage.getItem(TOKEN_KEY) || window.localStorage.getItem(TOKEN_KEY) || '';
    } catch (e) {
      return '';
    }
  }

  function setAuthToken(token, remember) {
    try {
      if (!token) {
        window.sessionStorage.removeItem(TOKEN_KEY);
        window.localStorage.removeItem(TOKEN_KEY);
        return;
      }
      if (remember) {
        window.localStorage.setItem(TOKEN_KEY, token);
        window.sessionStorage.removeItem(TOKEN_KEY);
      } else {
        window.sessionStorage.setItem(TOKEN_KEY, token);
        window.localStorage.removeItem(TOKEN_KEY);
      }
    } catch (e) {
      // Ignore storage errors
    }
  }

  /**
   * Core Fetch wrapper for the Python Flask REST API.
   * Sends JSON payloads and attaches Authorization: Bearer <token> when available.
   */
  async function fetchBackend(endpoint, options) {
    const cfg = window.APP_CONFIG;
    const opts = options || {};
    const method = (opts.method || 'GET').toUpperCase();
    const controller = new AbortController();
    const timer = window.setTimeout(function () {
      controller.abort();
    }, cfg.REQUEST_TIMEOUT_MS);

    const headers = {};
    const token = getAuthToken();
    if (token && token !== 'http-session') {
      headers['Authorization'] = 'Bearer ' + token;
    }

    const fetchOptions = {
      method: method,
      headers: headers,
      signal: controller.signal
    };

    if (method !== 'GET' && opts.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      fetchOptions.body = JSON.stringify(opts.body);
    }

    try {
      const response = await window.fetch(cfg.API_BASE_URL + endpoint, fetchOptions);
      const payload = await response.json().catch(function () {
        return {};
      });

      if (!response.ok || payload.success === false) {
        const message = payload.message || payload.error || ('Request failed with status ' + response.status);
        const err = new Error(message);
        err.status = response.status;
        err.payload = payload;
        throw err;
      }

      return payload;
    } catch (err) {
      if (err && err.name === 'AbortError') {
        throw new Error('Request timed out connecting to ' + cfg.API_BASE_URL);
      }
      if (err && err.name === 'TypeError' && !err.status) {
        throw new Error('Cannot reach Flask backend at ' + cfg.API_BASE_URL + '. Make sure python run.py is running.');
      }
      throw err;
    } finally {
      window.clearTimeout(timer);
    }
  }

  function buildQueryString(params) {
    if (!params) return '';
    const entries = Object.entries(params).filter(function (pair) {
      return pair[1] !== undefined && pair[1] !== null && pair[1] !== '' && pair[1] !== 'All';
    });
    if (entries.length === 0) return '';
    return '?' + new URLSearchParams(entries).toString();
  }

  // ==========================================================================
  // Flask Backend <-> Frontend Data Mappers
  // ==========================================================================
  function mapBackendRole(role) {
    const r = String(role || '').toLowerCase();
    if (r === 'admin') return 'Administrator';
    if (r === 'attendant') return 'Parking Attendant';
    if (r === 'user') return 'Driver';
    return 'Driver';
  }

  function mapUiRoleToBackend(uiRole) {
    if (uiRole === 'Administrator') return 'admin';
    if (uiRole === 'Parking Attendant') return 'attendant';
    return 'user';
  }

  function mapBackendVehicleType(vType) {
    const t = String(vType || '').toLowerCase();
    if (t === 'two_wheeler') return 'Two-wheeler';
    if (t === 'four_wheeler') return 'Car';
    if (t === 'suv') return 'SUV';
    if (t === 'ev') return 'Electric Vehicle';
    if (t === 'heavy') return 'Heavy Vehicle';
    return vType || 'Car';
  }

  function mapUiVehicleTypeToBackend(uiType) {
    if (uiType === 'Two-wheeler') return 'two_wheeler';
    if (uiType === 'Car') return 'four_wheeler';
    if (uiType === 'SUV') return 'suv';
    if (uiType === 'Electric Vehicle') return 'ev';
    return String(uiType || 'four_wheeler').toLowerCase();
  }

  function mapBackendSlotStatus(status) {
    const s = String(status || '').toLowerCase();
    if (s === 'available') return 'Available';
    if (s === 'occupied') return 'Occupied';
    if (s === 'reserved') return 'Reserved';
    if (s === 'maintenance' || s === 'unavailable') return 'Unavailable';
    return 'Available';
  }

  function mapUiSlotStatusToBackend(uiStatus) {
    const s = String(uiStatus || '').toLowerCase();
    if (s === 'unavailable' || s === 'maintenance') return 'maintenance';
    if (s === 'occupied') return 'occupied';
    if (s === 'reserved') return 'reserved';
    return 'available';
  }

  function mapBackendBookingStatus(status) {
    const s = String(status || '').toLowerCase();
    if (s === 'pending') return 'Pending';
    if (s === 'approved') return 'Confirmed';
    if (s === 'rejected' || s === 'cancelled') return 'Cancelled';
    if (s === 'completed') return 'Completed';
    if (s === 'expired') return 'Expired';
    return 'Pending';
  }

  function mapBackendPaymentStatus(status) {
    const s = String(status || '').toLowerCase();
    if (s === 'paid' || s === 'successful') return 'Successful';
    if (s === 'failed') return 'Failed';
    if (s === 'refunded') return 'Refunded';
    return 'Pending';
  }

  function mapBackendPaymentMethod(method) {
    const m = String(method || '').toLowerCase();
    if (m === 'upi') return 'UPI';
    if (m === 'cash') return 'Cash';
    if (m === 'card') return 'Card (POS)';
    if (m === 'netbanking') return 'Net Banking';
    if (m === 'wallet') return 'Wallet';
    return method || 'UPI';
  }

  function splitMakeModel(makeModel) {
    const clean = String(makeModel || '').trim();
    if (!clean) return { brand: '', model: '' };
    const idx = clean.indexOf(' ');
    if (idx === -1) return { brand: clean, model: '' };
    return {
      brand: clean.slice(0, idx).trim(),
      model: clean.slice(idx + 1).trim()
    };
  }

  function mapBackendUser(u) {
    return {
      userId: u.id,
      name: u.full_name || u.email,
      email: u.email,
      phone: u.phone || '—',
      role: mapBackendRole(u.role),
      status: u.is_active ? 'Active' : 'Inactive',
      assignedZoneId: u.assigned_zone_id ? String(u.assigned_zone_id) : '1',
      createdAt: u.created_at
    };
  }

  function mapBackendVehicle(v) {
    const makeModel = [v.brand, v.model].filter(Boolean).join(' ').trim();
    return {
      vehicleId: String(v.id),
      userId: v.user_id,
      registrationNo: v.vehicle_number,
      type: mapBackendVehicleType(v.vehicle_type),
      makeModel: makeModel || '—',
      colour: v.color || '—',
      ownerName: v.owner_name || ('User #' + v.user_id),
      ownerPhone: v.owner_phone || '—',
      notes: v.notes || '',
      hasActiveSession: Boolean(v.has_active_session),
      activeSessionId: v.active_session_id || null
    };
  }

  function mapBackendSlot(s) {
    return {
      slotId: String(s.id),
      zoneId: s.zone_id ? String(s.zone_id) : String(s.zone || ''),
      zoneName: s.zone_name || s.zone || 'Zone',
      slotCode: s.slot_code,
      slotType: mapBackendVehicleType(s.vehicle_type),
      hourlyRate: Number(s.hourly_rate || 0),
      status: mapBackendSlotStatus(s.status),
      maintenanceNote: s.maintenance_note || ''
    };
  }

  function mapBackendBooking(b) {
    return {
      bookingId: b.booking_code || String(b.id),
      numericId: b.id,
      userId: b.user_id,
      vehicleId: String(b.vehicle_id),
      slotId: String(b.slot_id),
      arrivalTime: b.start_time,
      departureTime: b.end_time,
      status: mapBackendBookingStatus(b.status),
      estimatedAmount: Number(b.estimated_amount || 0),
      createdAt: b.created_at,
      registrationNo: b.vehicle ? b.vehicle.vehicle_number : ('Vehicle #' + b.vehicle_id),
      vehicleType: b.vehicle ? mapBackendVehicleType(b.vehicle.vehicle_type) : '—',
      slotCode: b.slot ? b.slot.slot_code : ('#' + b.slot_id),
      zoneId: b.slot && b.slot.zone_id ? String(b.slot.zone_id) : (b.slot ? String(b.slot.zone || '') : ''),
      zoneName: b.slot ? (b.slot.zone_name || b.slot.zone || 'Zone') : 'Zone',
      driverName: b.user ? b.user.full_name : ('User #' + b.user_id)
    };
  }

  function mapBackendSession(s) {
    return {
      id: s.id,
      sessionId: s.session_code,
      vehicleId: String(s.vehicle_id),
      userId: s.user_id,
      driverName: s.driver_name || '-',
      registrationNo: s.registration_no || '-',
      vehicleType: mapBackendVehicleType(s.vehicle_type),
      slotId: String(s.slot_id),
      slotCode: s.slot_code || '-',
      zoneId: s.zone_id ? String(s.zone_id) : '',
      zoneName: s.zone_name || '-',
      entryTime: s.entry_time,
      exitTime: s.exit_time,
      calculatedFee: Number(s.calculated_fee || 0),
      status: s.status,
      entryAttendantName: s.entry_attendant_name || '-',
      paymentStatus: mapBackendPaymentStatus(s.payment_status),
      paymentMethod: s.payment_method && s.payment_method !== '-' ? mapBackendPaymentMethod(s.payment_method) : '-',
      receiptNo: s.receipt_no || null
    };
  }

  function mapBackendPayment(p) {
    const sess = p.session || null;
    const bk = p.booking || null;
    return {
      paymentId: p.transaction_id || ('PAY-' + p.id),
      sessionId: sess ? sess.session_code : (bk ? bk.booking_code : ('PAY-' + p.id)),
      receiptNo: p.receipt_no || null,
      amount: Number(p.amount || 0),
      discount: Number(p.discount || 0),
      additionalCharges: Number(p.additional_charges || 0),
      method: mapBackendPaymentMethod(p.payment_method),
      referenceNo: p.reference_no || p.transaction_id || '—',
      paymentStatus: mapBackendPaymentStatus(p.payment_status),
      paidAt: p.paid_at,
      appliedRateSnapshot: p.applied_rate_snapshot || null,
      registrationNo: sess ? (sess.registration_no || '—') : '—',
      vehicleType: sess ? mapBackendVehicleType(sess.vehicle_type) : '—',
      entryTime: sess ? sess.entry_time : (bk ? bk.start_time : null),
      exitTime: sess ? sess.exit_time : (bk ? bk.end_time : null),
      slotCode: sess ? (sess.slot_code || '—') : '—',
      zoneId: sess && sess.zone_id ? String(sess.zone_id) : '',
      zoneName: sess ? (sess.zone_name || '—') : '—'
    };
  }

  function getStoredUser() {
    try {
      const raw = window.sessionStorage.getItem('vppr_current_user') || window.localStorage.getItem('vppr_current_user');
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  // ==========================================================================
  // Mock-Mode Helpers
  // ==========================================================================
  function delayMock(result) {
    return Promise.resolve(result);
  }

  function nextId(prefix, list, key) {
    let maxNum = 100;
    list.forEach(function (item) {
      const match = String(item[key] || '').match(/(\d+)$/);
      if (match) {
        const n = parseInt(match[1], 10);
        if (n > maxNum) maxNum = n;
      }
    });
    return prefix + (maxNum + 1);
  }

  function addAuditEvent(state, actorUser, action, targetId, reason) {
    state.auditLogs.unshift({
      eventId: nextId('AUD-', state.auditLogs, 'eventId'),
      actor: actorUser ? actorUser.name : 'System',
      actorRole: actorUser ? actorUser.role : 'System',
      action: action,
      targetId: targetId,
      timestamp: new Date().toISOString().slice(0, 19),
      reason: reason || ''
    });
  }

  function addNotification(state, userId, type, title, message) {
    state.notifications.unshift({
      id: nextId('N', state.notifications, 'id'),
      userId: userId,
      type: type || 'info',
      title: title,
      message: message,
      createdAt: new Date().toISOString().slice(0, 19),
      read: false
    });
  }

  function computeSessionFee(session, vehicleType, tariffs, exitIso, additionalCharges, discount) {
    const tariff = tariffs.find(function (t) {
      return t.vehicleType === vehicleType && t.status === 'Active';
    }) || tariffs[0];

    const entryMs = new Date(session.entryTime).getTime();
    const exitMs = new Date(exitIso).getTime();
    const totalMinutes = Math.max(0, Math.ceil((exitMs - entryMs) / 60000));
    const grace = tariff ? tariff.gracePeriodMinutes : 10;
    const billableMinutes = Math.max(0, totalMinutes - grace);
    const billableHours = billableMinutes === 0 ? 0 : Math.ceil(billableMinutes / 60);

    const base = tariff ? Number(tariff.baseCharge) : 40;
    const rate = tariff ? Number(tariff.hourlyRate) : 20;
    const extra = Number(additionalCharges || 0);
    const disc = Number(discount || 0);
    const total = Math.max(0, Number((base + billableHours * rate + extra - disc).toFixed(2)));

    return {
      totalMinutes: totalMinutes,
      gracePeriodMinutes: grace,
      billableHours: billableHours,
      baseCharge: base,
      hourlyRate: rate,
      additionalCharges: extra,
      discount: disc,
      amountDue: total,
      tariffVersion: tariff ? tariff.version : 'v1.0'
    };
  }

  // ==========================================================================
  // Public API Service
  // ==========================================================================
  const API = {
    setAuthToken: setAuthToken,
    getAuthToken: getAuthToken,

    auth: {
      async register(payload) {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          const res = await fetchBackend(window.APP_CONFIG.ENDPOINTS.AUTH.REGISTER, {
            method: 'POST',
            body: {
              full_name: String(payload.name || payload.full_name || '').trim(),
              email: window.Validation.normalizeEmail(payload.email),
              phone: String(payload.phone || '').trim(),
              password: payload.password
            }
          });
          const data = res.data || {};
          return {
            user: data.user ? mapBackendUser(data.user) : null,
            message: res.message || 'Registration successful.'
          };
        }

        const state = window.MockStore.getState();
        const email = window.Validation.normalizeEmail(payload.email);
        if (state.users.some(function (u) { return window.Validation.normalizeEmail(u.email) === email; })) {
          throw new Error('An account with this email address already exists.');
        }
        const newUser = {
          userId: state.users.reduce(function (m, u) { return Math.max(m, u.userId); }, 0) + 1,
          name: String(payload.name || '').trim(),
          email: email,
          phone: String(payload.phone || '').trim(),
          role: 'Driver',
          status: 'Active',
          hasHistory: false,
          assignedZoneId: null,
          createdAt: new Date().toISOString().slice(0, 19)
        };
        state.users.push(newUser);
        addNotification(state, newUser.userId, 'success', 'Welcome to VPPR', 'Your driver account was created.');
        window.MockStore.saveState(state);
        return delayMock({ user: newUser, message: 'Registration successful.' });
      },

      async login(payload) {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          const email = window.Validation.normalizeEmail(payload.email || payload.username);
          const res = await fetchBackend(window.APP_CONFIG.ENDPOINTS.AUTH.LOGIN, {
            method: 'POST',
            body: { email: email, password: payload.password }
          });

          const data = res.data || {};
          const token = data.access_token || '';
          const mappedUser = mapBackendUser(data.user || {});
          setAuthToken(token, Boolean(payload.rememberMe));
          return { token: token, user: mappedUser };
        }

        const state = window.MockStore.getState();
        const identifier = window.Validation.normalizeEmail(payload.email || payload.username);
        const user = state.users.find(function (u) {
          return window.Validation.normalizeEmail(u.email) === identifier ||
            (u.username && u.username.toLowerCase() === identifier);
        });
        if (!user) {
          throw new Error('Invalid username/email or password.');
        }
        if (user.status !== 'Active') {
          throw new Error('This account has been deactivated. Contact the campus administrator.');
        }
        if (!payload.password || payload.password.length < 4) {
          throw new Error('Invalid username/email or password.');
        }
        const token = 'mock-jwt-' + user.role.toLowerCase().replace(/\s+/g, '-') + '-' + user.userId;
        setAuthToken(token, Boolean(payload.rememberMe));
        return delayMock({ token: token, user: user });
      },

      async logout() {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          try {
            if (getAuthToken()) {
              await fetchBackend(window.APP_CONFIG.ENDPOINTS.AUTH.LOGOUT, { method: 'POST' });
            }
          } catch (e) {
            // Ignore token/network errors on logout
          }
        }
        setAuthToken(null);
      },

      async forgotPassword(email) {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          const res = await fetchBackend(window.APP_CONFIG.ENDPOINTS.AUTH.FORGOT_PASSWORD, {
            method: 'POST',
            body: { email: window.Validation.normalizeEmail(email) }
          });
          return { message: res.message || 'Password recovery instructions sent.' };
        }
        return delayMock({
          message: 'If an account exists for ' + window.Validation.normalizeEmail(email) + ', recovery instructions have been queued (mock preview).'
        });
      },

      async updateProfile(userId, payload) {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          const res = await fetchBackend(window.APP_CONFIG.ENDPOINTS.AUTH.PROFILE, {
            method: 'PUT',
            body: {
              full_name: String(payload.name || '').trim(),
              phone: String(payload.phone || '').trim()
            }
          });
          return mapBackendUser(res.data || {});
        }
        const state = window.MockStore.getState();
        const user = state.users.find(function (u) { return Number(u.userId) === Number(userId); });
        if (!user) throw new Error('User profile not found.');
        user.name = String(payload.name || user.name).trim();
        user.phone = String(payload.phone || user.phone).trim();
        window.MockStore.saveState(state);
        return delayMock(user);
      }
    },

    users: {
      async list() {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          const res = await fetchBackend(window.APP_CONFIG.ENDPOINTS.USERS.LIST);
          const list = Array.isArray(res.data) ? res.data : [];
          return list.map(mapBackendUser);
        }
        return delayMock(window.MockStore.getState().users);
      },

      async updateStatus(userId, status, actorUser) {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          const res = await fetchBackend(window.APP_CONFIG.ENDPOINTS.USERS.STATUS + '/' + userId + '/status', {
            method: 'PATCH',
            body: { is_active: status === 'Active' }
          });
          return res.data ? mapBackendUser(res.data) : { userId: userId, status: status };
        }
        const state = window.MockStore.getState();
        const target = state.users.find(function (u) { return Number(u.userId) === Number(userId); });
        if (!target) throw new Error('User not found.');
        target.status = status;
        addAuditEvent(
          state,
          actorUser,
          status === 'Active' ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
          target.name + ' (ID: ' + target.userId + ')',
          'Status updated via Admin Users panel'
        );
        window.MockStore.saveState(state);
        return delayMock(target);
      },

      async updateRole(userId, role, actorUser) {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          const res = await fetchBackend(window.APP_CONFIG.ENDPOINTS.USERS.ROLE + '/' + userId + '/role', {
            method: 'PATCH',
            body: { role: mapUiRoleToBackend(role) }
          });
          return res.data ? mapBackendUser(res.data) : { userId: userId, role: role };
        }
        const state = window.MockStore.getState();
        const target = state.users.find(function (u) { return Number(u.userId) === Number(userId); });
        if (!target) throw new Error('User not found.');
        const oldRole = target.role;
        target.role = role;
        addAuditEvent(state, actorUser, 'ROLE_CHANGED', target.name + ' (ID: ' + target.userId + ')', oldRole + ' -> ' + role);
        window.MockStore.saveState(state);
        return delayMock(target);
      }
    },

    vehicles: {
      async list(params) {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          const query = {};
          const current = getStoredUser();
          if (params && params.userId && current && current.role === 'Administrator') {
            query.user_id = params.userId;
          }
          if (params && params.keyword) query.search = params.keyword;
          const res = await fetchBackend(window.APP_CONFIG.ENDPOINTS.VEHICLES.LIST + buildQueryString(query));
          const list = Array.isArray(res.data) ? res.data : [];
          return list.map(mapBackendVehicle);
        }

        const state = window.MockStore.getState();
        let list = state.vehicles.slice();
        if (params && params.userId) {
          list = list.filter(function (v) { return Number(v.userId) === Number(params.userId); });
        }
        return delayMock(list.map(function (v) {
          const activeSession = state.sessions.find(function (s) {
            return s.vehicleId === v.vehicleId && s.status === 'Active';
          });
          return Object.assign({}, v, { hasActiveSession: Boolean(activeSession), activeSessionId: activeSession ? activeSession.sessionId : null });
        }));
      },

      async create(payload) {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          const mm = splitMakeModel(payload.makeModel);
          const res = await fetchBackend(window.APP_CONFIG.ENDPOINTS.VEHICLES.CREATE, {
            method: 'POST',
            body: {
              vehicle_number: window.Validation.normalizeRegNo(payload.registrationNo),
              vehicle_type: mapUiVehicleTypeToBackend(payload.type),
              brand: mm.brand || null,
              model: mm.model || null,
              color: String(payload.colour || '').trim() || null,
              notes: String(payload.notes || '').trim() || null
            }
          });
          return mapBackendVehicle(res.data || {});
        }

        const state = window.MockStore.getState();
        const normalizedReg = window.Validation.normalizeRegNo(payload.registrationNo);
        const duplicate = state.vehicles.some(function (v) {
          return Number(v.userId) === Number(payload.userId) &&
            window.Validation.normalizeRegNo(v.registrationNo) === normalizedReg;
        });
        if (duplicate) {
          throw new Error('Registration number ' + normalizedReg + ' is already registered in your profile (FR 04).');
        }
        const vehicle = {
          vehicleId: nextId('V', state.vehicles, 'vehicleId'),
          userId: Number(payload.userId),
          registrationNo: normalizedReg,
          type: payload.type,
          makeModel: String(payload.makeModel || '').trim(),
          colour: String(payload.colour || '').trim(),
          ownerName: String(payload.ownerName || '').trim(),
          ownerPhone: String(payload.ownerPhone || '').trim(),
          notes: String(payload.notes || '').trim()
        };
        state.vehicles.push(vehicle);
        window.MockStore.saveState(state);
        return delayMock(vehicle);
      },

      async update(vehicleId, payload) {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          const mm = splitMakeModel(payload.makeModel);
          const res = await fetchBackend(window.APP_CONFIG.ENDPOINTS.VEHICLES.UPDATE + '/' + vehicleId, {
            method: 'PUT',
            body: {
              vehicle_number: window.Validation.normalizeRegNo(payload.registrationNo),
              vehicle_type: mapUiVehicleTypeToBackend(payload.type),
              brand: mm.brand || null,
              model: mm.model || null,
              color: String(payload.colour || '').trim() || null,
              notes: String(payload.notes || '').trim() || null
            }
          });
          return mapBackendVehicle(res.data || {});
        }

        const state = window.MockStore.getState();
        const isActive = state.sessions.some(function (s) { return s.vehicleId === vehicleId && s.status === 'Active'; });
        if (isActive) {
          throw new Error('Cannot edit vehicle while it is in an active parking session (FR 03).');
        }
        const idx = state.vehicles.findIndex(function (v) { return v.vehicleId === vehicleId; });
        if (idx === -1) throw new Error('Vehicle not found.');
        const normalizedReg = window.Validation.normalizeRegNo(payload.registrationNo || state.vehicles[idx].registrationNo);
        const duplicate = state.vehicles.some(function (v) {
          return v.vehicleId !== vehicleId &&
            Number(v.userId) === Number(state.vehicles[idx].userId) &&
            window.Validation.normalizeRegNo(v.registrationNo) === normalizedReg;
        });
        if (duplicate) {
          throw new Error('Duplicate registration number within driver profile (FR 04).');
        }
        state.vehicles[idx] = Object.assign({}, state.vehicles[idx], payload, { registrationNo: normalizedReg });
        window.MockStore.saveState(state);
        return delayMock(state.vehicles[idx]);
      },

      async remove(vehicleId) {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          await fetchBackend(window.APP_CONFIG.ENDPOINTS.VEHICLES.DELETE + '/' + vehicleId, {
            method: 'DELETE'
          });
          return { deleted: true };
        }

        const state = window.MockStore.getState();
        const isActive = state.sessions.some(function (s) { return s.vehicleId === vehicleId && s.status === 'Active'; });
        if (isActive) {
          throw new Error('Cannot remove vehicle during an active parking session (FR 03).');
        }
        state.vehicles = state.vehicles.filter(function (v) { return v.vehicleId !== vehicleId; });
        window.MockStore.saveState(state);
        return delayMock({ deleted: true });
      }
    },

    zones: {
      async list() {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          const res = await fetchBackend(window.APP_CONFIG.ENDPOINTS.ZONES.LIST);
          const list = Array.isArray(res.data) ? res.data : [];
          return list.map(function (z) {
            return {
              zoneId: String(z.id),
              code: z.code,
              name: z.name,
              location: z.location || '',
              capacity: Number(z.capacity || 0),
              status: z.status || 'Active'
            };
          });
        }
        return delayMock(window.MockStore.getState().zones);
      },

      async create(payload, actorUser) {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          const res = await fetchBackend(window.APP_CONFIG.ENDPOINTS.ZONES.CREATE, {
            method: 'POST',
            body: {
              code: window.Validation.normalizeCode(payload.code),
              name: String(payload.name || '').trim(),
              location: String(payload.location || '').trim(),
              capacity: Number(payload.capacity || 10),
              status: payload.status || 'Active'
            }
          });
          const z = res.data || {};
          return {
            zoneId: String(z.id),
            code: z.code,
            name: z.name,
            location: z.location,
            capacity: z.capacity,
            status: z.status
          };
        }
        const state = window.MockStore.getState();
        const code = window.Validation.normalizeCode(payload.code);
        if (state.zones.some(function (z) { return window.Validation.normalizeCode(z.code) === code; })) {
          throw new Error('Zone code ' + code + ' already exists.');
        }
        const zone = {
          zoneId: nextId('Z', state.zones, 'zoneId'),
          code: code,
          name: String(payload.name || '').trim(),
          location: String(payload.location || '').trim(),
          capacity: Number(payload.capacity || 0),
          status: payload.status || 'Active'
        };
        state.zones.push(zone);
        addAuditEvent(state, actorUser, 'ZONE_CREATED', zone.code, zone.name);
        window.MockStore.saveState(state);
        return delayMock(zone);
      }
    },

    slots: {
      async list(params) {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          const query = {};
          if (params && params.slotType && params.slotType !== 'All') {
            query.vehicle_type = mapUiVehicleTypeToBackend(params.slotType);
          }
          if (params && params.status && params.status !== 'All') {
            query.status = mapUiSlotStatusToBackend(params.status);
          }
          const res = await fetchBackend(window.APP_CONFIG.ENDPOINTS.SLOTS.LIST + buildQueryString(query));
          const list = (Array.isArray(res.data) ? res.data : []).map(mapBackendSlot);
          if (params && params.zoneId && params.zoneId !== 'All') {
            return list.filter(function (s) { return s.zoneId === String(params.zoneId); });
          }
          return list;
        }
        const state = window.MockStore.getState();
        let list = state.slots.map(function (slot) {
          const zone = state.zones.find(function (z) { return z.zoneId === slot.zoneId; });
          return Object.assign({}, slot, { zoneName: zone ? zone.name : slot.zoneId });
        });
        if (params && params.zoneId && params.zoneId !== 'All') {
          list = list.filter(function (s) { return s.zoneId === params.zoneId; });
        }
        if (params && params.slotType && params.slotType !== 'All') {
          list = list.filter(function (s) { return s.slotType === params.slotType; });
        }
        if (params && params.status && params.status !== 'All') {
          list = list.filter(function (s) { return s.status === params.status; });
        }
        return delayMock(list);
      },

      async create(payload, actorUser) {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          const rateMap = { 'Two-wheeler': 10, 'Car': 20, 'SUV': 30, 'Electric Vehicle': 20 };
          const res = await fetchBackend(window.APP_CONFIG.ENDPOINTS.SLOTS.CREATE, {
            method: 'POST',
            body: {
              zone_id: payload.zoneId ? Number(payload.zoneId) : null,
              slot_code: window.Validation.normalizeCode(payload.slotCode),
              vehicle_type: mapUiVehicleTypeToBackend(payload.slotType),
              hourly_rate: payload.hourlyRate || rateMap[payload.slotType] || 20,
              status: mapUiSlotStatusToBackend(payload.status || 'Available')
            }
          });
          return mapBackendSlot(res.data || {});
        }
        const state = window.MockStore.getState();
        const slotCode = window.Validation.normalizeCode(payload.slotCode);
        if (state.slots.some(function (s) { return window.Validation.normalizeCode(s.slotCode) === slotCode; })) {
          throw new Error('Slot code ' + slotCode + ' already exists (FR 05).');
        }
        const slot = {
          slotId: nextId('S', state.slots, 'slotId'),
          zoneId: payload.zoneId,
          slotCode: slotCode,
          slotType: payload.slotType,
          status: payload.status || 'Available'
        };
        state.slots.push(slot);
        addAuditEvent(state, actorUser, 'SLOT_CREATED', slot.slotCode, slot.slotType + ' in ' + slot.zoneId);
        window.MockStore.saveState(state);
        return delayMock(slot);
      },

      async updateStatus(slotId, status, reason, actorUser) {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          const res = await fetchBackend(window.APP_CONFIG.ENDPOINTS.SLOTS.UPDATE + '/' + slotId + '/status', {
            method: 'PATCH',
            body: {
              status: mapUiSlotStatusToBackend(status),
              maintenance_note: reason || ''
            }
          });
          return mapBackendSlot(res.data || {});
        }
        const state = window.MockStore.getState();
        const slot = state.slots.find(function (s) { return s.slotId === slotId; });
        if (!slot) throw new Error('Slot not found.');
        if (slot.status === 'Occupied' && status === 'Unavailable') {
          throw new Error('Cannot mark an occupied slot unavailable until the active session closes.');
        }
        slot.status = status;
        slot.maintenanceNote = status === 'Unavailable' ? (reason || 'Marked unavailable for maintenance') : '';
        addAuditEvent(state, actorUser, 'SLOT_STATUS_UPDATED', slot.slotCode, 'Changed to ' + status + (reason ? ': ' + reason : ''));
        window.MockStore.saveState(state);
        return delayMock(slot);
      }
    },

    tariffs: {
      async list() {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          const res = await fetchBackend(window.APP_CONFIG.ENDPOINTS.TARIFFS.LIST);
          const list = Array.isArray(res.data) ? res.data : [];
          return list.map(function (t) {
            return {
              tariffId: String(t.id),
              vehicleType: mapBackendVehicleType(t.vehicle_type),
              baseCharge: Number(t.base_charge || 0),
              hourlyRate: Number(t.hourly_rate || 0),
              gracePeriodMinutes: Number(t.grace_period_minutes || 10),
              version: t.version || 'v1.0',
              status: t.status || 'Active',
              effectiveFrom: t.effective_from || ''
            };
          });
        }
        return delayMock(window.MockStore.getState().tariffs);
      },

      async update(tariffId, payload, actorUser) {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          const res = await fetchBackend(window.APP_CONFIG.ENDPOINTS.TARIFFS.UPDATE + '/' + tariffId, {
            method: 'PUT',
            body: {
              base_charge: Number(payload.baseCharge),
              hourly_rate: Number(payload.hourlyRate),
              grace_period_minutes: Number(payload.gracePeriodMinutes),
              version: payload.version
            }
          });
          const t = res.data || {};
          return {
            tariffId: String(t.id),
            vehicleType: mapBackendVehicleType(t.vehicle_type),
            baseCharge: Number(t.base_charge || 0),
            hourlyRate: Number(t.hourly_rate || 0),
            gracePeriodMinutes: Number(t.grace_period_minutes || 10),
            version: t.version,
            status: t.status
          };
        }
        const state = window.MockStore.getState();
        const idx = state.tariffs.findIndex(function (t) { return t.tariffId === tariffId; });
        if (idx === -1) throw new Error('Tariff not found.');
        state.tariffs[idx] = Object.assign({}, state.tariffs[idx], {
          baseCharge: Number(payload.baseCharge),
          hourlyRate: Number(payload.hourlyRate),
          gracePeriodMinutes: Number(payload.gracePeriodMinutes),
          version: payload.version || state.tariffs[idx].version,
          status: payload.status || state.tariffs[idx].status
        });
        addAuditEvent(state, actorUser, 'TARIFF_UPDATED', state.tariffs[idx].vehicleType, 'Base ' + payload.baseCharge + ', Hourly ' + payload.hourlyRate);
        window.MockStore.saveState(state);
        return delayMock(state.tariffs[idx]);
      }
    },

    bookings: {
      async list(params) {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          const query = {};
          const current = getStoredUser();
          if (params && params.userId && current && current.role === 'Administrator') {
            query.user_id = params.userId;
          }
          const res = await fetchBackend(window.APP_CONFIG.ENDPOINTS.BOOKINGS.LIST + buildQueryString(query));
          const list = Array.isArray(res.data) ? res.data : [];
          return list.map(mapBackendBooking);
        }

        const state = window.MockStore.getState();
        let list = state.bookings.map(function (b) {
          const vehicle = state.vehicles.find(function (v) { return v.vehicleId === b.vehicleId; });
          const slot = state.slots.find(function (s) { return s.slotId === b.slotId; });
          const zone = slot ? state.zones.find(function (z) { return z.zoneId === slot.zoneId; }) : null;
          const driver = state.users.find(function (u) { return u.userId === b.userId; });
          return Object.assign({}, b, {
            registrationNo: vehicle ? vehicle.registrationNo : '-',
            vehicleType: vehicle ? vehicle.type : '-',
            slotCode: slot ? slot.slotCode : '-',
            zoneId: zone ? zone.zoneId : '-',
            zoneName: zone ? zone.name : '-',
            driverName: driver ? driver.name : '-'
          });
        });
        if (params && params.userId) {
          list = list.filter(function (b) { return Number(b.userId) === Number(params.userId); });
        }
        return delayMock(list);
      },

      async create(payload) {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          const res = await fetchBackend(window.APP_CONFIG.ENDPOINTS.BOOKINGS.CREATE, {
            method: 'POST',
            body: {
              vehicle_id: Number(payload.vehicleId),
              slot_id: Number(payload.slotId),
              start_time: payload.arrivalTime,
              end_time: payload.departureTime
            }
          });
          return mapBackendBooking(res.data || {});
        }

        const state = window.MockStore.getState();
        if (!window.Validation.isValidDateWindow(payload.arrivalTime, payload.departureTime)) {
          throw new Error('Departure date/time must be after arrival date/time (BR 03).');
        }
        const vehicle = state.vehicles.find(function (v) { return v.vehicleId === payload.vehicleId; });
        const slot = state.slots.find(function (s) { return s.slotId === payload.slotId; });
        if (!vehicle || !slot) throw new Error('Invalid vehicle or parking slot selected.');
        if (slot.slotType !== vehicle.type) {
          throw new Error('Selected slot type (' + slot.slotType + ') is not compatible with vehicle type (' + vehicle.type + ') (BR 03).');
        }
        if (slot.status === 'Unavailable' || slot.status === 'Occupied') {
          throw new Error('Slot ' + slot.slotCode + ' is currently ' + slot.status + ' and cannot be reserved.');
        }

        const newStart = new Date(payload.arrivalTime).getTime();
        const newEnd = new Date(payload.departureTime).getTime();
        const overlap = state.bookings.some(function (b) {
          if (b.slotId !== slot.slotId) return false;
          if (b.status !== 'Pending' && b.status !== 'Confirmed') return false;
          const bStart = new Date(b.arrivalTime).getTime();
          const bEnd = new Date(b.departureTime).getTime();
          return newStart < bEnd && newEnd > bStart;
        });
        if (overlap) {
          throw new Error('Slot ' + slot.slotCode + ' already has an overlapping active reservation for that window (FR 08).');
        }

        const booking = {
          bookingId: nextId('BK-2026-', state.bookings, 'bookingId'),
          userId: Number(payload.userId),
          vehicleId: vehicle.vehicleId,
          slotId: slot.slotId,
          arrivalTime: payload.arrivalTime,
          departureTime: payload.departureTime,
          status: 'Confirmed',
          createdAt: new Date().toISOString().slice(0, 19)
        };
        state.bookings.unshift(booking);
        if (slot.status === 'Available') {
          slot.status = 'Reserved';
        }
        addNotification(
          state,
          booking.userId,
          'success',
          'Booking Confirmed',
          'Reservation ' + booking.bookingId + ' for slot ' + slot.slotCode + ' (' + vehicle.registrationNo + ') is confirmed.'
        );
        window.MockStore.saveState(state);
        return delayMock(booking);
      },

      async cancel(bookingId, actorUser) {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          await fetchBackend('/bookings/' + encodeURIComponent(bookingId) + '/cancel', {
            method: 'PATCH',
            body: { reason: 'Cancelled via web portal' }
          });
          return { bookingId: bookingId, status: 'Cancelled' };
        }

        const state = window.MockStore.getState();
        const booking = state.bookings.find(function (b) { return b.bookingId === bookingId; });
        if (!booking) throw new Error('Booking not found.');
        if (booking.status !== 'Pending' && booking.status !== 'Confirmed') {
          throw new Error('Only Pending or Confirmed bookings can be cancelled.');
        }
        booking.status = 'Cancelled';
        const slot = state.slots.find(function (s) { return s.slotId === booking.slotId; });
        if (slot && slot.status === 'Reserved') {
          const anotherActive = state.bookings.some(function (b) {
            return b.bookingId !== bookingId && b.slotId === slot.slotId && (b.status === 'Confirmed' || b.status === 'Pending');
          });
          if (!anotherActive) slot.status = 'Available';
        }
        addNotification(state, booking.userId, 'warning', 'Booking Cancelled', 'Reservation ' + booking.bookingId + ' was cancelled.');
        if (actorUser && actorUser.role === 'Administrator') {
          addAuditEvent(state, actorUser, 'BOOKING_CANCELLED', booking.bookingId, 'Cancelled by administrator');
        }
        window.MockStore.saveState(state);
        return delayMock(booking);
      },

      async approve(bookingId, actorUser) {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          await fetchBackend('/bookings/' + encodeURIComponent(bookingId) + '/approve', {
            method: 'PATCH',
            body: { admin_remarks: 'Approved via Admin Portal' }
          });
          return { bookingId: bookingId, status: 'Confirmed' };
        }

        const state = window.MockStore.getState();
        const booking = state.bookings.find(function (b) { return b.bookingId === bookingId; });
        if (!booking) throw new Error('Booking not found.');
        booking.status = 'Confirmed';
        const slot = state.slots.find(function (s) { return s.slotId === booking.slotId; });
        if (slot && slot.status === 'Available') slot.status = 'Reserved';
        addNotification(state, booking.userId, 'success', 'Permit Approved', 'Permit/Booking ' + booking.bookingId + ' has been approved.');
        addAuditEvent(state, actorUser, 'BOOKING_APPROVED', booking.bookingId, 'Approved pending permit request');
        window.MockStore.saveState(state);
        return delayMock(booking);
      }
    },

    sessions: {
      async list(params) {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          const query = {};
          const current = getStoredUser();
          if (params && params.userId && current && current.role !== 'Driver') {
            query.user_id = params.userId;
          }
          if (params && params.status && params.status !== 'All') {
            query.status = params.status;
          }
          const res = await fetchBackend(window.APP_CONFIG.ENDPOINTS.SESSIONS.LIST + buildQueryString(query));
          const list = Array.isArray(res.data) ? res.data : [];
          return list.map(mapBackendSession);
        }
        const state = window.MockStore.getState();
        let list = state.sessions.map(function (s) {
          const vehicle = state.vehicles.find(function (v) { return v.vehicleId === s.vehicleId; });
          const slot = state.slots.find(function (sl) { return sl.slotId === s.slotId; });
          const zone = slot ? state.zones.find(function (z) { return z.zoneId === slot.zoneId; }) : null;
          const driver = vehicle ? state.users.find(function (u) { return u.userId === vehicle.userId; }) : null;
          const payment = state.payments.find(function (p) { return p.sessionId === s.sessionId; });
          const entryAttendant = state.users.find(function (u) { return u.userId === s.entryAttendantId; });
          return Object.assign({}, s, {
            userId: vehicle ? vehicle.userId : null,
            driverName: driver ? driver.name : '-',
            registrationNo: vehicle ? vehicle.registrationNo : '-',
            vehicleType: vehicle ? vehicle.type : '-',
            slotCode: slot ? slot.slotCode : '-',
            zoneId: zone ? zone.zoneId : '-',
            zoneName: zone ? zone.name : '-',
            paymentStatus: payment ? payment.paymentStatus : 'Pending',
            paymentMethod: payment ? payment.method : '-',
            receiptNo: payment ? payment.receiptNo : null,
            entryAttendantName: entryAttendant ? entryAttendant.name : '-'
          });
        });
        if (params && params.userId) {
          list = list.filter(function (s) { return Number(s.userId) === Number(params.userId); });
        }
        if (params && params.status && params.status !== 'All') {
          list = list.filter(function (s) { return s.status === params.status; });
        }
        return delayMock(list);
      },

      async recordEntry(payload, attendantUser) {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          const res = await fetchBackend(window.APP_CONFIG.ENDPOINTS.SESSIONS.ENTRY, {
            method: 'POST',
            body: {
              registration_no: window.Validation.normalizeRegNo(payload.registrationNo),
              booking_id: payload.bookingId || null,
              slot_id: Number(payload.slotId),
              entry_time: payload.entryTime || null
            }
          });
          return mapBackendSession(res.data || {});
        }
        const state = window.MockStore.getState();
        const regClean = window.Validation.normalizeRegNo(payload.registrationNo);
        const vehicle = state.vehicles.find(function (v) {
          return window.Validation.normalizeRegNo(v.registrationNo) === regClean;
        });
        if (!vehicle) {
          throw new Error('No registered vehicle found matching ' + regClean + '.');
        }
        if (state.sessions.some(function (s) { return s.vehicleId === vehicle.vehicleId && s.status === 'Active'; })) {
          throw new Error('Vehicle ' + regClean + ' already has an active parking session (BR 02).');
        }
        const slot = state.slots.find(function (sl) { return sl.slotId === payload.slotId; });
        if (!slot) throw new Error('Selected slot not found.');
        if (slot.status === 'Occupied' || slot.status === 'Unavailable') {
          throw new Error('Slot ' + slot.slotCode + ' is ' + slot.status + ' and cannot accept vehicle entry (FR 10).');
        }
        if (slot.slotType !== vehicle.type) {
          throw new Error('Slot ' + slot.slotCode + ' (' + slot.slotType + ') does not match vehicle type (' + vehicle.type + ').');
        }

        let linkedBooking = null;
        if (payload.bookingId) {
          linkedBooking = state.bookings.find(function (b) { return b.bookingId === payload.bookingId; });
        }
        if (slot.status === 'Reserved' && (!linkedBooking || linkedBooking.status !== 'Confirmed')) {
          throw new Error('Slot ' + slot.slotCode + ' is Reserved; a valid Confirmed booking is required (FR 10).');
        }

        const entryIso = payload.entryTime || new Date().toISOString().slice(0, 19);
        const newSession = {
          sessionId: nextId('SES-2026-', state.sessions, 'sessionId'),
          vehicleId: vehicle.vehicleId,
          slotId: slot.slotId,
          bookingId: linkedBooking ? linkedBooking.bookingId : null,
          entryTime: entryIso,
          exitTime: null,
          calculatedFee: 0,
          status: 'Active',
          entryAttendantId: attendantUser ? attendantUser.userId : 3,
          exitAttendantId: null
        };
        state.sessions.unshift(newSession);
        slot.status = 'Occupied';
        if (linkedBooking) {
          linkedBooking.status = 'Completed';
        }
        addAuditEvent(state, attendantUser, 'SESSION_ENTRY_RECORDED', newSession.sessionId + ' (' + vehicle.registrationNo + ')', 'Slot ' + slot.slotCode);
        addNotification(state, vehicle.userId, 'info', 'Vehicle Entry Recorded', vehicle.registrationNo + ' parked in slot ' + slot.slotCode + '.');
        window.MockStore.saveState(state);
        return delayMock(newSession);
      },

      async previewExit(sessionId, exitTimeIso, additionalCharges, discount) {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          const res = await fetchBackend('/sessions/' + encodeURIComponent(sessionId) + '/exit-preview', {
            method: 'POST',
            body: {
              exit_time: exitTimeIso || null,
              additional_charges: Number(additionalCharges || 0),
              discount: Number(discount || 0)
            }
          });
          const p = res.data || {};
          return {
            sessionId: p.session_code || sessionId,
            entryTime: p.entry_time,
            exitTime: p.exit_time,
            vehicleType: mapBackendVehicleType(p.vehicle_type),
            totalMinutes: p.total_minutes,
            gracePeriodMinutes: p.grace_period_minutes,
            billableHours: p.billable_hours,
            baseCharge: Number(p.base_charge || 0),
            hourlyRate: Number(p.hourly_rate || 0),
            additionalCharges: Number(p.additional_charges || 0),
            discount: Number(p.discount || 0),
            amountDue: Number(p.amount_due || 0),
            tariffVersion: p.tariff_version || 'v1.0'
          };
        }
        const state = window.MockStore.getState();
        const session = state.sessions.find(function (s) { return s.sessionId === sessionId; });
        if (!session) throw new Error('Session not found.');
        const vehicle = state.vehicles.find(function (v) { return v.vehicleId === session.vehicleId; });
        const exitIso = exitTimeIso || new Date().toISOString().slice(0, 19);
        if (new Date(exitIso).getTime() < new Date(session.entryTime).getTime()) {
          throw new Error('Exit time cannot occur before entry time (Section 7.1).');
        }
        const breakdown = computeSessionFee(session, vehicle ? vehicle.type : 'Car', state.tariffs, exitIso, additionalCharges, discount);
        return delayMock(Object.assign({ sessionId: sessionId, entryTime: session.entryTime, exitTime: exitIso, vehicleType: vehicle ? vehicle.type : 'Car' }, breakdown));
      },

      async recordExit(sessionId, payload, attendantUser) {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          const res = await fetchBackend('/sessions/' + encodeURIComponent(sessionId) + '/exit', {
            method: 'POST',
            body: {
              exit_time: payload.exitTime || null,
              additional_charges: Number(payload.additionalCharges || 0),
              discount: Number(payload.discount || 0),
              payment_method: payload.method || 'UPI',
              payment_status: payload.paymentStatus || 'Successful',
              amount_paid: payload.amountPaid !== undefined ? Number(payload.amountPaid) : null,
              reference_no: payload.referenceNo || ''
            }
          });
          const data = res.data || {};
          return {
            session: mapBackendSession(data.session || {}),
            payment: mapBackendPayment(data.payment || {}),
            feeBreakdown: data.fee_breakdown || {}
          };
        }
        const state = window.MockStore.getState();
        const session = state.sessions.find(function (s) { return s.sessionId === sessionId; });
        if (!session) throw new Error('Active session not found.');
        if (session.status !== 'Active') throw new Error('Session is already closed.');

        const vehicle = state.vehicles.find(function (v) { return v.vehicleId === session.vehicleId; });
        const exitIso = payload.exitTime || new Date().toISOString().slice(0, 19);
        if (new Date(exitIso).getTime() < new Date(session.entryTime).getTime()) {
          throw new Error('Exit time cannot occur before entry time.');
        }

        const feeInfo = computeSessionFee(
          session,
          vehicle ? vehicle.type : 'Car',
          state.tariffs,
          exitIso,
          payload.additionalCharges,
          payload.discount
        );

        const paymentStatus = payload.paymentStatus || 'Successful';
        const paidAmount = Number(payload.amountPaid !== undefined ? payload.amountPaid : feeInfo.amountDue);
        if (paymentStatus === 'Successful' && paidAmount < feeInfo.amountDue && Number(payload.discount || 0) <= 0) {
          throw new Error('Payment cannot be marked Successful when amount is less than calculated fee (BR 05).');
        }

        session.exitTime = exitIso;
        session.calculatedFee = feeInfo.amountDue;
        session.status = 'Closed';
        session.exitAttendantId = attendantUser ? attendantUser.userId : 3;

        const slot = state.slots.find(function (sl) { return sl.slotId === session.slotId; });
        if (slot) slot.status = 'Available';

        const receiptNo = paymentStatus === 'Successful'
          ? nextId('RCP-2026-', state.payments.filter(function (p) { return p.receiptNo; }), 'receiptNo')
          : null;

        const payment = state.payments.find(function (p) { return p.sessionId === session.sessionId; });
        const paymentData = {
          paymentId: payment ? payment.paymentId : nextId('PAY-2026-', state.payments, 'paymentId'),
          sessionId: session.sessionId,
          receiptNo: receiptNo,
          amount: paidAmount,
          discount: feeInfo.discount,
          additionalCharges: feeInfo.additionalCharges,
          method: payload.method || 'UPI',
          referenceNo: payload.referenceNo || ('REF-' + Date.now().toString().slice(-6)),
          paymentStatus: paymentStatus,
          paidAt: exitIso,
          appliedRateSnapshot: {
            vehicleType: vehicle ? vehicle.type : 'Car',
            baseCharge: feeInfo.baseCharge,
            hourlyRate: feeInfo.hourlyRate,
            gracePeriodMinutes: feeInfo.gracePeriodMinutes
          }
        };

        if (payment) {
          Object.assign(payment, paymentData);
        } else {
          state.payments.unshift(paymentData);
        }

        addAuditEvent(state, attendantUser, 'SESSION_EXIT_RECORDED', session.sessionId, 'Fee ' + feeInfo.amountDue + ', Payment ' + paymentStatus);
        if (vehicle) {
          addNotification(
            state,
            vehicle.userId,
            paymentStatus === 'Successful' ? 'success' : 'warning',
            'Session Closed & Payment ' + paymentStatus,
            'Session ' + session.sessionId + ' closed. ' + (receiptNo ? 'Receipt ' + receiptNo + ' issued.' : 'Payment pending.')
          );
        }
        window.MockStore.saveState(state);
        return delayMock({ session: session, payment: paymentData, feeBreakdown: feeInfo });
      }
    },

    payments: {
      async list() {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          const res = await fetchBackend(window.APP_CONFIG.ENDPOINTS.PAYMENTS.LIST);
          const list = Array.isArray(res.data) ? res.data : [];
          return list.map(mapBackendPayment);
        }
        const state = window.MockStore.getState();
        return delayMock(state.payments.map(function (p) {
          const session = state.sessions.find(function (s) { return s.sessionId === p.sessionId; });
          const vehicle = session ? state.vehicles.find(function (v) { return v.vehicleId === session.vehicleId; }) : null;
          const slot = session ? state.slots.find(function (sl) { return sl.slotId === session.slotId; }) : null;
          const zone = slot ? state.zones.find(function (z) { return z.zoneId === slot.zoneId; }) : null;
          return Object.assign({}, p, {
            registrationNo: vehicle ? vehicle.registrationNo : '-',
            vehicleType: vehicle ? vehicle.type : '-',
            entryTime: session ? session.entryTime : null,
            exitTime: session ? session.exitTime : null,
            slotCode: slot ? slot.slotCode : '-',
            zoneId: zone ? zone.zoneId : '-',
            zoneName: zone ? zone.name : '-'
          });
        }));
      },

      async getReceipt(receiptNo) {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          const res = await fetchBackend(window.APP_CONFIG.ENDPOINTS.PAYMENTS.RECEIPT + '/' + encodeURIComponent(receiptNo));
          return mapBackendPayment(res.data || {});
        }
        const all = await this.list();
        const found = all.find(function (p) { return p.receiptNo === receiptNo || p.sessionId === receiptNo; });
        if (!found) throw new Error('Receipt record not found.');
        return delayMock(found);
      }
    },

    reports: {
      async getSummary() {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          const [zones, slots, sessions, payments, bookings, auditLogs] = await Promise.all([
            API.zones.list(),
            API.slots.list(),
            API.sessions.list(),
            API.payments.list(),
            API.bookings.list(),
            API.auditLogs.list().catch(function () { return []; })
          ]);
          return {
            zones: zones,
            slots: slots,
            sessions: sessions,
            payments: payments,
            bookings: bookings,
            auditLogs: auditLogs
          };
        }
        const state = window.MockStore.getState();
        return delayMock({
          zones: state.zones,
          slots: state.slots,
          sessions: await API.sessions.list(),
          payments: await API.payments.list(),
          bookings: await API.bookings.list(),
          auditLogs: state.auditLogs
        });
      }
    },

    auditLogs: {
      async list() {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          const res = await fetchBackend(window.APP_CONFIG.ENDPOINTS.ADMIN.AUDIT_LOGS);
          const logs = Array.isArray(res.data) ? res.data : [];
          return logs.map(function (a) {
            return {
              eventId: a.event_code || ('AUD-' + a.id),
              actor: a.actor || 'System',
              actorRole: a.actor_role || 'System',
              action: a.action,
              targetId: a.target_id || '',
              timestamp: a.created_at,
              reason: a.reason || ''
            };
          });
        }
        return delayMock(window.MockStore.getState().auditLogs);
      }
    },

    notifications: {
      async list(userId) {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          const [bookings, sessions] = await Promise.all([
            API.bookings.list({ userId: userId }).catch(function () { return []; }),
            API.sessions.list({ userId: userId }).catch(function () { return []; })
          ]);
          const items = [];
          bookings.slice(0, 3).forEach(function (b) {
            items.push({
              id: 'B-' + b.bookingId,
              userId: userId,
              type: b.status === 'Confirmed' ? 'success' : (b.status === 'Cancelled' ? 'warning' : 'info'),
              title: 'Booking ' + b.bookingId + ' (' + b.status + ')',
              message: b.registrationNo + ' at slot ' + b.slotCode,
              createdAt: b.createdAt
            });
          });
          sessions.slice(0, 2).forEach(function (s) {
            items.push({
              id: 'S-' + s.sessionId,
              userId: userId,
              type: s.status === 'Active' ? 'info' : 'success',
              title: 'Session ' + s.sessionId + ' (' + s.status + ')',
              message: s.registrationNo + ' at ' + s.slotCode,
              createdAt: s.entryTime
            });
          });
          return items;
        }
        const list = window.MockStore.getState().notifications;
        return delayMock(userId ? list.filter(function (n) { return Number(n.userId) === Number(userId); }) : list);
      }
    }
  };

  window.API = API;
})(window);
