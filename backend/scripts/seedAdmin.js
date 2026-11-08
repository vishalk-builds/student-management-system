'use strict';

const path = require('path');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const db = require('../config/database');

dotenv.config({
    path: path.resolve(__dirname, '../../.env')
});

// Read username from command-line arguments
function getUsername() {
    const index = process.argv.indexOf('--username');

    if (index === -1 || !process.argv[index + 1]) {
        throw new Error(
            'Usage: node backend/scripts/seedAdmin.js --username <username>'
        );
    }

    return process.argv[index + 1].trim();
}

// Secure masked password input
function promptMasked(label) {
    return new Promise((resolve, reject) => {
        if (!process.stdin.isTTY) {
            return reject(new Error('Interactive terminal required.'));
        }

        process.stdout.write(label);

        let password = '';

        process.stdin.setRawMode(true);
        process.stdin.setEncoding('utf8');
        process.stdin.resume();

        function cleanup() {
            process.stdin.removeListener('data', onData);
            process.stdin.setRawMode(false);
            process.stdin.pause();
        }

        function onData(data) {
            for (const char of data) {
                if (char === '\u0003') {
                    cleanup();
                    process.stdout.write('\n');
                    reject(new Error('Operation cancelled.'));
                    return;
                }

                if (char === '\r' || char === '\n') {
                    cleanup();
                    process.stdout.write('\n');
                    resolve(password);
                    return;
                }

                if (char === '\u007f' || char === '\b') {
                    if (password.length > 0) {
                        password = password.slice(0, -1);
                        process.stdout.write('\b \b');
                    }
                    continue;
                }

                if (char >= ' ' && char !== '\u007f') {
                    password += char;
                    process.stdout.write('*');
                }
            }
        }

        process.stdin.on('data', onData);
    });
}

async function main() {
    const username = getUsername();

    if (!/^[a-zA-Z0-9_.-]{3,50}$/.test(username)) {
        throw new Error(
            'Username must be 3-50 characters and contain only letters, numbers, _, . or -.'
        );
    }

    const password = await promptMasked('Enter admin password: ');

    if (password.length < 8) {
        throw new Error('Password must contain at least 8 characters.');
    }

    const confirmation = await promptMasked('Confirm admin password: ');

    if (password !== confirmation) {
        throw new Error('Passwords do not match.');
    }

    // Hash password securely
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create only the admins table if it does not exist
    await db.execute(`
        CREATE TABLE IF NOT EXISTS admins (
            admin_id INT AUTO_INCREMENT PRIMARY KEY,
            username VARCHAR(50) NOT NULL UNIQUE,
            password VARCHAR(255) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // Check whether this admin username already exists
    const [rows] = await db.execute(
        'SELECT admin_id FROM admins WHERE username = ?',
        [username]
    );

    if (rows.length > 0) {
        await db.execute(
            'UPDATE admins SET password = ? WHERE username = ?',
            [hashedPassword, username]
        );

        console.log('Admin password updated successfully.');
    } else {
        await db.execute(
            'INSERT INTO admins (username, password) VALUES (?, ?)',
            [username, hashedPassword]
        );

        console.log('Admin account created successfully.');
    }

    console.log('Username:', username);
}

main()
    .catch((error) => {
        console.error('Admin setup failed:', error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        await db.end();
    });