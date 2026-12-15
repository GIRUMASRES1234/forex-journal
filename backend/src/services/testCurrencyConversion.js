
import { convertCurrency } from './riskCalculationService.js';

const result = convertCurrency({
    amount: 100,
    fromCurrency: 'USD',
    toCurrency: 'EUR',
    exchangeRate: 0.92
});

console.log('CURRENCY CONVERSION RESULT:');
console.log(result);
