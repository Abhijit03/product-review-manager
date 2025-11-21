const request = require('supertest');
const app = require('../../server/src/app'); // Adjust the path as necessary

describe('Product Review Manager API', () => {
    it('should return a 200 status for the root endpoint', async () => {
        const response = await request(app).get('/');
        expect(response.status).toBe(200);
    });

    // Add more tests for specific routes and functionalities
    describe('Products', () => {
        it('should create a new product', async () => {
            const newProduct = {
                name: 'Test Product',
                description: 'This is a test product.',
                price: 99.99
            };

            const response = await request(app)
                .post('/api/products')
                .send(newProduct)
                .set('Accept', 'application/json');

            expect(response.status).toBe(201);
            expect(response.body).toHaveProperty('id');
        });

        // Additional tests for getting, updating, and deleting products
    });

    describe('Reviews', () => {
        it('should create a new review', async () => {
            const newReview = {
                productId: 1,
                rating: 5,
                comment: 'Excellent product!'
            };

            const response = await request(app)
                .post('/api/reviews')
                .send(newReview)
                .set('Accept', 'application/json');

            expect(response.status).toBe(201);
            expect(response.body).toHaveProperty('id');
        });

        // Additional tests for getting, updating, and deleting reviews
    });
});