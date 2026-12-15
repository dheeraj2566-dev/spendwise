# SpendWise

SpendWise is a personal-finance tracker with a React dashboard and an Express/MongoDB API. It includes transaction tracking, analytics, monthly/category budgets, an India government schemes directory, and a long-term financial goals planner. All amounts are displayed in Indian rupees (INR).

## Requirements

- Node.js 20 or newer
- MongoDB running locally (or a MongoDB connection string)

## Run locally

1. In `backend`, copy `.env.example` to `.env`.
2. Set `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`.
   - Use a unique random `JWT_SECRET` of at least 32 characters. For example, run `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` and copy the output.
   - `ADMIN_EMAIL` and `ADMIN_PASSWORD` bootstrap the administrator. Use a strong password. The configured email receives the admin role; changing the password in the environment does not reset an existing account's password.
   - On first startup, unowned transactions and legacy monthly budgets are assigned to that administrator. Legacy budget amounts are retained as spending limits.
3. In `frontend`, copy `.env.example` to `.env` and adjust `VITE_API_URL` if the API is not at `http://localhost:5000/api`.
4. Open a terminal in `backend` and run:

   ```sh
   npm install
   npm run dev
   ```

5. Open a second terminal in `frontend` and run:

   ```sh
   npm install
   npm run dev
   ```

6. Visit `http://localhost:5173`, sign in with the configured admin credentials, or create a user account.

## Authentication and data ownership

- Passwords are hashed with bcrypt; API sessions use signed JWT bearer tokens.
- Every transaction and budget is scoped to the authenticated MongoDB user ID. Saved schemes are stored per user. Users cannot read or modify another user's records.
- Financial goals and their contribution histories are scoped to the authenticated user. Goal contributions are planning records only: SpendWise does not initiate bank transfers or include them as transaction expenses.
- Scheme directory entries are shared and read-only for ordinary users. Scheme create, update, and delete operations require the configured administrator.
- Keep `.env` private. Do not use the example secret or a default administrator password in a deployed environment.

## API

Public:

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/health`

Authenticated routes require `Authorization: Bearer <token>`:

- `GET/POST /api/transactions`
- `GET/PUT/DELETE /api/transactions/:id`
- `GET /api/transactions/export` — CSV export for the signed-in user
- `GET /api/dashboard` — summary, recent transactions, and charts for the signed-in user
- `GET /api/dashboard/analytics?year=YYYY`
- `GET/POST/PUT /api/budgets`
- `PUT/DELETE /api/budgets/:id`
- `GET /api/budgets/history`
- `GET /api/reports?month=M&year=YYYY`
- `GET/POST /api/goals` — list the signed-in user's goals and create a goal
- `GET/PUT/DELETE /api/goals/:id` — retrieve, update, or delete an owned goal
- `POST /api/goals/:id/contributions` — add a dated savings contribution
- `GET /api/schemes` and `GET /api/schemes/:id`
- `GET /api/schemes/saved`
- `POST/DELETE /api/schemes/:id/save`
- Admin only: `POST /api/schemes`, `PUT/DELETE /api/schemes/:id`

`PUT /api/budgets?month=M&year=YYYY` remains supported for the original monthly-budget interface; `amount` is accepted as an alias for `monthlyLimit`.

Financial goals support the predefined categories and High/Medium/Low priorities. Target dates must follow the start date and be within 10 years. Monthly requirements are calculated from the remaining amount and whole months to the target date; the budget planner also shows the combined monthly goal requirement beside planned and actual spending.

Run backend unit tests with `npm test` from the `backend` folder.

The scheme directory is seeded with source-linked summaries from the [Stand-Up India portal](https://www.standupmitra.in/Home/SUISchemes) and the [National Scholarship Portal](https://scholarships.gov.in/All-Scholarships). Check current eligibility, deadlines, and application requirements on the official sources before applying.

The frontend and backend are maintained in separate folders.
## Dashboard Features

- View total income and expenses.
- Track monthly budgets.
- Monitor budget utilization.
- View financial summaries.