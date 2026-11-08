/**
 * StudentHub — Login Page Logic
 *
 * Responsibilities:
 *  1. On load: call GET /api/auth/status — if already authenticated,
 *     skip the login page and go straight to dashboard.html.
 *  2. On form submit: POST /api/auth/login with credentials.
 *     - Success → redirect to dashboard.html.
 *     - 401     → show "Invalid username or password."
 *     - Other   → show generic server error message.
 *  3. Password show/hide toggle.
 *
 * Uses fetch with credentials:'same-origin' so the session cookie
 * is sent on every request. No passwords are stored or logged.
 */

'use strict';

// ── DOM references ────────────────────────────────────────────
var form       = document.getElementById('loginForm');
var usernameEl = document.getElementById('username');
var passwordEl = document.getElementById('password');
var submitBtn  = document.getElementById('loginBtn');
var alertBox   = document.getElementById('loginAlert');
var toggleBtn  = document.getElementById('togglePassword');

// ── On page load: skip login if session is already valid ──────
(function checkExistingSession() {
    fetch('/api/auth/status', {
        method:      'GET',
        credentials: 'same-origin'
    })
    .then(function (res) {
        if (res.ok) {
            // Already authenticated — go to dashboard
            window.location.replace('dashboard.html');
        }
        // 401 = not authenticated — stay on login page, no action needed
    })
    .catch(function () {
        // Server unreachable — stay on login page silently
    });
}());

// ── Password show / hide toggle ───────────────────────────────
if (toggleBtn) {
    toggleBtn.addEventListener('click', function () {
        var isText = passwordEl.type === 'text';
        passwordEl.type        = isText ? 'password' : 'text';
        toggleBtn.textContent  = isText ? '👁️' : '🙈';
        toggleBtn.setAttribute('aria-label', isText ? 'Show password' : 'Hide password');
    });
}

// ── Login form submit ─────────────────────────────────────────
form.addEventListener('submit', function (e) {
    e.preventDefault();

    var username = usernameEl.value.trim();
    var password = passwordEl.value;

    if (!username || !password) {
        showAlert('error', '⚠️ Please enter your username and password.');
        return;
    }

    setLoading(true);
    hideAlert();

    fetch('/api/auth/login', {
        method:      'POST',
        credentials: 'same-origin',
        headers:     { 'Content-Type': 'application/json' },
        body:        JSON.stringify({ username: username, password: password })
    })
    .then(function (res) {
        return res.json().then(function (data) {
            return { status: res.status, data: data };
        });
    })
    .then(function (result) {
        setLoading(false);

        if (result.status === 200 && result.data.authenticated) {
            // Show brief success feedback then redirect
            showAlert('success', '✔ Login successful. Redirecting…');
            setTimeout(function () {
                window.location.replace('dashboard.html');
            }, 600);
            return;
        }

        if (result.status === 401) {
            showAlert('error', '⚠️ Invalid username or password.');
            passwordEl.value = '';
            passwordEl.focus();
            return;
        }

        if (result.status === 400) {
            showAlert('error', '⚠️ ' + (result.data.message || 'Please fill in all fields.'));
            return;
        }

        // Any other error (500 etc.)
        showAlert('error', '⚠️ Server error. Please try again shortly.');
    })
    .catch(function () {
        setLoading(false);
        showAlert('error', '⚠️ Could not reach the server. Make sure the backend is running.');
    });
});

// ── Helpers ───────────────────────────────────────────────────
function setLoading(on) {
    submitBtn.disabled = on;
    submitBtn.classList.toggle('loading', on);
}

function showAlert(type, message) {
    alertBox.className  = 'login-alert ' + type;
    alertBox.textContent = message;
}

function hideAlert() {
    alertBox.className  = 'login-alert';
    alertBox.textContent = '';
}
