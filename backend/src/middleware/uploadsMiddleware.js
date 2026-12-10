import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import fs from 'fs';
const uploadDirectory=path.resolve(
    process.cwd(),
    'uploads',
    'trade-screenshots'
);
//fs.mkdirSynch(uploadDirectory,{recursive:true});

const allowedTypes={
    'images/jpeg':'jpg',
    'images/png':'png',
    'images/webp':'webp',
};
const storage=multer.diskStorage({
        destination:(req,file,callback)=>{
       callback(null,uploadDirectory);
        },
        filename:(req,file,callback)=>{
            const extension=allowedTypes[file.mimetype];

            const filename=`${crypto.randomUUID()}${extension}`;

            callback(null,filename);
        }
    });

    const fileFilter = (req,file,callback)=>{
        if(!allowedTypes[file,mimetype]){
            return callback(
                new Error('Only JPEG,PNG and WEBP are allowed')
            );
        }
        callback(null,true);
    };
    export const uploadScreenshot=multer({
        storage,
        fileFilter,
        limit:{
            fileSize:5*1024*1024,
            files:5
        }
    }).array('screenshots',5);