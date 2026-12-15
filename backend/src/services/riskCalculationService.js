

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
    accountCurrency
}) => {

    // Validate required inputs
    if (
        !instrument ||
        !riskAmount ||
        !entryPrice ||
        !stopLoss ||
        !instrument.contract_size ||
        !instrument.tick_size ||
        !instrument.volume_step ||
        !instrument.min_volume ||
        !instrument.max_volume
    ) {
        throw new Error('Missing required risk calculation inputs.');
    }

    // Validate positive numeric values
    const values = [
        riskAmount,
        entryPrice,
        stopLoss,
        instrument.contract_size,
        instrument.tick_size,
        instrument.volume_step,
        instrument.min_volume,
        instrument.max_volume
    ];

    if (values.some(value => !Number.isFinite(Number(value)) || Number(value) <= 0)) {
        throw new Error('All calculation values must be positive numbers.');
    }

    // Validate trade direction
    const normalizedDirection = direction?.toUpperCase();

    if (!['BUY', 'SELL'].includes(normalizedDirection)) {
        throw new Error('Direction must be BUY or SELL.');
    }

    // Validate stop-loss position
    if (
        (normalizedDirection === 'BUY' && stopLoss >= entryPrice) ||
        (normalizedDirection === 'SELL' && stopLoss <= entryPrice)
    ) {
        throw new Error('Stop loss is on the wrong side of the entry price.');
    }

    // This initial version supports quote-currency risk only
    if (
        accountCurrency &&
        accountCurrency.toUpperCase() !== instrument.quote_currency.toUpperCase()
    ) {
        throw new Error(
            'Account currency conversion is not supported yet. Account currency must match quote currency.'
        );
    }

    // Calculate stop-loss distance
    const stopLossDistance = Number(
    Math.abs(entryPrice - stopLoss).toFixed(8)
);

    // Calculate tick value per standard lot
    const tickValue = instrument.tick_value_quote_per_lot != null
        ? Number(instrument.tick_value_quote_per_lot)
        : Number(instrument.contract_size) * Number(instrument.tick_size);

    if (!Number.isFinite(tickValue) || tickValue <= 0) {
        throw new Error('Invalid instrument tick value.');
    }

    // Calculate number of ticks
    const stopLossTicks = Number(
    (stopLossDistance / Number(instrument.tick_size)).toFixed(4)
);

    // Calculate monetary risk for one standard lot
    const riskPerLot = stopLossTicks * tickValue;

    // Calculate raw lot size
    const rawLotSize = Number(riskAmount) / riskPerLot;

    // Round down to broker's volume step
    const lotSize = roundDownToStep(
        rawLotSize,
        Number(instrument.volume_step)
    );

    // Validate minimum and maximum volume
    if (lotSize < Number(instrument.min_volume)) {
        throw new Error(
            'Calculated lot size is below the minimum allowed volume.'
        );
    }

    if (lotSize > Number(instrument.max_volume)) {
        throw new Error(
            'Calculated lot size exceeds the maximum allowed volume.'
        );
    }

    // Calculate actual risk after volume adjustment
    const actualRisk = lotSize * riskPerLot;

    return {
        riskAmount: Number(riskAmount),
        stopLossDistance,
        stopLossTicks,
        riskPerLot,
        lotSize,
        actualRisk: Number(actualRisk.toFixed(2)),
        quoteCurrency: instrument.quote_currency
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
    accountCurrency
}) => {

    // Validate required inputs
    if (
        !instrument ||
        lotSize == null ||
        entryPrice == null ||
        stopLoss == null ||
        !instrument.contract_size ||
        !instrument.tick_size ||
        !instrument.volume_step ||
        !instrument.min_volume ||
        !instrument.max_volume
    ) {
        throw new Error('Missing required risk calculation inputs.');
    }

    // Convert inputs to numbers
    const volume = Number(lotSize);
    const entry = Number(entryPrice);
    const stop = Number(stopLoss);
    const contractSize = Number(instrument.contract_size);
    const tickSize = Number(instrument.tick_size);
    const volumeStep = Number(instrument.volume_step);
    const minVolume = Number(instrument.min_volume);
    const maxVolume = Number(instrument.max_volume);

    // Validate positive numeric values
    const values = [
        volume,
        entry,
        stop,
        contractSize,
        tickSize,
        volumeStep,
        minVolume,
        maxVolume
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

    // Validate lot size limits
    if (volume < minVolume || volume > maxVolume) {
        throw new Error('Lot size is outside the allowed volume limits.');
    }

    // Validate broker volume step
    const stepUnits = volume / volumeStep;

    if (Math.abs(stepUnits - Math.round(stepUnits)) > 1e-8) {
        throw new Error('Lot size does not match the broker volume step.');
    }

    // Initial version: account currency must match quote currency
    if (
        accountCurrency &&
        accountCurrency.toUpperCase() !== instrument.quote_currency.toUpperCase()
    ) {
        throw new Error(
            'Account currency conversion is not supported yet. Account currency must match quote currency.'
        );
    }

    // Calculate stop-loss distance
    const stopLossDistance = Number(
        Math.abs(entry - stop).toFixed(8)
    );

    // Calculate tick value per standard lot
    const tickValue = instrument.tick_value_quote_per_lot != null
        ? Number(instrument.tick_value_quote_per_lot)
        : contractSize * tickSize;

    if (!Number.isFinite(tickValue) || tickValue <= 0) {
        throw new Error('Invalid instrument tick value.');
    }

    // Calculate stop-loss ticks
    const stopLossTicks = Number(
        (stopLossDistance / tickSize).toFixed(4)
    );

    // Calculate risk for one standard lot
    const riskPerLot = stopLossTicks * tickValue;

    // Calculate monetary risk for the entered lot size
    const riskAmount = volume * riskPerLot;

    return {
        lotSize: volume,
        stopLossDistance,
        stopLossTicks,
        riskPerLot: Number(riskPerLot.toFixed(2)),
        riskAmount: Number(riskAmount.toFixed(2)),
        quoteCurrency: instrument.quote_currency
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
