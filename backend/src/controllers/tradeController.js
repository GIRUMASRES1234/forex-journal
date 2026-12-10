
import pool from '../config/database.js';

const tradeFields = `
    instrument_id,
    strategy_id,
    direction,
    timeframe,
    trading_session,
    entry_price,
    exit_price,
    stop_loss,
    take_profit,
    lot_size,
    risk_amount,
    risk_calculation_mode,
    conversion_rate_to_account,
    conversion_rate_timestamp,
    account_currency,
    result,
    profit_loss,
    trade_date,
    closed_at,
    notes
`;

const getTradeValues = (data) => [
    data.instrumentId,
    data.strategyId || null,
    data.direction,
    data.timeframe,
    data.tradingSession || null,
    data.entryPrice,
    data.exitPrice ?? null,
    data.stopLoss ?? null,
    data.takeProfit ?? null,
    data.lotSize,
    data.riskAmount ?? null,
    data.riskCalculationMode || 'RISK_FIRST',
    data.conversionRateToAccount || 1,
    data.conversionRateTimestamp || null,
    data.accountCurrency,
    data.result || 'OPEN',
    data.profitLoss ?? null,
    data.tradeDate,
    data.result && data.result !== 'OPEN' ? new Date() : null,
    data.notes || null
];

const validateTradeBusinessRules = (data) => {
    const entry = Number(data.entryPrice);
    const stop = data.stopLoss == null ? null : Number(data.stopLoss);
    const target = data.takeProfit == null ? null : Number(data.takeProfit);

    if (
        stop !== null &&
        ((data.direction === 'BUY' && stop >= entry) ||
         (data.direction === 'SELL' && stop <= entry))
    ) {
        return 'Stop loss is invalid for this trade direction.';
    }

    if (
        target !== null &&
        ((data.direction === 'BUY' && target <= entry) ||
         (data.direction === 'SELL' && target >= entry))
    ) {
        return 'Take profit is invalid for this trade direction.';
    }

    const result = data.result || 'OPEN';

    if (result === 'OPEN') {
        if (data.exitPrice != null || data.profitLoss != null) {
            return 'Open trades cannot have exit price or profit/loss.';
        }
    } else {
        if (data.exitPrice == null || data.profitLoss == null) {
            return 'Closed trades require exit price and profit/loss.';
        }

        const pnl = Number(data.profitLoss);

        if (
            (result === 'WIN' && pnl <= 0) ||
            (result === 'LOSS' && pnl >= 0) ||
            (result === 'BREAK_EVEN' && pnl !== 0)
        ) {
            return 'Profit/loss does not match the selected trade result.';
        }
    }

    return null;
};

// ======================================
// CREATE TRADE
// ======================================

export const createTrade = async (req, res, next) => {
    const data = req.body;
    const userId = req.user.id;

    const validationError = validateTradeBusinessRules(data);

    if (validationError) {
        return res.status(400).json({
            success: false,
            message: validationError
        });
    }

    try {
        const values = getTradeValues(data);

        const placeholders = values
            .map((_, index) => `$${index + 2}`)
            .join(', ');

        const result = await pool.query(
            `INSERT INTO trades (user_id, ${tradeFields})
             VALUES ($1, ${placeholders})
             RETURNING *`,
            [userId, ...values]
        );

        return res.status(201).json({
            success: true,
            message: 'Trade created successfully.',
            trade: result.rows[0]
        });

    } catch (error) {
        next(error);
    }
};

// ======================================
// GET ALL TRADES
// ======================================

export const getTrades = async (req, res, next) => {
    try {
        const {
            result: tradeResult,
            instrumentId,
            dateFrom,
            dateTo,
            page = 1,
            limit = 20
        } = req.query;

        const conditions = ['t.user_id = $1'];
        const values = [req.user.id];

        const addFilter = (condition, value) => {
            values.push(value);
            conditions.push(condition.replace('?', `$${values.length}`));
        };

        if (tradeResult) {
            addFilter('t.result = ?', tradeResult);
        }

        if (instrumentId) {
            addFilter('t.instrument_id = ?', instrumentId);
        }

        if (dateFrom) {
            addFilter('t.trade_date >= ?::date', dateFrom);
        }

        if (dateTo) {
            addFilter("t.trade_date < (?::date + INTERVAL '1 day')", dateTo);
        }

        const offset = (Number(page) - 1) * Number(limit);

        const countResult = await pool.query(
            `SELECT COUNT(*)::int AS total
             FROM trades t
             WHERE ${conditions.join(' AND ')}`,
            values
        );

        const paginationValues = [
            ...values,
            Number(limit),
            offset
        ];

        const result = await pool.query(
            `SELECT
                t.*,
                i.symbol,
                s.name AS strategy_name
             FROM trades t
             JOIN instruments i ON i.id = t.instrument_id
             LEFT JOIN trading_strategies s ON s.id = t.strategy_id
             WHERE ${conditions.join(' AND ')}
             ORDER BY t.trade_date DESC
             LIMIT $${values.length + 1}
             OFFSET $${values.length + 2}`,
            paginationValues
        );

        return res.status(200).json({
            success: true,
            message: 'Trades retrieved successfully.',
            pagination: {
                total: countResult.rows[0].total,
                page: Number(page),
                limit: Number(limit),
                totalPages: Math.ceil(
                    countResult.rows[0].total / Number(limit)
                )
            },
            trades: result.rows
        });

    } catch (error) {
        next(error);
    }
};

// ======================================
// GET SINGLE TRADE
// ======================================

export const getTradeById = async (req, res, next) => {
    try {
        const result = await pool.query(
            `SELECT
                t.*,
                i.symbol,
                s.name AS strategy_name
             FROM trades t
             JOIN instruments i ON i.id = t.instrument_id
             LEFT JOIN trading_strategies s ON s.id = t.strategy_id
             WHERE t.id = $1 AND t.user_id = $2`,
            [req.params.id, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Trade not found.'
            });
        }

        return res.status(200).json({
            success: true,
            trade: result.rows[0]
        });

    } catch (error) {
        next(error);
    }
};

// ======================================
// UPDATE TRADE
// ======================================

export const updateTrade = async (req, res, next) => {
    const data = req.body;

    const validationError = validateTradeBusinessRules(data);

    if (validationError) {
        return res.status(400).json({
            success: false,
            message: validationError
        });
    }

    try {
        const values = getTradeValues(data);

        const assignments = tradeFields
            .split(',')
            .map((field, index) => `${field.trim()} = $${index + 1}`)
            .join(', ');

        const result = await pool.query(
            `UPDATE trades
             SET ${assignments}, updated_at = NOW()
             WHERE id = $${values.length + 1}
             AND user_id = $${values.length + 2}
             RETURNING *`,
            [...values, req.params.id, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Trade not found.'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Trade updated successfully.',
            trade: result.rows[0]
        });

    } catch (error) {
        next(error);
    }
};

// ======================================
// DELETE TRADE
// ======================================

export const deleteTrade = async (req, res, next) => {
    try {
        const result = await pool.query(
            `DELETE FROM trades
             WHERE id = $1 AND user_id = $2
             RETURNING id`,
            [req.params.id, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Trade not found.'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Trade deleted successfully.'
        });

    } catch (error) {
        next(error);
    }
};
