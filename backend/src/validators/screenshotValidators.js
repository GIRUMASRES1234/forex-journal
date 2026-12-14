import {param,validationResult} from 'express-validator';


export const screenshotIdValidation=[
    param('id').isUUID().withMessage('Invalid screenshot ID.')
];

export const validateScreenshotRequest=(req,res,next)=>{
    const errors = validationResult(req);
    if(!errors.isEmpty()){
        return res.status(400).json({
            success:false,
            message:'Invalid screenshot ID'
        });
    }
    next();
};
