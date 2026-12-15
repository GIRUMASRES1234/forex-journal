
import { calculateRiskAmount } from './riskCalculationService.js';

const instrument = {
    symbol: 'EURUSD',
    quote_currency: 'USD',
    contract_size: 100000,
    tick_size: 0.00001,
    volume_step: 0.01,
    min_volume: 0.01,
    max_volume: 100,
    tick_value_quote_per_lot: 1
};

const result = calculateRiskAmount({
    lotSize: 0.10,
    entryPrice: 1.10000,
    stopLoss: 1.09500,
    direction: 'BUY',
    instrument,
    accountCurrency: 'EUR',
    conversionRateToAccount: 0.92
});

console.log('RISK AMOUNT WITH CURRENCY CONVERSION:');
console.log(result);
