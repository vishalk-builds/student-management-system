/**
 * Auth routes
 *
 * POST /api/auth/login   — validate credentials, create session
 * POST /api/auth/logout  — destroy session
 * GET  /api/auth/status  — returns 200 if authenticated, 401 if not
 */

'use strict';

const express  = require('express');
const bcrypt   = require('bcryptjs');
const db       = require('../config/database');
const router   = express.Router();

// ── POST /api/auth/login ─────────────────────────────────────
router.post('/login', async (req, res) => {
    const { username, password } = req.body;

    // Basic input presence check
    if (!username || !password) {
        return res.status(400).json({ message: 'Username and password are required.' });
    }

    try {
        const [rows] = await db.query(
            'SELECT admin_id, username, password FROM admins WHERE username = ? LIMIT 1',
            [username.trim()]
        );

        if (rows.length === 0) {
            // Use the same message as wrong password to avoid username enumeration
            return res.status(401).json({ message: 'Invalid username or password.' });
        }

        const admin = rows[0];
        const match = await bcrypt.compare(password, admin.password);

        if (!match) {
            return res.status(401).json({ message: 'Invalid username or password.' });
        }

        // Regenerate session ID on login to prevent session fixation
        req.session.regenerate((err) => {
            if (err) {
                console.error('Session regenerate error:', err);
                return res.status(500).json({ message: 'Login failed. Please try again.' });
            }

            req.session.adminId  = admin.admin_id;
            req.session.username = admin.username;

            req.session.save((saveErr) => {
                if (saveErr) {
                    console.error('Session save error:', saveErr);
                    return res.status(500).json({ message: 'Login failed. Please try again.' });
                }

                return res.json({
                    authenticated: true,
                    username: admin.username
                });
            });
        });

    } catch (error) {
        console.error('Login error:', error);
        return res.status(500).json({ message: 'Server error during login.' });
    }
});

// ── POST /api/auth/logout ────────────────────────────────────
router.post('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error('Session destroy error:', err);
            return res.status(500).json({ message: 'Logout failed.' });
        }

        // Clear the session cookie on the client
        res.clearCookie('studenthub.sid');
        return res.json({ message: 'Logged out successfully.' });
    });
});

// ── GET /api/auth/status ─────────────────────────────────────
router.get('/status', (req, res) => {
    if (req.session && req.session.adminId) {
        return res.json({
            authenticated: true,
            username: req.session.username
        });
    }

    return res.status(401).json({
        authenticated: false,
        message: 'Not authenticated.'
    });
});

module.exports = router;
