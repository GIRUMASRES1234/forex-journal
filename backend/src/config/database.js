
import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

const pool = new Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,

    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000
});

// Handle unexpected database connection errors
pool.on('error', (error) => {
    console.error('Unexpected PostgreSQL error:', error.message);
});

// Test database connection
export const testDatabaseConnection = async () => {
    const result = await pool.query(
        'SELECT NOW() AS current_time, current_database() AS database_name'
    );

    console.log('PostgreSQL connected successfully!');
    console.log('Database:', result.rows[0].database_name);
};

// Export pool for other files
export default pool;
