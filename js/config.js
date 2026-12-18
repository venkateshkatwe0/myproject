/**
 * ============================================================================
 * Vehicle Parking Permit Register - Application Configuration
 * Engine 2: Interface & Access (Frontend)
 * ============================================================================
 * Connected to Python Flask + MySQL REST Backend (vehicleparking-backend):
 * - Serve frontend from http://127.0.0.1:5500 (or http://localhost:5500).
 * - Flask backend runs at http://127.0.0.1:5000/api.
 * - Uses JWT Bearer tokens (Authorization: Bearer <token>) and JSON payloads.
 */

(function (window) {
  'use strict';

  const APP_CONFIG = {
    APP_NAME: 'Vehicle Parking Permit Register',
    SHORT_NAME: 'VPPR Campus',
    INSTITUTION: 'KLE Technological University',
    CURRENCY_SYMBOL: '₹',
    TIMEZONE_LABEL: 'IST (Asia/Kolkata)',

    // Toggle between frontend mock data (true) and Python Flask REST API (false)
    USE_MOCK_DATA: false,

    // Python Flask backend base URL
    API_BASE_URL: 'http://127.0.0.1:5000/api',
    REQUEST_TIMEOUT_MS: 10000,

    // Default reservation check-in grace period (minutes) - FR 09
    DEFAULT_GRACE_PERIOD_MINUTES: 15,

    // SRS Section 6.1 & 20.1 Vehicle Types
    VEHICLE_TYPES: ['Two-wheeler', 'Car', 'SUV', 'Electric Vehicle'],

    // SRS Section 16.2 Permitted Status Values
    SLOT_STATUSES: ['Available', 'Occupied', 'Reserved', 'Unavailable'],
    BOOKING_STATUSES: ['Pending', 'Confirmed', 'Cancelled', 'Expired', 'Completed'],
    SESSION_STATUSES: ['Active', 'Closed', 'Cancelled'],
    PAYMENT_STATUSES: ['Pending', 'Successful', 'Failed', 'Refunded'],
    PAYMENT_METHODS: ['UPI', 'Cash', 'Card (POS)', 'Net Banking'],
    USER_ROLES: ['Driver', 'Parking Attendant', 'Administrator'],

    // Python Flask REST API Endpoints
    ENDPOINTS: {
      HEALTH: '/health',
      AUTH: {
        LOGIN: '/auth/login',
        ADMIN_LOGIN: '/auth/admin/login',
        LOGOUT: '/auth/logout',
        REGISTER: '/auth/register',
        FORGOT_PASSWORD: '/auth/forgot-password',
        PROFILE: '/auth/me'
      },
      USERS: {
        LIST: '/admin/users',
        STATUS: '/admin/users',
        ROLE: '/admin/users'
      },
      VEHICLES: {
        LIST: '/vehicles',
        CREATE: '/vehicles',
        UPDATE: '/vehicles',
        DELETE: '/vehicles'
      },
      ZONES: {
        LIST: '/zones',
        CREATE: '/zones'
      },
      SLOTS: {
        LIST: '/slots',
        CREATE: '/slots',
        UPDATE: '/slots'
      },
      TARIFFS: {
        LIST: '/tariffs',
        UPDATE: '/tariffs'
      },
      BOOKINGS: {
        LIST: '/bookings',
        CREATE: '/bookings',
        CHECK: '/bookings/check-availability'
      },
      SESSIONS: {
        LIST: '/sessions',
        ENTRY: '/sessions/entry'
      },
      PAYMENTS: {
        LIST: '/payments',
        CREATE: '/payments',
        RECEIPT: '/payments/receipt'
      },
      ADMIN: {
        DASHBOARD: '/admin/dashboard',
        AUDIT_LOGS: '/admin/audit-logs',
        USERS: '/admin/users'
      }
    }
  };

  window.APP_CONFIG = Object.freeze(APP_CONFIG);
})(window);
