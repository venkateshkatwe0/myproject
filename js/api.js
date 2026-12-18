/**
 * ============================================================================
 * Vehicle Parking Permit Register - API Service Layer (Fetch API)
 * Engine 2: Interface & Access (Frontend)
 * ============================================================================
 * Supports two clean modes controlled by APP_CONFIG.USE_MOCK_DATA:
 *   - true  : Local browser-session mock store (js/mock-data.js)
 *   - false : Live Engine 3 Java Servlet backend (http://127.0.0.1:8080/vehicleparking)
 *             using HttpSession cookies (credentials: 'include') and
 *             application/x-www-form-urlencoded POST parameters per BaseServlet.java.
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
      } else {
        window.sessionStorage.setItem(TOKEN_KEY, token);
      }
    } catch (e) {
      // Ignore storage errors
    }
  }

  /**
   * Core Fetch wrapper for Engine 3 Java Servlets.
   * Uses credentials: 'include' (HttpSession JSESSIONID) and avoids custom
   * headers disallowed by CorsFilter.java (only Content-Type is allowed).
   */
  async function fetchBackend(endpoint, options) {
    const cfg = window.APP_CONFIG;
    const opts = options || {};
    const method = (opts.method || 'GET').toUpperCase();
    const controller = new AbortController();
    const timer = window.setTimeout(function () {
      controller.abort();
    }, cfg.REQUEST_TIMEOUT_MS);

    const fetchOptions = {
      method: method,
      credentials: 'include',
      signal: controller.signal
    };

    if (method !== 'GET' && opts.body) {
      const formParams = new URLSearchParams();
      Object.entries(opts.body).forEach(function (pair) {
        if (pair[1] !== undefined && pair[1] !== null) {
          formParams.append(pair[0], String(pair[1]));
        }
      });
      fetchOptions.headers = { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' };
      fetchOptions.body = formParams.toString();
    }

    try {
      const response = await window.fetch(cfg.API_BASE_URL + endpoint, fetchOptions);
      const payload = await response.json().catch(function () {
        return {};
      });

      if (!response.ok || payload.success === false) {
        const message = payload.error || payload.message || payload.detail || ('Request failed with status ' + response.status);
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
  // Java Backend <-> Frontend Data Mappers
  // ==========================================================================
  function mapJavaRole(javaRole) {
    const r = String(javaRole || '').toUpperCase();
    if (r === 'ADMIN') return 'Administrator';
    if (r === 'OPERATOR') return 'Parking Attendant';
    if (r === 'APPLICANT') return 'Driver';
    return javaRole || 'Driver';
  }

  function mapUiRoleToJava(uiRole) {
    if (uiRole === 'Administrator') return 'ADMIN';
    if (uiRole === 'Parking Attendant') return 'OPERATOR';
    return 'APPLICANT';
  }

  function mapJavaVehicleType(javaType) {
    const t = String(javaType || '').toUpperCase();
    if (t === 'TWO_WHEELER') return 'Two-wheeler';
    if (t === 'FOUR_WHEELER' || t === 'CAR') return 'Car';
    if (t === 'SUV') return 'SUV';
    if (t === 'ELECTRIC_VEHICLE' || t === 'EV') return 'Electric Vehicle';
    return javaType || 'Car';
  }

  function mapUiVehicleTypeToJava(uiType) {
    if (uiType === 'Two-wheeler') return 'TWO_WHEELER';
    if (uiType === 'Car') return 'FOUR_WHEELER';
    if (uiType === 'SUV') return 'SUV';
    if (uiType === 'Electric Vehicle') return 'ELECTRIC_VEHICLE';
    return String(uiType || 'FOUR_WHEELER').toUpperCase();
  }

  function mapJavaPermitStatus(status) {
    const s = String(status || '').toUpperCase();
    if (s === 'PENDING') return 'Pending';
    if (s === 'APPROVED') return 'Confirmed';
    if (s === 'REJECTED' || s === 'REVOKED') return 'Cancelled';
    if (s === 'EXPIRED') return 'Expired';
    return status || 'Pending';
  }

  function mapJavaUser(u, matchedApplicant) {
    return {
      userId: u.userId,
      applicantId: matchedApplicant ? matchedApplicant.applicantId : null,
      username: u.username,
      name: u.fullName || u.username,
      email: u.email,
      phone: matchedApplicant ? matchedApplicant.phone : '—',
      role: mapJavaRole(u.role),
      status: u.active ? 'Active' : 'Inactive',
      assignedZoneId: 'Z1',
      createdAt: u.createdAt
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
          throw new Error(
            'Public self-registration is not exposed on the current Java backend. Ask an Administrator to create your account via Manage Users (/admin) or sign in with demo username "student1".'
          );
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
          const username = String(payload.username || payload.email || '').trim();
          const res = await fetchBackend(window.APP_CONFIG.ENDPOINTS.AUTH.LOGIN, {
            method: 'POST',
            body: { username: username, password: payload.password }
          });

          const javaUser = res.data || {};
          let matchedApplicant = null;
          try {
            const appRes = await fetchBackend(window.APP_CONFIG.ENDPOINTS.APPLICANTS.LIST);
            const applicants = Array.isArray(appRes.data) ? appRes.data : [];
            matchedApplicant = applicants.find(function (a) {
              return (javaUser.email && a.email && a.email.toLowerCase() === javaUser.email.toLowerCase()) ||
                (javaUser.fullName && a.fullName && a.fullName.toLowerCase() === javaUser.fullName.toLowerCase());
            }) || applicants[0] || null;
          } catch (e) {
            // Non-blocking if applicant lookup fails
          }

          const mappedUser = mapJavaUser(javaUser, matchedApplicant);
          setAuthToken('http-session', Boolean(payload.rememberMe));
          return { token: 'http-session', user: mappedUser };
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
            await fetchBackend(window.APP_CONFIG.ENDPOINTS.AUTH.LOGOUT, { method: 'POST' });
          } catch (e) {
            // Ignore network error on logout
          }
        }
        setAuthToken(null);
      },

      async forgotPassword(email) {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          throw new Error('Password recovery is managed by the campus Administrator in the current Java backend.');
        }
        return delayMock({
          message: 'If an account exists for ' + window.Validation.normalizeEmail(email) + ', recovery instructions have been queued (mock preview).'
        });
      },

      async updateProfile(userId, payload) {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          const current = getStoredUser();
          if (!current || !current.applicantId) {
            throw new Error('No linked Applicant record found for this account.');
          }
          const res = await fetchBackend(window.APP_CONFIG.ENDPOINTS.APPLICANTS.ACTION, {
            method: 'POST',
            body: {
              action: 'update',
              applicantId: current.applicantId,
              fullName: payload.name,
              email: current.email,
              phone: payload.phone,
              applicantType: payload.applicantType || 'STUDENT',
              identificationNumber: payload.identificationNumber || ('ID-' + current.applicantId),
              department: payload.department || ''
            }
          });
          return Object.assign({}, current, {
            name: res.data ? res.data.fullName : payload.name,
            phone: res.data ? res.data.phone : payload.phone
          });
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
          return list.map(function (u) { return mapJavaUser(u, null); });
        }
        return delayMock(window.MockStore.getState().users);
      },

      async updateStatus(userId, status, actorUser) {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          await fetchBackend(window.APP_CONFIG.ENDPOINTS.USERS.ACTION, {
            method: 'POST',
            body: {
              action: 'toggleuser',
              userId: userId,
              active: status === 'Active'
            }
          });
          return { userId: userId, status: status };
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
          throw new Error('Role modification for existing users is not supported by /admin in the current Java backend (target role: ' + mapUiRoleToJava(role) + ').');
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
          const current = getStoredUser();
          const queryParams = {};
          if (params && params.userId && current && current.role === 'Driver' && current.applicantId) {
            queryParams.applicantId = current.applicantId;
          } else if (params && params.applicantId) {
            queryParams.applicantId = params.applicantId;
          }
          if (params && params.keyword) queryParams.keyword = params.keyword;

          const [vehRes, appRes] = await Promise.all([
            fetchBackend(window.APP_CONFIG.ENDPOINTS.VEHICLES.LIST + buildQueryString(queryParams)),
            fetchBackend(window.APP_CONFIG.ENDPOINTS.APPLICANTS.LIST).catch(function () { return { data: [] }; })
          ]);

          const vehicles = Array.isArray(vehRes.data) ? vehRes.data : [];
          const applicants = Array.isArray(appRes.data) ? appRes.data : [];

          return vehicles
            .filter(function (v) { return v.active !== false; })
            .map(function (v) {
              const owner = applicants.find(function (a) { return Number(a.applicantId) === Number(v.applicantId); });
              return {
                vehicleId: String(v.vehicleId),
                applicantId: v.applicantId,
                userId: v.applicantId,
                registrationNo: v.registrationNumber,
                type: mapJavaVehicleType(v.vehicleType),
                makeModel: v.brandModel,
                colour: v.color || '—',
                ownerName: owner ? owner.fullName : ('Applicant #' + v.applicantId),
                ownerPhone: owner ? owner.phone : '—',
                notes: '',
                hasActiveSession: false,
                activeSessionId: null
              };
            });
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
          const current = getStoredUser();
          const applicantId = payload.applicantId || (current && current.applicantId) || 1;
          const res = await fetchBackend(window.APP_CONFIG.ENDPOINTS.VEHICLES.CREATE, {
            method: 'POST',
            body: {
              action: 'register',
              applicantId: applicantId,
              registrationNumber: window.Validation.normalizeRegNo(payload.registrationNo),
              vehicleType: mapUiVehicleTypeToJava(payload.type),
              brandModel: String(payload.makeModel || '').trim(),
              color: String(payload.colour || '').trim()
            }
          });
          const v = res.data || {};
          return {
            vehicleId: String(v.vehicleId || ''),
            registrationNo: v.registrationNumber || window.Validation.normalizeRegNo(payload.registrationNo),
            type: mapJavaVehicleType(v.vehicleType || payload.type),
            makeModel: v.brandModel || payload.makeModel,
            colour: v.color || payload.colour
          };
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
          const res = await fetchBackend(window.APP_CONFIG.ENDPOINTS.VEHICLES.UPDATE, {
            method: 'POST',
            body: {
              action: 'update',
              vehicleId: vehicleId,
              registrationNumber: window.Validation.normalizeRegNo(payload.registrationNo),
              vehicleType: mapUiVehicleTypeToJava(payload.type),
              brandModel: String(payload.makeModel || '').trim(),
              color: String(payload.colour || '').trim()
            }
          });
          return res.data;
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
          await fetchBackend(window.APP_CONFIG.ENDPOINTS.VEHICLES.DELETE, {
            method: 'POST',
            body: { action: 'deactivate', vehicleId: vehicleId }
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
          return [];
        }
        return delayMock(window.MockStore.getState().zones);
      },

      async create(payload, actorUser) {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          throw new Error('Zone management endpoints (/zones) are not yet implemented in the Engine 3 Java backend.');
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
          return [];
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
          throw new Error('Parking slot endpoints (/slots) are not yet implemented in the Engine 3 Java backend.');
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
          throw new Error('Parking slot endpoints (/slots) are not yet implemented in the Engine 3 Java backend.');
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
          const current = getStoredUser();
          if (!current || current.role !== 'Administrator') return [];
          try {
            const res = await fetchBackend(window.APP_CONFIG.ENDPOINTS.ADMIN.RULES);
            const rules = Array.isArray(res.data) ? res.data : [];
            return rules.map(function (r) {
              return {
                tariffId: String(r.ruleId),
                vehicleType: mapJavaVehicleType(r.vehicleType || 'ALL'),
                baseCharge: 0,
                hourlyRate: 0,
                gracePeriodMinutes: r.renewalWindowDays || 0,
                version: 'v' + (r.ruleVersion || 1) + ' (' + (r.ruleCode || '') + ')',
                status: r.enabled ? 'Active' : 'Inactive',
                effectiveFrom: r.effectiveFrom || ''
              };
            });
          } catch (e) {
            return [];
          }
        }
        return delayMock(window.MockStore.getState().tariffs);
      },

      async update(tariffId, payload, actorUser) {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          throw new Error('Tariff billing endpoints are not yet exposed in the Java backend (backend uses ParkingRule policies under /admin).');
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
          const current = getStoredUser();
          const query = {};
          if (params && params.userId && current && current.role === 'Driver' && current.applicantId) {
            query.applicantId = current.applicantId;
          }
          const [permRes, vehRes, appRes] = await Promise.all([
            fetchBackend(window.APP_CONFIG.ENDPOINTS.PERMITS.LIST + buildQueryString(query)),
            fetchBackend(window.APP_CONFIG.ENDPOINTS.VEHICLES.LIST).catch(function () { return { data: [] }; }),
            fetchBackend(window.APP_CONFIG.ENDPOINTS.APPLICANTS.LIST).catch(function () { return { data: [] }; })
          ]);
          const permits = Array.isArray(permRes.data) ? permRes.data : [];
          const vehicles = Array.isArray(vehRes.data) ? vehRes.data : [];
          const applicants = Array.isArray(appRes.data) ? appRes.data : [];

          return permits.map(function (p) {
            const veh = vehicles.find(function (v) { return Number(v.vehicleId) === Number(p.vehicleId); });
            const app = applicants.find(function (a) { return Number(a.applicantId) === Number(p.applicantId); });
            return {
              bookingId: p.permitNumber || String(p.permitId),
              permitId: p.permitId,
              rawStatus: p.status,
              userId: p.applicantId,
              vehicleId: String(p.vehicleId),
              slotId: p.ruleId ? ('RULE-' + p.ruleId) : 'PERMIT',
              arrivalTime: p.startDate,
              departureTime: p.endDate,
              status: mapJavaPermitStatus(p.status),
              createdAt: p.createdAt,
              registrationNo: veh ? veh.registrationNumber : ('Vehicle #' + p.vehicleId),
              vehicleType: veh ? mapJavaVehicleType(veh.vehicleType) : '—',
              slotCode: p.permitNumber || ('#' + p.permitId),
              zoneId: 'PERMIT',
              zoneName: p.decisionReason || 'Permit Register',
              driverName: app ? app.fullName : ('Applicant #' + p.applicantId)
            };
          });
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
          const current = getStoredUser();
          const applicantId = payload.applicantId || (current && current.applicantId) || 1;
          const startDate = String(payload.arrivalTime || '').slice(0, 10);
          const endDate = String(payload.departureTime || '').slice(0, 10);
          const res = await fetchBackend(window.APP_CONFIG.ENDPOINTS.PERMITS.APPLY, {
            method: 'POST',
            body: {
              applicantId: applicantId,
              vehicleId: payload.vehicleId,
              startDate: startDate,
              endDate: endDate
            }
          });
          const p = res.data || {};
          return {
            bookingId: p.permitNumber || String(p.permitId || ''),
            permitId: p.permitId,
            status: mapJavaPermitStatus(p.status)
          };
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
          const permRes = await fetchBackend(window.APP_CONFIG.ENDPOINTS.PERMITS.LIST);
          const permits = Array.isArray(permRes.data) ? permRes.data : [];
          const target = permits.find(function (p) {
            return String(p.permitId) === String(bookingId) || p.permitNumber === bookingId;
          });
          if (!target) throw new Error('Permit not found: ' + bookingId);

          if (String(target.status).toUpperCase() === 'APPROVED') {
            await fetchBackend(window.APP_CONFIG.ENDPOINTS.PERMITS.REVOKE, {
              method: 'POST',
              body: { permitId: target.permitId, reason: 'Revoked via frontend portal' }
            });
          } else {
            await fetchBackend(window.APP_CONFIG.ENDPOINTS.PERMITS.DECISION, {
              method: 'POST',
              body: { permitId: target.permitId, action: 'reject', reason: 'Rejected via frontend portal' }
            });
          }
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
          const permRes = await fetchBackend(window.APP_CONFIG.ENDPOINTS.PERMITS.LIST);
          const permits = Array.isArray(permRes.data) ? permRes.data : [];
          const target = permits.find(function (p) {
            return String(p.permitId) === String(bookingId) || p.permitNumber === bookingId;
          });
          if (!target) throw new Error('Permit not found: ' + bookingId);

          await fetchBackend(window.APP_CONFIG.ENDPOINTS.PERMITS.DECISION, {
            method: 'POST',
            body: { permitId: target.permitId, action: 'approve', reason: 'Approved via Admin Portal' }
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
          return [];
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
          throw new Error('Gate entry session endpoints (/sessions) are not yet implemented in the Engine 3 Java backend.');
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
          throw new Error('Session exit preview endpoint is not yet implemented in the Engine 3 Java backend.');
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
          throw new Error('Gate exit session endpoints (/sessions) are not yet implemented in the Engine 3 Java backend.');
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
          return [];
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
          throw new Error('Payment receipt lookup is not yet implemented in the Engine 3 Java backend.');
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
          return {
            zones: [],
            slots: [],
            sessions: [],
            payments: [],
            bookings: await API.bookings.list(),
            auditLogs: await API.auditLogs.list().catch(function () { return []; })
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
              eventId: 'AUD-' + a.auditId,
              actor: a.performedByUsername || ('User #' + a.performedBy),
              actorRole: 'User',
              action: a.action,
              targetId: (a.entityType || '') + (a.entityId ? ' #' + a.entityId : ''),
              timestamp: a.createdAt,
              reason: a.details || ''
            };
          });
        }
        return delayMock(window.MockStore.getState().auditLogs);
      }
    },

    notifications: {
      async list(userId) {
        if (!window.APP_CONFIG.USE_MOCK_DATA) {
          return [];
        }
        const list = window.MockStore.getState().notifications;
        return delayMock(userId ? list.filter(function (n) { return Number(n.userId) === Number(userId); }) : list);
      }
    }
  };

  window.API = API;
})(window);
