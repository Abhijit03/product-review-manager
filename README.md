# Product Review Manager

Simple full-stack sample app (Node + Express + MySQL, vanilla JS frontend).

## Prerequisites:
- Node.js 14+
- MySQL server
- Optional: nodemon for development

## Setup:

1. Clone / place files under:
   c:\Users\DELL\Desktop\Product_Review_Manager\product-review-manager

2. Initialize database:
    - Edit database credentials in `backend/db/connection.js` or set environment variables:
       `DB_HOST`, `DB_USER`, `DB_PASSWORD` (or `DB_PASS`), `DB_NAME`
   - Run the schema SQL:
     Open a MySQL client and run:
       SOURCE path\\to\\product-review-manager\\database\\schema.sql;

   Example using command line:
     mysql -u root -p < "c:/Users/DELL/Desktop/Product_Review_Manager/product-review-manager/database/schema.sql"

3. Install backend dependencies:
   cd backend
   npm install

4. Start backend:
   npm run start
   or for development:
   npm run dev

5. Serve frontend:
   Open the html files in a browser directly (they call the backend on http://localhost:4000).
   For production use, serve frontend through a static server or integrate into Express.

## API Endpoints:

Products
- GET /api/products
- POST /api/products
- GET /api/products/:id
- PUT /api/products/:id
- DELETE /api/products/:id

Reviews
- POST /api/reviews/product/:productId
- PUT /api/reviews/:id
- DELETE /api/reviews/:id  (soft delete)
- GET /api/reviews/admin/pending
- POST /api/reviews/:id/approve
- POST /api/reviews/:id/reject
- POST /api/reviews/:id/spam

## Spam Filtering:
- Uses backend middleware to auto-detect bad words, short text (<10 chars), repeated words (6+ same word)
- If detected: review stored with is_spam=1 and status='rejected'

## Notes:
- Rating averages are computed in the product queries using only approved & non-deleted reviews.
- This is a demo with minimal security. Add authentication, input sanitation, prepared statements and production configuration before real-world use.

## Publishing to GitHub

1. Create a new repository on GitHub (via website or `gh` CLI). Do NOT include a README or .gitignore there (we already have them).

2. From this project root run:

```powershell
git init
git add .
git commit -m "Initial commit: Product Review Manager"
# replace <your-remote-url> with the HTTPS or SSH URL from GitHub
git remote add origin <your-remote-url>
git push -u origin main
```

3. If your local branch is `master` instead of `main`, either rename it or push explicitly:

```powershell
git branch -M main
git push -u origin main
```

4. Keep secrets out of the repo: add credentials to a local `.env` and list it in `.gitignore` (already included).

If you want, I can create the GitHub repo for you using the `gh` CLI (if installed), or run the git commands locally to initialize the repo and make the first commit.