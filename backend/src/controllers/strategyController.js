
import pool from '../config/database.js';

// ==========================================
// CREATE STRATEGY
// ==========================================
export const createStrategy = async (req, res, next) => {
    const { name, description } = req.body;

    try {
        const result = await pool.query(
            `INSERT INTO trading_strategies
            (user_id, name, description)
            VALUES ($1, $2, $3)
            RETURNING *`,
            [req.user.id, name.trim(), description || null]
        );

        return res.status(201).json({
            success: true,
            message: 'Strategy created successfully',
            strategy: result.rows[0]
        });

    } catch (error) {
        if (error.code === '23505') {
            return res.status(409).json({
                success: false,
                message: 'This strategy already exists'
            });
        }

        next(error);
    }
};


// ==========================================
// GET ALL STRATEGIES
// ==========================================
export const getStrategy = async (req, res, next) => {
    try {
        const result = await pool.query(
            `SELECT *
             FROM trading_strategies
             WHERE user_id = $1
             ORDER BY created_at DESC`,
            [req.user.id]
        );


        return res.status(200).json({
            success: true,
            count: result.rows.length,
            strategies: result.rows
        });

    } catch (error) {
        next(error);
    }
};


// ==========================================
// UPDATE STRATEGY
// ==========================================
export const updateStrategy = async (req, res, next) => {
    const { name, description } = req.body;

    try {
        const result = await pool.query(
            `UPDATE trading_strategies
             SET name = $1,
                 description = $2,
                 updated_at = NOW()
             WHERE id = $3 AND user_id = $4
             RETURNING *`,
            [
                name.trim(),
                description || null,
                req.params.id,
                req.user.id
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Strategy not found'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Strategy updated successfully',
            strategy: result.rows[0]
        });

    } catch (error) {
        if (error.code === '23505') {
            return res.status(409).json({
                success: false,
                message: 'This strategy already exists'
            });
        }

        next(error);
    }
};


// ==========================================
// DELETE STRATEGY
// ==========================================
export const deleteStrategy = async (req, res, next) => {
    try {
        const result = await pool.query(
            `DELETE FROM trading_strategies
             WHERE id = $1 AND user_id = $2
             RETURNING id`,
            [req.params.id, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Strategy not found'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Strategy deleted successfully'
        });

    } catch (error) {
        next(error);
    }
};
