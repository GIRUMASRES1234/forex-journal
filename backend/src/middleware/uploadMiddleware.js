
import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import fs from 'fs';

// Upload directory
const uploadDirectory = path.resolve(
    process.cwd(),
    'uploads',
    'trade-screenshots'
);

// Automatically create directory if it doesn't exist
fs.mkdirSync(uploadDirectory, { recursive: true });

// Allowed image types
const allowedTypes = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp'
};

// Configure storage
const storage = multer.diskStorage({
    destination: (req, file, callback) => {
        callback(null, uploadDirectory);
    },

    filename: (req, file, callback) => {
        const extension = allowedTypes[file.mimetype];
        const filename = `${crypto.randomUUID()}${extension}`;

        callback(null, filename);
    }
});

// Validate uploaded files
const fileFilter = (req, file, callback) => {
    if (!allowedTypes[file.mimetype]) {
        return callback(
            new Error('Only JPEG, PNG and WEBP images are allowed.')
        );
    }

    callback(null, true);
};

// Export screenshot upload middleware
export const uploadScreenshot = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 5
    }
}).array('screenshots', 5);
