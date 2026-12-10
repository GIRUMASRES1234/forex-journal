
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
        .isString()
        .isLength({ min: 6, max: 16 })
        .withMessage('Password must be between 6 and 16 characters.')
        .matches(/[a-z]/)
        .withMessage('Password must contain a lowercase letter.')
        .matches(/[A-Z]/)
        .withMessage('Password must contain an uppercase letter.')
        .matches(/[0-9]/)
        .withMessage('Password must contain a number.')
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
            message: 'Validation failed.',
            errors: errors.array().map(error => ({
                field: error.path,
                message: error.msg
            }))
        });
    }

    next();
};
