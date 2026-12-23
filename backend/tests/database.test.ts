import { createDatabase } from '../src/config/database.js';

describe('database SSL configuration', () => {
    const originalNodeEnv = process.env.NODE_ENV;

    beforeEach(() => {
        process.env.NODE_ENV = 'production';
    });

    afterEach(() => {
        if (originalNodeEnv === undefined) {
            delete process.env.NODE_ENV;
        } else {
            process.env.NODE_ENV = originalNodeEnv;
        }
    });

    it('does not force SSL for the local database in production', async () => {
        const pool = createDatabase('postgresql://localhost:5432/gitreview');

        expect(pool.options.ssl).toBeUndefined();
        expect(pool.options.connectionString).toBe('postgresql://localhost:5432/gitreview');
        await pool.end();
    });

    it.each(['disable', 'require', 'verify-full'])('preserves sslmode=%s for the PostgreSQL driver', async (mode) => {
        const connectionString = `postgresql://localhost:5432/gitreview?sslmode=${mode}`;
        const pool = createDatabase(connectionString);

        expect(pool.options.connectionString).toBe(connectionString);
        expect(pool.options.ssl).toBeUndefined();
        await pool.end();
    });
});
