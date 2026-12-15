
import { calculateProfitLoss } from './riskCalculationService.js';

const instrument = {
    symbol: 'EURUSD',
    quote_currency: 'USD',
    contract_size: 100000,
    tick_size: 0.00001
};

// Test BUY trade
const buyResult = calculateProfitLoss({
    entryPrice: 1.10000,
    exitPrice: 1.11000,
    lotSize: 0.10,
    direction: 'BUY',
    instrument
});

console.log('BUY TRADE RESULT:');
console.log(buyResult);

// Test SELL trade
const sellResult = calculateProfitLoss({
    entryPrice: 1.10000,
    exitPrice: 1.09000,
    lotSize: 0.10,
    direction: 'SELL',
    instrument
});

console.log('SELL TRADE RESULT:');
console.log(sellResult);
