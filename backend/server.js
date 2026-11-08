const express = require('express');
const path = require('path');
const session = require('express-session');
const MySQLStore = require('express-mysql-session')(session);
const db = require('./config/database');
const authRouter   = require('./routes/auth');
const requireAuth  = require('./middleware/requireAuth');

const app = express();
const PORT = 3000;

// ── Session store — uses the existing mysql2/promise pool ────
// express-mysql-session v3 accepts the pool as its second argument,
// so no second database connection is created.
const sessionStore = new MySQLStore({
    expiration:          86400000,   // 24 h in ms
    createDatabaseTable: true,       // auto-creates the sessions table
    schema: {
        tableName:   'sessions',
        columnNames: {
            session_id: 'session_id',
            expires:    'expires',
            data:       'data'
        }
    }
}, db);

// ── Session middleware ────────────────────────────────────────
// SESSION_SECRET is loaded from .env via database.js requiring dotenv first.
// secure: false is correct for local HTTP development;
// set to true (with HTTPS) before going to production.
app.use(session({
    key:               'studenthub.sid',
    secret:            process.env.SESSION_SECRET,
    store:             sessionStore,
    resave:            false,
    saveUninitialized: false,
    cookie: {
        httpOnly:  true,
        sameSite:  'strict',
        secure:    false,     // set to true in production (HTTPS)
        maxAge:    86400000   // 24 h in ms
    }
}));

// Middleware
app.use(express.json());

// ── Authentication routes (public — no requireAuth) ──────────
app.use('/api/auth', authRouter);

// Test MySQL connection
app.get('/test-db', async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT DATABASE() AS database_name'
        );

        res.json({
            message: 'MySQL connected successfully!',
            database: rows[0].database_name
        });
    } catch (error) {
        console.error('Database error:', error.message);

        res.status(500).json({
            message: 'Database connection failed'
        });
    }
});

// GET: Display all students
app.get('/api/students', requireAuth, async (req, res) => {
    try {
        const [students] = await db.query(
            'SELECT * FROM students ORDER BY student_id DESC'
        );

        res.json(students);
    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: 'Unable to fetch students'
        });
    }
});

// POST: Add a new student
app.post('/api/students', requireAuth, async (req, res) => {
    try {
        const {
            first_name,
            last_name,
            email,
            phone,
            department,
            year
        } = req.body;

        if (
            !first_name ||
            !last_name ||
            !email ||
            !phone ||
            !department ||
            !year
        ) {
            return res.status(400).json({
                message: 'Please fill in all fields'
            });
        }

        // ── Email format validation ───────────────────────────
        const EMAIL_RE = /^[a-zA-Z0-9]([a-zA-Z0-9._%+\-]*[a-zA-Z0-9])?@[a-zA-Z0-9]([a-zA-Z0-9\-]*[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9\-]*[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;
        const normalizedEmail = email.trim().toLowerCase();
        if (!EMAIL_RE.test(normalizedEmail)) {
            return res.status(400).json({
                message: 'Invalid email address. Please use a format like student@example.com'
            });
        }

        const sql = `
            INSERT INTO students
            (first_name, last_name, email, phone, department, year)
            VALUES (?, ?, ?, ?, ?, ?)
        `;

        const [result] = await db.query(sql, [
            first_name,
            last_name,
            normalizedEmail,
            phone,
            department,
            year
        ]);

        res.status(201).json({
            message: 'Student added successfully!',
            student_id: result.insertId
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: 'Unable to add student'
        });
    }
});

// PUT: Update a student
app.put('/api/students/:id', requireAuth, async (req, res) => {
    try {
        const studentId = parseInt(req.params.id, 10);

        if (isNaN(studentId)) {
            return res.status(400).json({
                message: 'Invalid student ID'
            });
        }

        const {
            first_name,
            last_name,
            email,
            phone,
            department,
            year
        } = req.body;

        if (
            !first_name ||
            !last_name ||
            !email ||
            !phone ||
            !department ||
            !year
        ) {
            return res.status(400).json({
                message: 'Please fill in all fields'
            });
        }

        // ── Email format validation ───────────────────────────
        const EMAIL_RE = /^[a-zA-Z0-9]([a-zA-Z0-9._%+\-]*[a-zA-Z0-9])?@[a-zA-Z0-9]([a-zA-Z0-9\-]*[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9\-]*[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;
        const normalizedEmail = email.trim().toLowerCase();
        if (!EMAIL_RE.test(normalizedEmail)) {
            return res.status(400).json({
                message: 'Invalid email address. Please use a format like student@example.com'
            });
        }

        const sql = `
            UPDATE students
            SET first_name = ?, last_name = ?, email = ?,
                phone = ?, department = ?, year = ?
            WHERE student_id = ?
        `;

        const [result] = await db.query(sql, [
            first_name,
            last_name,
            normalizedEmail,
            phone,
            department,
            year,
            studentId
        ]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: 'Student not found'
            });
        }

        res.json({
            message: 'Student updated successfully!'
        });

    } catch (error) {
        console.error('PUT /api/students/:id error:', error);

        res.status(500).json({
            message: 'Unable to update student'
        });
    }
});

// DELETE: Delete a student
app.delete('/api/students/:id', requireAuth, async (req, res) => {
    try {
        const studentId = parseInt(req.params.id, 10);

        if (isNaN(studentId)) {
            return res.status(400).json({
                message: 'Invalid student ID'
            });
        }

        const [result] = await db.query(
            'DELETE FROM students WHERE student_id = ?',
            [studentId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: 'Student not found'
            });
        }

        res.json({
            message: 'Student deleted successfully!'
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: 'Unable to delete student'
        });
    }
});

// GET: Dashboard statistics
app.get('/api/stats', requireAuth, async (req, res) => {
    try {
        const sql = `
            SELECT
                COUNT(*)                           AS total_students,
                SUM(UPPER(department) = 'CSE')     AS cse_students,
                SUM(UPPER(department) != 'CSE')    AS other_students,
                SUM(year = 4)                      AS final_year_students
            FROM students
        `;

        const [rows] = await db.query(sql);

        res.json({
            total_students:      Number(rows[0].total_students),
            cse_students:        Number(rows[0].cse_students),
            other_students:      Number(rows[0].other_students),
            final_year_students: Number(rows[0].final_year_students)
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: 'Unable to fetch statistics'
        });
    }
});

// Global error handler — catches anything Express 5 forwards via next(err)
// This guarantees JSON is returned even for unhandled async errors
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);

    res.status(500).json({
        message: err.message || 'Internal server error'
    });
});

// Serve frontend files (after API routes so API takes priority)
app.use(express.static(path.join(__dirname, '../frontend')));

// Start server
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
