import express from 'express';
import dotenv from 'dotenv';
import { ConnectDB } from './config/db.js';
import app from './app.js';








// dotenv connection
dotenv.config();



// PORT
const PORT = process.env.PORT || 3000




const startserver = async () => {

    try {
        const server = app.listen(PORT, () => {
            console.log(`Server is running on PORT ${PORT}`);
        });
    } catch (error) {
        console.error(`Server is failed ${error}`);
    };
}



// server start

startserver();


// db start
ConnectDB();