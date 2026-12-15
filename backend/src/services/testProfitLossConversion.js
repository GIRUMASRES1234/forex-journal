
import { calculateProfitLoss } from './riskCalculationService.js';

const instrument = {
    symbol: 'EURUSD',
    quote_currency: 'USD',
    contract_size: 100000
};

// Test EURUSD BUY trade with EUR account currency
const result = calculateProfitLoss({
    entryPrice: 1.10000,
    exitPrice: 1.11000,
    lotSize: 0.10,
    direction: 'BUY',
    instrument,
    accountCurrency: 'EUR',
    conversionRateToAccount: 0.92
});

console.log('PROFIT/LOSS WITH CURRENCY CONVERSION:');
console.log(result);
