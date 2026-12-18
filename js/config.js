/**
 * ============================================================================
 * Vehicle Parking Permit Register - Application Configuration
 * Engine 2: Interface & Access (Frontend)
 * ============================================================================
 * Single centralized file for API base URLs, Engine 3 Java Servlet endpoints,
 * mock-mode toggle, and SRS domain constants.
 *
 * Connected to Engine 3 (Java Backend - vehicleparking.war):
 * - Serve frontend strictly from http://127.0.0.1:5500 (matches CorsFilter.java).
 * - Backend runs at http://127.0.0.1:8080/vehicleparking.
 * - Uses HttpSession cookies (credentials: 'include') & form-urlencoded POSTs.
 */

(function (window) {
  'use strict';

  const APP_CONFIG = {
    APP_NAME: 'Vehicle Parking Permit Register',
    SHORT_NAME: 'VPPR Campus',
    INSTITUTION: 'KLE Technological University',
    CURRENCY_SYMBOL: '₹',
    TIMEZONE_LABEL: 'IST (Asia/Kolkata)',

    // Toggle between frontend mock data (true) and Engine 3 Java REST API (false)
    USE_MOCK_DATA: true,

    // Engine 3 Java backend base URL (configurable)
    API_BASE_URL: 'http://127.0.0.1:8080/vehicleparking',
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

    // Engine 3 Java Servlet Endpoints (from com.vehicleparking.controller.*)
    ENDPOINTS: {
      AUTH: {
        LOGIN: '/login',
        LOGOUT: '/logout',
        REGISTER: '/applicants',
        FORGOT_PASSWORD: '/login',
        PROFILE: '/applicants'
      },
      APPLICANTS: {
        LIST: '/applicants',
        ACTION: '/applicants'
      },
      USERS: {
        LIST: '/admin?action=users',
        ACTION: '/admin'
      },
      VEHICLES: {
        LIST: '/vehicles',
        CREATE: '/vehicles',
        UPDATE: '/vehicles',
        DELETE: '/vehicles'
      },
      PERMITS: {
        LIST: '/permits',
        APPLY: '/permits/apply',
        RENEW: '/permits/renew',
        DECISION: '/permits/decision',
        REVOKE: '/permits/revoke'
      },
      ADMIN: {
        BASE: '/admin',
        RULES: '/admin?action=rules',
        AUDIT_LOGS: '/admin?action=auditlogs',
        USERS: '/admin?action=users'
      }
    }
  };

  window.APP_CONFIG = Object.freeze(APP_CONFIG);
})(window);
