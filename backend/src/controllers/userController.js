
import pool from '../config/database.js';

export const getProfile = async (req, res, next) => {
    try {
        const result = await pool.query(
            `SELECT
                u.id,
                u.full_name,
                u.email,
                u.created_at,
                s.account_currency,
                s.theme,
                s.notifications_enabled
             FROM users u
             LEFT JOIN user_settings s
                ON u.id = s.user_id
             WHERE u.id = $1`,
            [req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'User account not found.'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Profile retrieved successfully.',
            user: result.rows[0]
        });

    } catch (error) {
        next(error);
    }
};
