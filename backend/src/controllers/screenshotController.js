
import pool from '../config/database.js';
import fs from 'fs/promises';
import path from 'path';

const uploadDirectory = path.resolve(
    process.cwd(),
    'uploads',
    'trade-screenshots'
);

// ==========================================
// UPLOAD TRADE SCREENSHOTS
// ==========================================

export const uploadTradeScreenshots = async (req, res, next) => {
    try {
        // Check whether the trade belongs to the authenticated user
        const trade = await pool.query(
            'SELECT id FROM trades WHERE id = $1 AND user_id = $2',
            [req.params.id, req.user.id]
        );

        if (trade.rows.length === 0) {
            await Promise.all(
                (req.files || []).map(file =>
                    fs.unlink(file.path).catch(() => {})
                )
            );

            return res.status(404).json({
                success: false,
                message: 'Trade not found'
            });
        }

        // Check whether files were uploaded
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Please upload at least one screenshot'
            });
        }

        const client = await pool.connect();

        try {
            await client.query('BEGIN');

            const screenshots = [];

            for (const file of req.files) {
                const relativePath = path.posix.join(
                    'trade-screenshots',
                    file.filename
                );

                const result = await client.query(
                    `INSERT INTO trade_screenshots
                    (
                        trade_id,
                        file_path,
                        original_filename,
                        mime_type,
                        file_size_bytes
                    )
                    VALUES ($1, $2, $3, $4, $5)
                    RETURNING *`,
                    [
                        req.params.id,
                        relativePath,
                        file.originalname,
                        file.mimetype,
                        file.size
                    ]
                );

                screenshots.push(result.rows[0]);
            }

            await client.query('COMMIT');

            return res.status(201).json({
                success: true,
                message: 'Screenshots uploaded successfully',
                screenshots
            });

        } catch (error) {
            await client.query('ROLLBACK');
            throw error;

        } finally {
            client.release();
        }

    } catch (error) {
        // Remove uploaded files if the database operation fails
        await Promise.all(
            (req.files || []).map(file =>
                fs.unlink(file.path).catch(() => {})
            )
        );

        next(error);
    }
};

// ==========================================
// GET TRADE SCREENSHOTS
// ==========================================

export const getTradeScreenshots = async (req, res, next) => {
    try {
        const result = await pool.query(
            `SELECT ss.*
             FROM trade_screenshots ss
             JOIN trades t ON t.id = ss.trade_id
             WHERE ss.trade_id = $1
             AND t.user_id = $2
             ORDER BY ss.uploaded_at DESC`,
            [req.params.id, req.user.id]
        );

        return res.status(200).json({
            success: true,
            screenshots: result.rows
        });

    } catch (error) {
        next(error);
    }
};

// ==========================================
// DELETE SCREENSHOT
// ==========================================

export const deleteScreenshot = async (req, res, next) => {
    try {
        const result = await pool.query(
            `DELETE FROM trade_screenshots ss
             USING trades t
             WHERE ss.trade_id = t.id
             AND ss.id = $1
             AND t.user_id = $2
             RETURNING ss.file_path`,
            [req.params.id, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Screenshot not found'
            });
        }

        const filePath = path.resolve(
            uploadDirectory,
            path.basename(result.rows[0].file_path)
        );

        await fs.unlink(filePath).catch(() => {});

        return res.status(200).json({
            success: true,
            message: 'Screenshot deleted successfully'
        });

    } catch (error) {
        next(error);
    }
};
