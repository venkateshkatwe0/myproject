/**
 * ============================================================================
 * Vehicle Parking Permit Register - Client-Side Validation & Normalization
 * Engine 2: Interface & Access (Frontend)
 * ============================================================================
 * Implements SRS validation & data quality rules (FR 01, FR 04, BR 03, 7.1).
 */

(function (window) {
  'use strict';

  const Validation = {
    // SRS Section 7.1: Normalize before uniqueness checks
    normalizeEmail: function (email) {
      return String(email || '').trim().toLowerCase();
    },

    normalizeRegNo: function (regNo) {
      return String(regNo || '')
        .toUpperCase()
        .replace(/[\s-]+/g, '')
        .trim();
    },

    normalizeCode: function (code) {
      return String(code || '').trim().toUpperCase();
    },

    isRequired: function (value) {
      return String(value || '').trim().length > 0;
    },

    isValidEmail: function (email) {
      const normalized = this.normalizeEmail(email);
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalized);
    },

    isValidLoginIdentifier: function (value) {
      const trimmed = String(value || '').trim();
      return trimmed.length >= 3;
    },

    // Accepts 10-digit mobile or +91 / international 10-15 digits
    isValidPhone: function (phone) {
      const digits = String(phone || '').replace(/[\s()-]/g, '');
      return /^\+?\d{10,15}$/.test(digits);
    },

    isValidPassword: function (password) {
      return typeof password === 'string' && password.length >= 8;
    },

    // Supports Indian plates (e.g. KA25AB1234, KA-25-AB-1234) and general campus formats
    isValidVehicleRegNo: function (regNo) {
      const clean = this.normalizeRegNo(regNo);
      return /^[A-Z]{2}\d{1,2}[A-Z]{1,3}\d{3,4}$/.test(clean) || /^[A-Z0-9]{5,15}$/.test(clean);
    },

    // SRS BR 03: Departure must occur after arrival
    isValidDateWindow: function (startStr, endStr) {
      if (!startStr || !endStr) return false;
      const start = new Date(startStr);
      const end = new Date(endStr);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return false;
      return end.getTime() > start.getTime();
    },

    isValidSlotCode: function (code) {
      const clean = this.normalizeCode(code);
      return /^[A-Z0-9]+-[A-Z0-9]+$/.test(clean) || /^[A-Z0-9]{2,12}$/.test(clean);
    },

    // Bootstrap 5 UI feedback helpers
    setFieldError: function (inputEl, message) {
      if (!inputEl) return;
      inputEl.classList.remove('is-valid');
      inputEl.classList.add('is-invalid');
      const feedback = inputEl.parentElement.querySelector('.invalid-feedback') ||
        (inputEl.closest('.mb-3, .col-md-6, .col-12') &&
          inputEl.closest('.mb-3, .col-md-6, .col-12').querySelector('.invalid-feedback'));
      if (feedback && message) {
        feedback.textContent = message;
      }
    },

    setFieldValid: function (inputEl) {
      if (!inputEl) return;
      inputEl.classList.remove('is-invalid');
      inputEl.classList.add('is-valid');
    },

    clearFormValidation: function (formEl) {
      if (!formEl) return;
      formEl.querySelectorAll('.is-invalid, .is-valid').forEach(function (el) {
        el.classList.remove('is-invalid', 'is-valid');
      });
    }
  };

  window.Validation = Validation;
})(window);
