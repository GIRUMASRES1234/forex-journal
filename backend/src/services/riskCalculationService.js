

// ==========================================
// 1. HELPER: ROUND DOWN TO VOLUME STEP
// ==========================================

const roundDownToStep = (value, step) => {
    const precision = Math.max(
        0,
        (step.toString().split('.')[1] || '').length
    );

    const rounded = Math.floor((value + 1e-10) / step) * step;

    return Number(rounded.toFixed(precision));
};

// ==========================================
// 2. CALCULATE LOT SIZE FROM RISK AMOUNT
// ==========================================


export const calculateLotSize = ({
    riskAmount,
    entryPrice,
    stopLoss,
    direction,
    instrument,
    accountCurrency,
    conversionRateToAccount
}) => {

    // Validate required inputs
    if (
        !instrument ||
        riskAmount == null ||
        entryPrice == null ||
        stopLoss == null ||
        !instrument.contract_size ||
        !instrument.tick_size ||
        !instrument.volume_step ||
        !instrument.min_volume ||
        !instrument.max_volume ||
        !instrument.quote_currency
    ) {
        throw new Error('Missing required risk calculation inputs.');
    }

    const risk = Number(riskAmount);
    const entry = Number(entryPrice);
    const stop = Number(stopLoss);
    const contractSize = Number(instrument.contract_size);
    const tickSize = Number(instrument.tick_size);
    const volumeStep = Number(instrument.volume_step);
    const minVolume = Number(instrument.min_volume);
    const maxVolume = Number(instrument.max_volume);

    // Validate numeric values
    const values = [
        risk, entry, stop, contractSize,
        tickSize, volumeStep, minVolume, maxVolume
    ];

    if (values.some(value => !Number.isFinite(value) || value <= 0)) {
        throw new Error('All calculation values must be positive numbers.');
    }

    // Validate direction
    const normalizedDirection = direction?.toUpperCase();

    if (!['BUY', 'SELL'].includes(normalizedDirection)) {
        throw new Error('Direction must be BUY or SELL.');
    }

    // Validate stop-loss position
    if (
        (normalizedDirection === 'BUY' && stop >= entry) ||
        (normalizedDirection === 'SELL' && stop <= entry)
    ) {
        throw new Error('Stop loss is on the wrong side of the entry price.');
    }

    const quoteCurrency = instrument.quote_currency.toUpperCase();

    const targetCurrency = (
        accountCurrency || quoteCurrency
    ).toUpperCase();

    // Determine currency conversion rate
    let conversionRate = 1;

    if (targetCurrency !== quoteCurrency) {
        conversionRate = Number(conversionRateToAccount);

        if (!Number.isFinite(conversionRate) || conversionRate <= 0) {
            throw new Error('A valid currency conversion rate is required.');
        }
    }

    // Calculate stop-loss distance
    const stopLossDistance = Number(
        Math.abs(entry - stop).toFixed(8)
    );

    // Calculate tick value per standard lot in quote currency
    const tickValue = instrument.tick_value_quote_per_lot != null
        ? Number(instrument.tick_value_quote_per_lot)
        : contractSize * tickSize;

    if (!Number.isFinite(tickValue) || tickValue <= 0) {
        throw new Error('Invalid instrument tick value.');
    }

    // Calculate number of stop-loss ticks
    const stopLossTicks = Number(
        (stopLossDistance / tickSize).toFixed(4)
    );

    // Calculate risk per lot in quote currency
    const riskPerLotQuote = stopLossTicks * tickValue;

    // Convert risk per lot into account currency
    const riskPerLotAccount = riskPerLotQuote * conversionRate;

    // Calculate raw lot size
    const rawLotSize = risk / riskPerLotAccount;

    // Round down to broker volume step
    const lotSize = roundDownToStep(
        rawLotSize,
        volumeStep
    );

    // Validate broker volume limits
    if (lotSize < minVolume) {
        throw new Error(
            'Calculated lot size is below the minimum allowed volume.'
        );
    }

    if (lotSize > maxVolume) {
        throw new Error(
            'Calculated lot size exceeds the maximum allowed volume.'
        );
    }

    // Calculate actual risk after volume adjustment
    const actualRisk = lotSize * riskPerLotAccount;

    const actualRiskQuote = lotSize * riskPerLotQuote;

    return {
        riskAmount: Number(risk.toFixed(2)),
        stopLossDistance,
        stopLossTicks,

        riskPerLotQuote: Number(riskPerLotQuote.toFixed(2)),
        riskPerLot: Number(riskPerLotAccount.toFixed(2)),

        lotSize,

        actualRisk: Number(actualRisk.toFixed(2)),
        actualRiskQuote: Number(actualRiskQuote.toFixed(2)),

        quoteCurrency,
        currency: targetCurrency,
        conversionRate
    };
};

// ==========================================
// 3. CALCULATE RISK AMOUNT FROM LOT SIZE
// ==========================================


export const calculateRiskAmount = ({
    lotSize,
    entryPrice,
    stopLoss,
    direction,
    instrument,
    accountCurrency,
    conversionRateToAccount
}) => {

    if (
        !instrument ||
        lotSize == null ||
        entryPrice == null ||
        stopLoss == null ||
        !instrument.contract_size ||
        !instrument.tick_size ||
        !instrument.volume_step ||
        !instrument.min_volume ||
        !instrument.max_volume ||
        !instrument.quote_currency
    ) {
        throw new Error('Missing required risk calculation inputs.');
    }

    const volume = Number(lotSize);
    const entry = Number(entryPrice);
    const stop = Number(stopLoss);
    const contractSize = Number(instrument.contract_size);
    const tickSize = Number(instrument.tick_size);
    const volumeStep = Number(instrument.volume_step);
    const minVolume = Number(instrument.min_volume);
    const maxVolume = Number(instrument.max_volume);

    const values = [
        volume, entry, stop, contractSize,
        tickSize, volumeStep, minVolume, maxVolume
    ];

    if (values.some(value => !Number.isFinite(value) || value <= 0)) {
        throw new Error('All calculation values must be positive numbers.');
    }

    const normalizedDirection = direction?.toUpperCase();

    if (!['BUY', 'SELL'].includes(normalizedDirection)) {
        throw new Error('Direction must be BUY or SELL.');
    }

    if (
        (normalizedDirection === 'BUY' && stop >= entry) ||
        (normalizedDirection === 'SELL' && stop <= entry)
    ) {
        throw new Error('Stop loss is on the wrong side of the entry price.');
    }

    if (volume < minVolume || volume > maxVolume) {
        throw new Error('Lot size is outside the allowed volume limits.');
    }

    const stepUnits = volume / volumeStep;

    if (Math.abs(stepUnits - Math.round(stepUnits)) > 1e-8) {
        throw new Error('Lot size does not match the broker volume step.');
    }

    const quoteCurrency = instrument.quote_currency.toUpperCase();
    const targetCurrency = (
        accountCurrency || quoteCurrency
    ).toUpperCase();

    let conversionRate = 1;

    if (targetCurrency !== quoteCurrency) {
        conversionRate = Number(conversionRateToAccount);

        if (!Number.isFinite(conversionRate) || conversionRate <= 0) {
            throw new Error('A valid currency conversion rate is required.');
        }
    }

    const stopLossDistance = Number(
        Math.abs(entry - stop).toFixed(8)
    );

    const tickValue = instrument.tick_value_quote_per_lot != null
        ? Number(instrument.tick_value_quote_per_lot)
        : contractSize * tickSize;

    if (!Number.isFinite(tickValue) || tickValue <= 0) {
        throw new Error('Invalid instrument tick value.');
    }

    const stopLossTicks = Number(
        (stopLossDistance / tickSize).toFixed(4)
    );

    const riskPerLotQuote = stopLossTicks * tickValue;

    const riskAmountQuote = volume * riskPerLotQuote;

    const riskAmountAccount = riskAmountQuote * conversionRate;

    return {
        lotSize: volume,
        stopLossDistance,
        stopLossTicks,

        riskPerLot: Number(
            (riskPerLotQuote * conversionRate).toFixed(2)
        ),

        riskAmountQuote: Number(riskAmountQuote.toFixed(2)),
        quoteCurrency,

        riskAmount: Number(riskAmountAccount.toFixed(2)),
        currency: targetCurrency,

        conversionRate
    };
};


// ==========================================
// 4. CALCULATE RISK-TO-REWARD RATIO
// ==========================================

export const calculateRiskRewardRatio = ({
    entryPrice,
    stopLoss,
    takeProfit,
    direction
}) => {

    // Validate inputs
    const entry = Number(entryPrice);
    const stop = Number(stopLoss);
    const target = Number(takeProfit);

    const values = [entry, stop, target];

    if (
        values.some(value => !Number.isFinite(value) || value <= 0)
    ) {
        throw new Error('Entry, stop loss and take profit must be positive numbers.');
    }

    // Validate direction
    const normalizedDirection = direction?.toUpperCase();

    if (!['BUY', 'SELL'].includes(normalizedDirection)) {
        throw new Error('Direction must be BUY or SELL.');
    }

    // Validate stop-loss and take-profit positions
    if (normalizedDirection === 'BUY') {
        if (stop >= entry) {
            throw new Error('For BUY trades, stop loss must be below entry price.');
        }

        if (target <= entry) {
            throw new Error('For BUY trades, take profit must be above entry price.');
        }
    }

    if (normalizedDirection === 'SELL') {
        if (stop <= entry) {
            throw new Error('For SELL trades, stop loss must be above entry price.');
        }

        if (target >= entry) {
            throw new Error('For SELL trades, take profit must be below entry price.');
        }
    }

    // Calculate distances
    const riskDistance = Math.abs(entry - stop);
    const rewardDistance = Math.abs(target - entry);

    // Calculate reward-to-risk ratio
    const ratio = rewardDistance / riskDistance;

    return {
        riskDistance: Number(riskDistance.toFixed(8)),
        rewardDistance: Number(rewardDistance.toFixed(8)),
        rewardRiskRatio: Number(ratio.toFixed(2)),
        riskRewardText: `1:${Number(ratio.toFixed(2))}`
    };
};

/**
 * Calculate estimated profit or loss.
 * Returns the result in the instrument's quote currency.
 */


/**
 * Calculate profit or loss.
 * Returns the result in the trader's account currency.
 *
 * conversionRateToAccount:
 * Number of account currency units for 1 quote currency unit.
 */

export const calculateProfitLoss = ({
    entryPrice,
    exitPrice,
    lotSize,
    direction,
    instrument,
    accountCurrency,
    conversionRateToAccount
}) => {

    // Validate instrument and inputs
    if (
        !instrument ||
        entryPrice == null ||
        exitPrice == null ||
        lotSize == null ||
        !instrument.contract_size ||
        !instrument.quote_currency
    ) {
        throw new Error('Missing required profit/loss inputs.');
    }

    const entry = Number(entryPrice);
    const exit = Number(exitPrice);
    const volume = Number(lotSize);
    const contractSize = Number(instrument.contract_size);

    if (
        [entry, exit, volume, contractSize].some(
            value => !Number.isFinite(value) || value <= 0
        )
    ) {
        throw new Error('All calculation values must be positive numbers.');
    }

    // Validate direction
    const normalizedDirection = direction?.toUpperCase();

    if (!['BUY', 'SELL'].includes(normalizedDirection)) {
        throw new Error('Direction must be BUY or SELL.');
    }

    const quoteCurrency = instrument.quote_currency.toUpperCase();
    const targetCurrency = (
        accountCurrency || quoteCurrency
    ).toUpperCase();

    // Calculate price movement
    const priceDifference = normalizedDirection === 'BUY'
        ? exit - entry
        : entry - exit;

    // Calculate profit/loss in quote currency
    const quoteProfitLoss =
        priceDifference * contractSize * volume;

    // Convert into account currency when necessary
    let rate = 1;

    if (targetCurrency !== quoteCurrency) {
        rate = Number(conversionRateToAccount);

        if (!Number.isFinite(rate) || rate <= 0) {
            throw new Error(
                'A valid conversion rate is required when account currency differs from quote currency.'
            );
        }
    }

    const accountProfitLoss = quoteProfitLoss * rate;

    return {
        entryPrice: entry,
        exitPrice: exit,
        lotSize: volume,
        direction: normalizedDirection,

        quoteProfitLoss: Number(quoteProfitLoss.toFixed(2)),
        quoteCurrency,

        profitLoss: Number(accountProfitLoss.toFixed(2)),
        currency: targetCurrency,

        conversionRate: rate,

        result: accountProfitLoss > 0
            ? 'WIN'
            : accountProfitLoss < 0
                ? 'LOSS'
                : 'BREAKEVEN'
    };
};
