
import { body, validationResult } from 'express-validator';

export const registerValidation = [
    body('fullName')
        .trim()
        .notEmpty()
        .withMessage('Full name is required.')
        .isLength({ min: 2, max: 100 })
        .withMessage('Full name must be between 2 and 100 characters.'),

    body('email')
        .trim()
        .isEmail()
        .withMessage('Please provide a valid email address.')
        .normalizeEmail(),

   body('password')
    .notEmpty()
    .withMessage('Password is required.')

    .isLength({ min: 8 })
    .withMessage('Your password must be at least 8 characters long.')

    .matches(/[A-Z]/)
    .withMessage('Your password must contain at least one capital letter.')

    .matches(/[a-z]/)
    .withMessage('Your password must contain at least one lowercase letter.')

    .matches(/[0-9]/)
    .withMessage('Your password must contain at least one number.')

    .matches(/[^A-Za-z0-9]/)
    .withMessage('Your password must contain at least one special character.')
];

export const loginValidation = [
    body('email')
        .trim()
        .isEmail()
        .withMessage('Please provide a valid email address.')
        .normalizeEmail(),

    body('password')
        .isString()
        .notEmpty()
        .withMessage('Password is required.')
];

export const validateRequest = (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: errors.array()[0].msg,
            errors: errors.array().map(error => ({
                field: error.path,
                message: error.msg
            }))
        });
    }

    next();
};