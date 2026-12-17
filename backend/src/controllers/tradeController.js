
import pool from '../config/database.js';

import {
    calculateLotSize,
    calculateRiskAmount,
    calculateRiskRewardRatio,
    calculateProfitLoss
} from '../services/riskCalculationService.js';

// ======================================
// HELPERS
// ======================================

const normalizeResult = (result) => {
    return result === 'BREAKEVEN' ? 'BREAK_EVEN' : result;
};

const getInstrument = async (instrumentId, client = pool) => {
    const result = await client.query(
        `SELECT
            id,
            symbol,
            base_currency,
            quote_currency,
            instrument_type,
            contract_size,
            tick_size,
            tick_value_quote_per_lot,
            price_precision,
            volume_step,
            min_volume,
            max_volume
         FROM instruments
         WHERE id = $1 AND is_active = TRUE`,
        [instrumentId]
    );

    if (result.rows.length === 0) {
        throw new Error('Instrument not found or inactive.');
    }

    return result.rows[0];
};

const validateTradeBasics = (data) => {
    if (!data.instrumentId) {
        return 'Instrument is required.';
    }

    if (!['BUY', 'SELL'].includes(data.direction)) {
        return 'Direction must be BUY or SELL.';
    }

    if (!data.timeframe) {
        return 'Timeframe is required.';
    }

    if (!data.accountCurrency) {
        return 'Account currency is required.';
    }

    if (
        data.entryPrice == null ||
        !Number.isFinite(Number(data.entryPrice)) ||
        Number(data.entryPrice) <= 0
    ) {
        return 'Entry price must be a positive number.';
    }

    if (!data.tradeDate || !Number.isFinite(Date.parse(data.tradeDate))) {
        return 'A valid trade date is required.';
    }

    if (data.stopLoss == null) {
        return 'Stop loss is required for risk calculation.';
    }

    return null;
};

// Calculate lot size / risk amount / risk-reward ratio.
// This helper is shared by CREATE and UPDATE.
const calculateTradeValues = (data, instrument) => {
    const mode = data.riskCalculationMode || 'RISK_FIRST';

    if (!['RISK_FIRST', 'LOT_FIRST'].includes(mode)) {
        throw new Error('Risk calculation mode must be RISK_FIRST or LOT_FIRST.');
    }

    const accountCurrency = data.accountCurrency.toUpperCase();
    const quoteCurrency = instrument.quote_currency.toUpperCase();

    const conversionRate = Number(
        data.conversionRateToAccount ?? 1
    );

    if (
        !Number.isFinite(conversionRate) ||
        conversionRate <= 0
    ) {
        throw new Error('Conversion rate must be a positive number.');
    }

    if (
        accountCurrency !== quoteCurrency &&
        data.conversionRateToAccount == null
    ) {
        throw new Error(
            `Conversion rate from ${quoteCurrency} to ${accountCurrency} is required.`
        );
    }

    const calculationInputs = {
        entryPrice: data.entryPrice,
        stopLoss: data.stopLoss,
        direction: data.direction,
        instrument,
        accountCurrency,
        conversionRateToAccount: conversionRate
    };

    let lotSize;
    let riskAmount;

    if (mode === 'RISK_FIRST') {
        if (data.riskAmount == null) {
            throw new Error('Risk amount is required for RISK_FIRST mode.');
        }

        const calculation = calculateLotSize({
            ...calculationInputs,
            riskAmount: data.riskAmount
        });

        lotSize = calculation.lotSize;

        // Save the actual risk after volume-step rounding.
        riskAmount = calculation.actualRisk;
    } else {
        if (data.lotSize == null) {
            throw new Error('Lot size is required for LOT_FIRST mode.');
        }

        const calculation = calculateRiskAmount({
            ...calculationInputs,
            lotSize: data.lotSize
        });

        lotSize = calculation.lotSize;
        riskAmount = calculation.riskAmount;
    }

    let riskRewardRatio = null;

    if (data.takeProfit != null) {
        const ratio = calculateRiskRewardRatio({
            entryPrice: data.entryPrice,
            stopLoss: data.stopLoss,
            takeProfit: data.takeProfit,
            direction: data.direction
        });

        riskRewardRatio = ratio.rewardRiskRatio;
    }

    return {
        lotSize,
        riskAmount,
        riskRewardRatio,
        riskCalculationMode: mode,
        conversionRate,
        conversionRateTimestamp:
            accountCurrency !== quoteCurrency
                ? (data.conversionRateTimestamp || new Date())
                : null
    };
};

// ======================================
// CREATE TRADE
// ======================================

export const createTrade = async (req, res, next) => {
    const data = req.body;

    const validationError = validateTradeBasics(data);

    if (validationError) {
        return res.status(400).json({
            success: false,
            message: validationError
        });
    }

    try {
        const instrument = await getInstrument(data.instrumentId);

        const calculated = calculateTradeValues(data, instrument);

        const result = await pool.query(
            `INSERT INTO trades (
                user_id,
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
                risk_reward_ratio,
                risk_calculation_mode,
                conversion_rate_to_account,
                conversion_rate_timestamp,
                account_currency,
                result,
                profit_loss,
                trade_date,
                closed_at,
                notes
            )
            VALUES (
                $1, $2, $3, $4, $5, $6, $7,
                NULL, $8, $9, $10, $11, $12, $13,
                $14, $15, $16, 'OPEN', NULL, $17, NULL, $18
            )
            RETURNING *`,
            [
                req.user.id,
                data.instrumentId,
                data.strategyId || null,
                data.direction,
                data.timeframe,
                data.tradingSession || null,
                data.entryPrice,
                data.stopLoss,
                data.takeProfit ?? null,
                calculated.lotSize,
                calculated.riskAmount,
                calculated.riskRewardRatio,
                calculated.riskCalculationMode,
                calculated.conversionRate,
                calculated.conversionRateTimestamp,
                data.accountCurrency.toUpperCase(),
                data.tradeDate,
                data.notes || null
            ]
        );

        return res.status(201).json({
            success: true,
            message: 'Trade created successfully.',
            calculations: {
                lotSize: calculated.lotSize,
                riskAmount: calculated.riskAmount,
                riskRewardRatio: calculated.riskRewardRatio,
                riskCalculationMode: calculated.riskCalculationMode
            },
            trade: result.rows[0]
        });
    } catch (error) {
        if (
            error.message.includes('required') ||
            error.message.includes('must be') ||
            error.message.includes('Invalid') ||
            error.message.includes('below') ||
            error.message.includes('exceeds') ||
            error.message.includes('outside') ||
            error.message.includes('wrong side') ||
            error.message.includes('Instrument not found')
        ) {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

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
            dateTo
        } = req.query;

        const page = Number(req.query.page || 1);
        const limit = Number(req.query.limit || 20);

        if (
            !Number.isInteger(page) ||
            !Number.isInteger(limit) ||
            page < 1 ||
            limit < 1 ||
            limit > 100
        ) {
            return res.status(400).json({
                success: false,
                message: 'Invalid pagination values.'
            });
        }

        const conditions = ['t.user_id = $1'];
        const values = [req.user.id];

        const addFilter = (condition, value) => {
            values.push(value);
            conditions.push(
                condition.replace('?', `$${values.length}`)
            );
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
            addFilter(
                "t.trade_date < (?::date + INTERVAL '1 day')",
                dateTo
            );
        }

        const whereClause = conditions.join(' AND ');

        const countResult = await pool.query(
            `SELECT COUNT(*)::int AS total
             FROM trades t
             WHERE ${whereClause}`,
            values
        );

        const total = countResult.rows[0].total;
        const offset = (page - 1) * limit;

        const result = await pool.query(
            `SELECT
                t.*,
                i.symbol,
                s.name AS strategy_name
             FROM trades t
             JOIN instruments i ON i.id = t.instrument_id
             LEFT JOIN trading_strategies s ON s.id = t.strategy_id
             WHERE ${whereClause}
             ORDER BY t.trade_date DESC
             LIMIT $${values.length + 1}
             OFFSET $${values.length + 2}`,
            [...values, limit, offset]
        );

        return res.status(200).json({
            success: true,
            message: 'Trades retrieved successfully.',
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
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
// UPDATE OPEN TRADE
// ======================================

export const updateTrade = async (req, res, next) => {
    const data = req.body;

    const validationError = validateTradeBasics(data);

    if (validationError) {
        return res.status(400).json({
            success: false,
            message: validationError
        });
    }

    try {
        const instrument = await getInstrument(data.instrumentId);
        const calculated = calculateTradeValues(data, instrument);

        const result = await pool.query(
            `UPDATE trades
             SET
                instrument_id = $1,
                strategy_id = $2,
                direction = $3,
                timeframe = $4,
                trading_session = $5,
                entry_price = $6,
                stop_loss = $7,
                take_profit = $8,
                lot_size = $9,
                risk_amount = $10,
                risk_reward_ratio = $11,
                risk_calculation_mode = $12,
                conversion_rate_to_account = $13,
                conversion_rate_timestamp = $14,
                account_currency = $15,
                trade_date = $16,
                notes = $17,
                updated_at = NOW()
             WHERE id = $18
               AND user_id = $19
               AND result = 'OPEN'
             RETURNING *`,
            [
                data.instrumentId,
                data.strategyId || null,
                data.direction,
                data.timeframe,
                data.tradingSession || null,
                data.entryPrice,
                data.stopLoss,
                data.takeProfit ?? null,
                calculated.lotSize,
                calculated.riskAmount,
                calculated.riskRewardRatio,
                calculated.riskCalculationMode,
                calculated.conversionRate,
                calculated.conversionRateTimestamp,
                data.accountCurrency.toUpperCase(),
                data.tradeDate,
                data.notes || null,
                req.params.id,
                req.user.id
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Open trade not found. Closed trades cannot be updated.'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Trade updated successfully.',
            calculations: {
                lotSize: calculated.lotSize,
                riskAmount: calculated.riskAmount,
                riskRewardRatio: calculated.riskRewardRatio
            },
            trade: result.rows[0]
        });
    } catch (error) {
        if (
            error.message.includes('required') ||
            error.message.includes('must be') ||
            error.message.includes('Invalid') ||
            error.message.includes('below') ||
            error.message.includes('exceeds') ||
            error.message.includes('outside') ||
            error.message.includes('wrong side') ||
            error.message.includes('Instrument not found')
        ) {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        next(error);
    }
};

// ======================================
// CLOSE TRADE
// Trader submits ONLY exit price.
// Backend calculates P/L and result.
// ======================================

export const closeTrade = async (req, res, next) => {
    const { exitPrice } = req.body;

    if (
        exitPrice == null ||
        !Number.isFinite(Number(exitPrice)) ||
        Number(exitPrice) <= 0
    ) {
        return res.status(400).json({
            success: false,
            message: 'A valid positive exit price is required.'
        });
    }

    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const tradeResult = await client.query(
            `SELECT *
             FROM trades
             WHERE id = $1 AND user_id = $2
             FOR UPDATE`,
            [req.params.id, req.user.id]
        );

        if (tradeResult.rows.length === 0) {
            await client.query('ROLLBACK');

            return res.status(404).json({
                success: false,
                message: 'Trade not found.'
            });
        }

        const trade = tradeResult.rows[0];

        if (trade.result !== 'OPEN') {
            await client.query('ROLLBACK');

            return res.status(400).json({
                success: false,
                message: 'This trade has already been closed.'
            });
        }

        const instrument = await getInstrument(
            trade.instrument_id,
            client
        );

        const calculation = calculateProfitLoss({
            entryPrice: trade.entry_price,
            exitPrice,
            lotSize: trade.lot_size,
            direction: trade.direction,
            instrument,
            accountCurrency: trade.account_currency,
            conversionRateToAccount: trade.conversion_rate_to_account
        });

        const resultValue = normalizeResult(calculation.result);

        const updatedTrade = await client.query(
            `UPDATE trades
             SET
                exit_price = $1,
                profit_loss = $2,
                result = $3,
                closed_at = NOW(),
                updated_at = NOW()
             WHERE id = $4 AND user_id = $5
             RETURNING *`,
            [
                exitPrice,
                calculation.profitLoss,
                resultValue,
                req.params.id,
                req.user.id
            ]
        );

        await client.query('COMMIT');

        return res.status(200).json({
            success: true,
            message: 'Trade closed successfully.',
            calculations: {
                quoteProfitLoss: calculation.quoteProfitLoss,
                quoteCurrency: calculation.quoteCurrency,
                profitLoss: calculation.profitLoss,
                currency: calculation.currency,
                result: resultValue
            },
            trade: updatedTrade.rows[0]
        });
    } catch (error) {
        await client.query('ROLLBACK');

        if (
            error.message.includes('required') ||
            error.message.includes('must be') ||
            error.message.includes('Invalid') ||
            error.message.includes('conversion rate')
        ) {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        next(error);
    } finally {
        client.release();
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
