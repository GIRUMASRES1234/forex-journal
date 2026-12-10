
import pool from '../config/database.js';

// Check backend and database status
export const getHealth = async (req, res, next) => {
    try {
        const result = await pool.query(
            'SELECT NOW() AS current_time, current_database() AS database_name'
        );

        return res.status(200).json({
            success: true,
            message: 'Forex Journal API is running successfully.',
            server: 'online',
            database: 'connected',
            databaseName: result.rows[0].database_name,
            databaseTime: result.rows[0].current_time
        });

    } catch (error) {
        next(error);
    }
};
