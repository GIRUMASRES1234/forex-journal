
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool from '../config/database.js';

// Generate JWT access token
const generateToken = (userId) => {
    return jwt.sign(
        { sub: userId },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
    );
};

// ==================================
// REGISTER USER
// ==================================

export const register = async (req, res, next) => {
    const { fullName, email, password } = req.body;

    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const normalizedEmail = email.toLowerCase();

        // Check whether email already exists
        const existingUser = await client.query(
            'SELECT id FROM users WHERE email = $1',
            [normalizedEmail]
        );

        if (existingUser.rows.length > 0) {
            await client.query('ROLLBACK');

            return res.status(409).json({
                success: false,
                message: 'An account with this email already exists.'
            });
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 12);

        // Create user
        const userResult = await client.query(
            `INSERT INTO users (full_name, email, password_hash)
             VALUES ($1, $2, $3)
             RETURNING id, full_name, email, created_at`,
            [fullName.trim(), normalizedEmail, passwordHash]
        );

        const user = userResult.rows[0];

        // Create default user settings
        await client.query(
            'INSERT INTO user_settings (user_id) VALUES ($1)',
            [user.id]
        );

        await client.query('COMMIT');

        const token = generateToken(user.id);

        return res.status(201).json({
            success: true,
            message: 'Account created successfully.',
            token,
            user
        });

    } catch (error) {
        await client.query('ROLLBACK');

        // Handle duplicate email race condition
        if (error.code === '23505') {
            return res.status(409).json({
                success: false,
                message: 'An account with this email already exists.'
            });
        }

        next(error);

    } finally {
        client.release();
    }
};

// ==================================
// LOGIN USER
// ==================================

export const login = async (req, res, next) => {
    const { email, password } = req.body;

    try {
        const result = await pool.query(
            `SELECT id, full_name, email, password_hash
             FROM users
             WHERE email = $1`,
            [email.toLowerCase()]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password.'
            });
        }

        const user = result.rows[0];

        // Verify password
        const passwordMatch = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordMatch) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password.'
            });
        }

        const token = generateToken(user.id);

        return res.status(200).json({
            success: true,
            message: 'Login successful.',
            token,
            user: {
                id: user.id,
                full_name: user.full_name,
                email: user.email
            }
        });

    } catch (error) {
        next(error);
    }
};
