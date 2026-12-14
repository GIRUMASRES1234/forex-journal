
import { calculateRiskRewardRatio } from './riskCalculationService.js';

const result = calculateRiskRewardRatio({
    entryPrice: 1.10000,
    takeProfit: 1.09500,
    stopLoss: 1.11000,
    direction: 'SELL'
});

console.log('RISK-TO-REWARD CALCULATION RESULT:');
console.log(result);