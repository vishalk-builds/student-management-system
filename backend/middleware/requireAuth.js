/**
 * requireAuth middleware
 *
 * Protects any route it is applied to.
 * Returns 401 JSON if the request carries no valid server-side session.
 * Never redirects — callers (script.js, analytics.js) handle 401 themselves.
 */

'use strict';

function requireAuth(req, res, next) {
    if (req.session && req.session.adminId) {
        return next();
    }

    return res.status(401).json({
        authenticated: false,
        message: 'Authentication required. Please log in.'
    });
}

module.exports = requireAuth;
