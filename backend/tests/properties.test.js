const request = require('supertest');

// Mock the database pool before requiring server.js
jest.mock('../db', () => ({
    query: jest.fn(),
}));

const db = require('../db');
const app = require('../server');

describe('Backend API Routes', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('GET /api/health', () => {
        test('returns 200 when database is connected', async () => {
            db.query.mockResolvedValueOnce([[{ 1: 1 }]]);
            const res = await request(app).get('/api/health');
            expect(res.status).toBe(200);
            expect(res.body).toEqual({ status: 'ok', database: 'connected' });
        });

        test('returns 500 when database query fails', async () => {
            jest.spyOn(console, 'error').mockImplementation(() => {});
            db.query.mockRejectedValueOnce(new Error('Connection refused'));
            const res = await request(app).get('/api/health');
            expect(res.status).toBe(500);
            expect(res.body).toEqual({ status: 'error', database: 'disconnected' });
            console.error.mockRestore();
        });
    });

    describe('GET /api/properties', () => {
        test('returns paginated properties with default limit and offset', async () => {
            const mockRows = [{ id: 1, L_City: 'Irvine', L_SystemPrice: 850000 }];
            db.query
                .mockResolvedValueOnce([mockRows])
                .mockResolvedValueOnce([[{ total: 1 }]]);

            const res = await request(app).get('/api/properties');

            expect(res.status).toBe(200);
            expect(res.body).toEqual({
                total: 1,
                limit: 20,
                offset: 0,
                results: mockRows,
            });
        });

        test('applies custom pagination (limit and offset) and sorting', async () => {
            db.query
                .mockResolvedValueOnce([[{ id: 2, L_SystemPrice: 500000 }]])
                .mockResolvedValueOnce([[{ total: 50 }]]);

            const res = await request(app).get(
                '/api/properties?limit=10&offset=20&sortBy=price&sortOrder=desc'
            );

            expect(res.status).toBe(200);
            expect(res.body.limit).toBe(10);
            expect(res.body.offset).toBe(20);
            expect(db.query.mock.calls[0][0]).toContain('ORDER BY L_SystemPrice DESC');
            expect(db.query.mock.calls[0][1]).toEqual([10, 20]);
        });

        test('filters by city, zipcode, price range, beds, baths, and ids', async () => {
            db.query
                .mockResolvedValueOnce([[{ cityExists: 1 }]]) // city check
                .mockResolvedValueOnce([[{ zipExists: 1 }]])  // zip check
                .mockResolvedValueOnce([[{ id: 10, L_City: 'San Diego' }]]) // SELECT *
                .mockResolvedValueOnce([[{ total: 1 }]]); // COUNT(*)

            const res = await request(app).get(
                '/api/properties?city=San%20Diego&zipcode=92122&minPrice=500000&maxPrice=1200000&beds=3&baths=2.5&ids=10,20'
            );

            expect(res.status).toBe(200);
            expect(res.body.total).toBe(1);
            const [selectSql, selectParams] = db.query.mock.calls[2];
            expect(selectSql).toContain('L_City = ?');
            expect(selectSql).toContain('L_Zip LIKE ?');
            expect(selectSql).toContain('L_SystemPrice >= ?');
            expect(selectSql).toContain('L_SystemPrice <= ?');
            expect(selectSql).toContain('LM_Dec_3 = ?');
            expect(selectSql).toContain('L_Keyword2 = ?');
            expect(selectSql).toContain('(id IN (?,?) OR L_ListingID IN (?,?))');
            expect(selectParams).toEqual([
                10, 20, 10, 20, 'San Diego', '92122%', 500000, 1200000, 2.5, 3, 20, 0,
            ]);
        });

        test('supports zip alias parameter', async () => {
            db.query
                .mockResolvedValueOnce([[{ zipExists: 1 }]])
                .mockResolvedValueOnce([[]])
                .mockResolvedValueOnce([[{ total: 0 }]]);

            const res = await request(app).get('/api/properties?zip=90210');
            expect(res.status).toBe(200);
            expect(db.query.mock.calls[0][1]).toEqual(['90210%']);
        });

        test('returns 0 results when ids param contains no valid positive integers', async () => {
            db.query
                .mockResolvedValueOnce([[]])
                .mockResolvedValueOnce([[{ total: 0 }]]);

            const res = await request(app).get('/api/properties?ids=abc,-5');
            expect(res.status).toBe(200);
            expect(db.query.mock.calls[0][0]).toContain('1 = 0');
            expect(res.body.results).toEqual([]);
        });

        test.each([
            ['invalid limit (0)', 'limit=0', 'limit must be an integer between 1 and 100.'],
            ['invalid limit (>100)', 'limit=101', 'limit must be an integer between 1 and 100.'],
            ['negative offset', 'offset=-1', 'offset must be a nonnegative integer.'],
            ['negative minPrice', 'minPrice=-100', 'minPrice must be a nonnegative number.'],
            ['non-numeric maxPrice', 'maxPrice=abc', 'maxPrice must be a nonnegative number.'],
            ['minPrice > maxPrice', 'minPrice=900000&maxPrice=500000', 'minPrice cannot exceed maxPrice.'],
            ['non-integer beds', 'beds=2.5', 'beds must be a nonnegative integer.'],
            ['negative baths', 'baths=-1', 'baths must be a nonnegative number.'],
            ['invalid sortBy', 'sortBy=invalid', 'Invalid sortBy value. Must be price, beds, sqft, or date.'],
            ['invalid sortOrder', 'sortOrder=SIDEWAYS', 'sortOrder must be ASC or DESC.'],
            ['invalid zipcode format', 'zipcode=921', 'not a valid zipcode. should be 5 digits.'],
        ])('returns 400 for %s', async (_, queryString, expectedError) => {
            const res = await request(app).get(`/api/properties?${queryString}`);
            expect(res.status).toBe(400);
            expect(res.body).toEqual({ error: expectedError });
        });

        test('returns 400 when city does not exist in database', async () => {
            db.query.mockResolvedValueOnce([[{ cityExists: 0 }]]);
            const res = await request(app).get('/api/properties?city=Atlantis');
            expect(res.status).toBe(400);
            expect(res.body).toEqual({ error: 'not a valid city.' });
        });

        test('returns 400 when zipcode does not exist in database', async () => {
            db.query.mockResolvedValueOnce([[{ zipExists: 0 }]]);
            const res = await request(app).get('/api/properties?zipcode=99999');
            expect(res.status).toBe(400);
            expect(res.body).toEqual({ error: 'zipcode does not exist in our listings.' });
        });

        test('returns 500 on unexpected database error', async () => {
            jest.spyOn(console, 'error').mockImplementation(() => {});
            db.query.mockRejectedValueOnce(new Error('DB failure'));
            const res = await request(app).get('/api/properties');
            expect(res.status).toBe(500);
            expect(res.body).toEqual({ error: 'Internal server database error.' });
            console.error.mockRestore();
        });
    });

    describe('GET /api/properties/:id', () => {
        test('returns 200 with property object when found', async () => {
            const mockProperty = { id: 42, L_ListingID: 99001, L_City: 'La Jolla' };
            db.query.mockResolvedValueOnce([[mockProperty]]);

            const res = await request(app).get('/api/properties/42');
            expect(res.status).toBe(200);
            expect(res.body).toEqual(mockProperty);
        });

        test('returns 404 when property does not exist', async () => {
            db.query.mockResolvedValueOnce([[]]);
            const res = await request(app).get('/api/properties/999999');
            expect(res.status).toBe(404);
            expect(res.body).toEqual({ error: 'Property not found.' });
        });

        test('returns 400 for non-numeric ID', async () => {
            const res = await request(app).get('/api/properties/not-a-number');
            expect(res.status).toBe(400);
            expect(res.body).toEqual({ error: 'Invalid ID format. Must be a numeric identifier.' });
        });

        test('returns 500 on database error', async () => {
            jest.spyOn(console, 'error').mockImplementation(() => {});
            db.query.mockRejectedValueOnce(new Error('DB timeout'));
            const res = await request(app).get('/api/properties/42');
            expect(res.status).toBe(500);
            expect(res.body).toEqual({ error: 'Internal server database error.' });
            console.error.mockRestore();
        });
    });

    describe('GET /api/properties/:id/openhouses', () => {
        test('returns 200 with ordered open houses array', async () => {
            const mockOpenHouses = [
                { id: 1, L_ListingID: 99001, OpenHouseDate: '2026-12-05', OH_StartTime: '10:00:00' },
                { id: 2, L_ListingID: 99001, OpenHouseDate: '2026-12-06', OH_StartTime: '13:00:00' },
            ];
            db.query
                .mockResolvedValueOnce([[{ id: 42, L_ListingID: 99001 }]])
                .mockResolvedValueOnce([mockOpenHouses]);

            const res = await request(app).get('/api/properties/42/openhouses');
            expect(res.status).toBe(200);
            expect(res.body).toEqual(mockOpenHouses);
        });

        test('returns 200 with empty array when property has no open houses', async () => {
            db.query
                .mockResolvedValueOnce([[{ id: 42, L_ListingID: 99001 }]])
                .mockResolvedValueOnce([[]]);

            const res = await request(app).get('/api/properties/42/openhouses');
            expect(res.status).toBe(200);
            expect(res.body).toEqual([]);
        });

        test('returns 404 when property is not found', async () => {
            db.query.mockResolvedValueOnce([[]]);
            const res = await request(app).get('/api/properties/999999/openhouses');
            expect(res.status).toBe(404);
            expect(res.body).toEqual({ error: 'Property not found.' });
        });

        test('returns 400 for non-numeric ID', async () => {
            const res = await request(app).get('/api/properties/abc/openhouses');
            expect(res.status).toBe(400);
            expect(res.body).toEqual({ error: 'Invalid ID format. Must be a numeric identifier.' });
        });

        test('returns 500 on database error', async () => {
            jest.spyOn(console, 'error').mockImplementation(() => {});
            db.query.mockRejectedValueOnce(new Error('DB failure'));
            const res = await request(app).get('/api/properties/42/openhouses');
            expect(res.status).toBe(500);
            expect(res.body).toEqual({ error: 'Internal server database error.' });
            console.error.mockRestore();
        });
    });
});