/**
 * ============================================================================
 * Vehicle Parking Permit Register - Authentication Pages (Modules 2 & 3)
 * Engine 2: Interface & Access (Frontend)
 * ============================================================================
 * Handles validation and UI interactions for register.html and login.html
 * following SRS FR 01, FR 02, Section 6.1, and Section 7.1.
 */

(function (window, document) {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    if (window.AppUI) {
      window.AppUI.initPasswordToggles();
    }
    initRegistrationForm();
    initLoginForm();
    initForgotPasswordForm();
    initDemoQuickFill();
  });

  function showAlert(containerId, message, variant) {
    const box = document.getElementById(containerId);
    if (!box) return;
    box.className = 'alert alert-' + (variant || 'danger') + ' d-flex align-items-start gap-2';
    box.innerHTML =
      '<i class="bi ' + (variant === 'success' ? 'bi-check-circle-fill' : 'bi-exclamation-triangle-fill') + ' mt-1"></i>' +
      '<div>' + window.AppUI.escapeHtml(message) + '</div>';
    box.classList.remove('d-none');
  }

  function hideAlert(containerId) {
    const box = document.getElementById(containerId);
    if (box) box.classList.add('d-none');
  }

  function initRegistrationForm() {
    const form = document.getElementById('registerForm');
    if (!form) return;

    const fullNameEl = document.getElementById('regFullName');
    const emailEl = document.getElementById('regEmail');
    const phoneEl = document.getElementById('regPhone');
    const passwordEl = document.getElementById('regPassword');
    const confirmPasswordEl = document.getElementById('regConfirmPassword');
    const termsEl = document.getElementById('regPrivacyCheck');
    const submitBtn = document.getElementById('regSubmitBtn');

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      hideAlert('registerAlert');
      window.Validation.clearFormValidation(form);

      let valid = true;

      if (!window.Validation.isRequired(fullNameEl.value) || fullNameEl.value.trim().length < 3) {
        window.Validation.setFieldError(fullNameEl, 'Please enter your full name (minimum 3 characters).');
        valid = false;
      } else {
        window.Validation.setFieldValid(fullNameEl);
      }

      if (!window.Validation.isValidEmail(emailEl.value)) {
        window.Validation.setFieldError(emailEl, 'Please enter a valid email address.');
        valid = false;
      } else {
        window.Validation.setFieldValid(emailEl);
      }

      if (!window.Validation.isValidPhone(phoneEl.value)) {
        window.Validation.setFieldError(phoneEl, 'Enter a valid 10 to 15 digit phone number.');
        valid = false;
      } else {
        window.Validation.setFieldValid(phoneEl);
      }

      if (!window.Validation.isValidPassword(passwordEl.value)) {
        window.Validation.setFieldError(passwordEl, 'Password must be at least 8 characters long.');
        valid = false;
      } else {
        window.Validation.setFieldValid(passwordEl);
      }

      if (!window.Validation.isRequired(confirmPasswordEl.value) || confirmPasswordEl.value !== passwordEl.value) {
        window.Validation.setFieldError(confirmPasswordEl, 'Passwords do not match.');
        valid = false;
      } else {
        window.Validation.setFieldValid(confirmPasswordEl);
      }

      if (termsEl && !termsEl.checked) {
        termsEl.classList.add('is-invalid');
        valid = false;
      }

      if (!valid) {
        showAlert('registerAlert', 'Please fix the highlighted validation errors before submitting.', 'danger');
        return;
      }

      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Creating Account...';

      try {
        const res = await window.API.auth.register({
          name: fullNameEl.value.trim(),
          email: window.Validation.normalizeEmail(emailEl.value),
          phone: phoneEl.value.trim(),
          password: passwordEl.value
        });

        showAlert(
          'registerAlert',
          (res.message || 'Account created!') + ' Redirecting to login page...',
          'success'
        );
        window.AppUI.showToast('Account Created', 'Your Driver account is ready. Please sign in.', 'success');
        form.reset();
        window.Validation.clearFormValidation(form);

        window.setTimeout(function () {
          window.location.href = 'login.html?registered=1';
        }, 1400);
      } catch (err) {
        showAlert('registerAlert', err.message || 'Registration failed.', 'danger');
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="bi bi-person-plus me-2"></i>Create Driver Account';
      }
    });
  }

  function initLoginForm() {
    const form = document.getElementById('loginForm');
    if (!form) return;

    const params = new URLSearchParams(window.location.search);
    if (params.get('registered') === '1') {
      showAlert('loginAlert', 'Registration successful! Sign in with your registered email and password.', 'success');
    }

    const emailEl = document.getElementById('loginEmail');
    const passwordEl = document.getElementById('loginPassword');
    const rememberEl = document.getElementById('loginRememberMe');
    const submitBtn = document.getElementById('loginSubmitBtn');

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      hideAlert('loginAlert');
      window.Validation.clearFormValidation(form);

      let valid = true;

      if (!window.Validation.isValidLoginIdentifier(emailEl.value)) {
        window.Validation.setFieldError(emailEl, 'Please enter your username or email (minimum 3 characters).');
        valid = false;
      } else {
        window.Validation.setFieldValid(emailEl);
      }

      if (!window.Validation.isRequired(passwordEl.value)) {
        window.Validation.setFieldError(passwordEl, 'Please enter your password.');
        valid = false;
      } else {
        window.Validation.setFieldValid(passwordEl);
      }

      if (!valid) {
        showAlert('loginAlert', 'Enter a valid username/email and password to sign in.', 'danger');
        return;
      }

      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Signing In...';

      try {
        const res = await window.API.auth.login({
          username: emailEl.value.trim(),
          email: emailEl.value.trim(),
          password: passwordEl.value,
          rememberMe: rememberEl ? rememberEl.checked : false
        });

        window.AppUI.setCurrentUser(res.user, rememberEl ? rememberEl.checked : false);
        showAlert('loginAlert', 'Welcome, ' + res.user.name + ' (' + res.user.role + '). Redirecting...', 'success');

        window.setTimeout(function () {
          window.location.href = window.AppUI.getDashboardPathForRole(res.user.role);
        }, 650);
      } catch (err) {
        showAlert('loginAlert', err.message || 'Login failed. Check your credentials.', 'danger');
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="bi bi-box-arrow-in-right me-2"></i>Sign In';
      }
    });
  }

  function initForgotPasswordForm() {
    const form = document.getElementById('forgotPasswordForm');
    if (!form) return;

    const emailEl = document.getElementById('forgotEmail');
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      hideAlert('forgotAlert');
      window.Validation.clearFormValidation(form);

      if (!window.Validation.isValidEmail(emailEl.value)) {
        window.Validation.setFieldError(emailEl, 'Enter a valid registered email address.');
        return;
      }
      window.Validation.setFieldValid(emailEl);

      try {
        const res = await window.API.auth.forgotPassword(emailEl.value);
        showAlert('forgotAlert', res.message, 'success');
        form.reset();
        window.Validation.clearFormValidation(form);
      } catch (err) {
        showAlert('forgotAlert', err.message || 'Unable to process recovery request.', 'danger');
      }
    });
  }

  function initDemoQuickFill() {
    const demoBox = document.getElementById('demoCredentialsBox');
    if (!demoBox || !window.APP_CONFIG) return;

    const isMock = Boolean(window.APP_CONFIG.USE_MOCK_DATA);
    const headingEl = document.getElementById('quickFillHeading');
    const badgeEl = document.getElementById('quickFillBadge');
    const buttonsEl = document.getElementById('quickFillButtons');

    if (!isMock && buttonsEl) {
      if (headingEl) headingEl.textContent = 'Java Backend Test Accounts';
      if (badgeEl) {
        badgeEl.textContent = 'Live API';
        badgeEl.className = 'badge bg-success-subtle text-success';
      }
      buttonsEl.innerHTML =
        '<button type="button" class="btn btn-outline-primary btn-sm" data-demo-email="student1" data-demo-pass="Student@123" data-demo-role="Driver">Driver (student1)</button>' +
        '<button type="button" class="btn btn-outline-primary btn-sm" data-demo-email="operator" data-demo-pass="Operator@123" data-demo-role="Parking Attendant">Attendant (operator)</button>' +
        '<button type="button" class="btn btn-outline-primary btn-sm" data-demo-email="admin" data-demo-pass="Admin@123" data-demo-role="Administrator">Admin (admin)</button>';
    }

    demoBox.classList.remove('d-none');
    demoBox.querySelectorAll('[data-demo-email]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const emailEl = document.getElementById('loginEmail');
        const passwordEl = document.getElementById('loginPassword');
        if (emailEl) emailEl.value = btn.getAttribute('data-demo-email');
        if (passwordEl) passwordEl.value = btn.getAttribute('data-demo-pass') || 'DemoPass@123';
        hideAlert('loginAlert');
        window.AppUI.showToast('Credentials Filled', 'Click "Sign In" to open the ' + btn.getAttribute('data-demo-role') + ' portal.', 'info');
      });
    });
  }
})(window, document);
