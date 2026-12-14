import {body,param,query,validationResult} from 'express-validator';
export const createTradeValidation = [
    body('instrumentId')
        .isUUID()
        .withMessage('A valid instrumnet ID is required'),
    body('strategyID')
        .optional({nullable:true})
        .isUUID()
        .withMessage('A valid strategy ID '),
    body('direction')
        .trim()
        .toUpperCase()
        .isIn(['BUY', 'SELL'])
        .withMessage('Direction must be either "BUY" or "SELL"'),
    body('timeframe')
        .isIn(['M1','M5','M15','M30','H1','H4','D1','W1','M1'])
        .withMessage('INVALID TIMEFRAME'),  
    body('entryPrice')
        .isFloat({gt:0})
        .withMessage('Entry price must be a positive number'),
    body('exitPrice')
        .optional({nullable:true})
        .isFloat({gt:0}),
    body('stopLoss')
        .optional({nullable:true})
        .isFloat({gt:0}),
    body('takeProfit')
        .optional({nullable:true})
        .isFloat({gt:0}),
    body('lotSize')
        .isFloat({gt:0})
        .withMessage('Lot size must be a positive number'),
    body('riskAmount')
        .optional({nullable:true})
        .isFloat({gt:0}),
    body('riskCalculationMode')
        .optional()
        .isIn(['RISK_FIRST','LOT_FIRST']),
    body('conversationRateToAccount')
        .optional()
        .isFloat({gt:0}),
    body('accountCurrency')
        .isString()
        .matches(/^[A-Z]{3,10}$/),
    body('result')
        .optional()
        .isIn(['OPEN','WIN','LOSS','BREAKEVEN']),
    body('profitLoss')
        .optional({nullable:true})
        .isFloat(),
    body('tradeDate')
        .isISO8601()
        .withMessage('A valiid trade date is required'),
    body('tradingSession')
        .optional({nullable:true})
        .trim()
        .toUpperCase()
        .isIn(['ASIAN', 'LONDON', 'NEW_YORK', 'SYDNEY', 'OTHER'])
        .withMessage('Trading session must be ASIAN, LONDON, NEW_YORK, SYDNEY, or OTHER.'),
    body('notes')
        .optional({nullable:true})
        .isString()
        .isLength({max:2000})
];

export const tradeIdValidation=[
    param('id').isUUID().withMessage('Invald trade ID')
];

export const getTradeValidation=[
    param('id').isUUID().withMessage('Invalid trade ID')
];
export const getTradesValidation=[
    query('instrumentId')
    .optional()
    .isIn(['OPEN','WIN','LOSS','BREAKEVEN']),
 query('result')
    .optional()
    .isIn(['OPEN','WIN','LOSS','BREAKEVEN']),query('instrumentId')
        .optional()
        .isUUID(),
query('dateForm')
    .optional()
    .isISO8601(),
query('dateTo')
    .optional()
    .isISO8601(),
query('page')
    .optional()
    .isInt({min:1}),
query('limit')
    .optional()
    .isInt({min:1,max:100})
];
export const validateRequest=(req,res,next)=>{
    const errors=validationResult(req);
    if(!errors.isEmpty()){
        return res.status(400).json({
            success:false,
            message:'Validation failed',
            errors:errors.array().map(error=>({
                field:error.path,
                message:error.msg
            }))
        });
    }
    next();
}

        
