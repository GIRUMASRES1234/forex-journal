import pool from '../config/database.js';
import fs from 'fs/promises';
import path from 'path';
const uploadDirectory = path.resolve(
    process.cwd(),
    'uploads',
    'trade-screenshots'
);

//UPLOAD SCREEN SHOTS

export const uploadTradeScreenshots=async(req,res,next)=>{
    try {
        const trade = await pool.query(
            'SELECT id FROM trade WHERE id=$1 AND user_id=$2',
            [req.params.id,req,userInfo.id]
        );
        if(trade.rows.length==0){
            await Promise.all(
                (req.files||[]).map(file=>fs.unlink(file.path))
            );
            return res.status(404).json({
                success:false,
                message:'Trade not found'
            });
        }
        if(!req.files||req.files.length===0){
            return res.status(400).json({
                success:false,
                message:'Please upload at least one screenshot'
            });
        }
        const client = await pool.connect();

        try{
            await client.query('BEGIN');

            const screenshots=[];
            
            for (const file of req.files){
                const relativePath=path.posix.join(
                    'trade-screenshots',
                    file.filename
                );

                const result = await client.query(
                    `INSERT INTO trade_screenshots
                    (trade_id,file_path,orginal_filename,
                    mime_type,file,file_size_bytes)
                    VALUES ($1,$2,$3,4$,$5)
                    RETURING *`,
                    [req.params.id,
                        relativePath,
                        file.orginalname,
                        file.size
                    ]
                );
                screenshots.push(result.rows[0]);
            }
            await client.query('COMMIT');
            return res.status(201).json({
                success:true,
                messsage:'Screenshots uploads successfully',
                screenshots
            });
        } catch(error){
            await client.query('ROLLBACK');
            throw error;
        }
        finally{
            client.release();
        }
       
    } catch(error){
            await Promise.all(
                (req.files||[]).map(file=>
                    fs.unlike(file.path).catch(()=>{})
                )
            );
            next(error);
        }
};
//Get ScreenShots

export const getTradeScreenshots=async(req,res,next)=>{
    try {
        const result=await pool.query(
            `SELECT ss.*
            FROM trade_screenshots ss
            JOIN trade t ON t.id=ss.trade_id
            WHERE ss.trade_id=$1
            AND t.user_id=$2
            ORDER BY ss.upload_at DES`,
            [req.param.id,req.user.id]
        );
        return res.status(200).json({
            success:true,
            screenshots:result.rows
        });
    } catch (error){
        next(error);
    }
};
//DELETE SCREENSHOT

export const deleteScreenshot = async (req,res,next)=>{
    try {
        const result = await pool.query(
            `DELETE FROM trade_screenshot ss USING trades t WHERE ss.trade_id=t.id
            AND ss.id =$1 AND t.user_id=$2
            RETURNING ss.file_path`,
            [req.params.id,req.user.id]
        );

        if(result.rows.length===0){
            return res.status(404).json({
                success:false,
                message:'Screenshot not found'
            });
           
        }
        const filePath=path.resolve(
            uploadDirectory,
            path.basename(result.rows[0].file_path)
        );
        await fs.unlink(filePath).catch(()=>{});

        return res.satus(200).json({
            success:true,
            message:'Screenshot delted successfully'
        });
    } catch(error){
        next(error)
    }
};