/**
 * ============================================================================
 * Vehicle Parking Permit Register - Application Configuration
 * Engine 2: Interface & Access (Frontend)
 * ============================================================================
 * Single centralized file for API base URLs, placeholder Engine 3 endpoints,
 * mock-mode toggle, and SRS domain constants.
 *
 * When Engine 3 (Python Backend) is ready:
 * 1. Set API_BASE_URL to your Engine 3 Python backend URL.
 * 2. Set USE_MOCK_DATA to false.
 */

(function (window) {
  'use strict';

  const APP_CONFIG = {
    APP_NAME: 'Vehicle Parking Permit Register',
    SHORT_NAME: 'VPPR Campus',
    INSTITUTION: 'KLE Technological University',
    CURRENCY_SYMBOL: '₹',
    TIMEZONE_LABEL: 'IST (Asia/Kolkata)',

    // Toggle between frontend mock data (true) and Engine 3 REST API (false)
    USE_MOCK_DATA: true,

    // Placeholder base URL for Engine 3 Python backend (configurable)
    API_BASE_URL: 'http://127.0.0.1:8000/api/v1',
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

    // Placeholder REST API Endpoints (Coordinate final routes with Engine 3)
    ENDPOINTS: {
      AUTH: {
        REGISTER: '/auth/register',
        LOGIN: '/auth/login',
        LOGOUT: '/auth/logout',
        FORGOT_PASSWORD: '/auth/forgot-password',
        PROFILE: '/auth/profile'
      },
      USERS: {
        LIST: '/users',
        BY_ID: (id) => `/users/${id}`,
        UPDATE_STATUS: (id) => `/users/${id}/status`,
        UPDATE_ROLE: (id) => `/users/${id}/role`
      },
      VEHICLES: {
        LIST: '/vehicles',
        CREATE: '/vehicles',
        BY_ID: (id) => `/vehicles/${id}`,
        UPDATE: (id) => `/vehicles/${id}`,
        DELETE: (id) => `/vehicles/${id}`
      },
      ZONES: {
        LIST: '/zones',
        CREATE: '/zones',
        UPDATE: (id) => `/zones/${id}`
      },
      SLOTS: {
        LIST: '/slots',
        CREATE: '/slots',
        UPDATE: (id) => `/slots/${id}`,
        UPDATE_STATUS: (id) => `/slots/${id}/status`
      },
      TARIFFS: {
        LIST: '/tariffs',
        CREATE: '/tariffs',
        UPDATE: (id) => `/tariffs/${id}`
      },
      BOOKINGS: {
        LIST: '/bookings',
        CREATE: '/bookings',
        BY_ID: (id) => `/bookings/${id}`,
        CANCEL: (id) => `/bookings/${id}/cancel`,
        APPROVE: (id) => `/bookings/${id}/approve`
      },
      SESSIONS: {
        LIST: '/sessions',
        ENTRY: '/sessions/entry',
        EXIT_PREVIEW: (id) => `/sessions/${id}/exit-preview`,
        EXIT: (id) => `/sessions/${id}/exit`,
        BY_ID: (id) => `/sessions/${id}`
      },
      PAYMENTS: {
        LIST: '/payments',
        RECORD: '/payments',
        RECEIPT: (receiptNo) => `/payments/receipt/${receiptNo}`
      },
      REPORTS: {
        OCCUPANCY: '/reports/occupancy',
        VEHICLE_ACTIVITY: '/reports/vehicle-activity',
        REVENUE: '/reports/revenue',
        RESERVATION: '/reports/reservation',
        AUDIT: '/reports/audit'
      },
      AUDIT_LOGS: {
        LIST: '/audit-logs'
      },
      NOTIFICATIONS: {
        LIST: '/notifications',
        MARK_READ: (id) => `/notifications/${id}/read`
      }
    }
  };

  window.APP_CONFIG = Object.freeze(APP_CONFIG);
})(window);
