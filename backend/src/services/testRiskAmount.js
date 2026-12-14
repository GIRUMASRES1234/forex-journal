
//import { calculateRiskAmount } from './src/services/riskCalculationService.js';
import { calculateRiskAmount } from './riskCalculationService.js';
const instrument = {
    symbol: 'EURUSD',
    quote_currency: 'USD',
    contract_size: 100000,
    tick_size: 0.00001,
    tick_value_quote_per_lot: null,
    volume_step: 0.01,
    min_volume: 0.01,
    max_volume: 1000
};

const result = calculateRiskAmount({
    lotSize: 0.10,
    entryPrice: 1.10000,
    stopLoss: 1.09500,
    direction: 'BUY',
    instrument,
    accountCurrency: 'USD'
});

console.log('RISK AMOUNT CALCULATION RESULT:');
console.log(result);
