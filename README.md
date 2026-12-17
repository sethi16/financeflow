# FinanceFlow

Personal finance web app. React + Tailwind CSS frontend, Django REST Framework backend, MySQL database, JWT authentication.

## Features

- **Accounts and login:** sign up, log in, JWT with automatic token refresh, change password, currency setting (EUR, USD, GBP, INR)
- **Transactions:** income and expenses with category, account, date and repeat frequency; search, filters, sorting, pagination, CSV export
- **Accounts (wallets):** cash, bank, card and savings with live balances
- **Budgets:** monthly limit per category with ok / warning (80%) / over status
- **Savings goals:** target, deadline, add savings, monthly amount needed
- **Expense calculator:** live 50/30/20 analysis, weekly and yearly costs converted to monthly, goal timeline, "load from my transactions"
- **Dashboard and monthly report:** totals, savings rate, category split, 6-month trend, daily spending, month-over-month change, biggest expenses
- **Placeholder assets:** logo, icons, illustrations in `frontend/public/assets/`

## Folder structure

```
financeflow/
├── database/setup.sql
├── tools/generate_placeholders.py      regenerates the placeholder assets
├── backend/
│   ├── manage.py, requirements.txt, .env
│   ├── config/                         settings (CORS, throttling), urls
│   ├── accounts/                       users: register, login, profile, password
│   │   └── models.py                   Profile
│   └── finance/
│       ├── models.py                   Category, Account, Transaction, Budget, SavingsGoal
│       ├── serializers.py              all input validation
│       ├── calculator.py               50/30/20 logic
│       ├── views.py, urls.py
│       └── migrations/
└── frontend/
    ├── package.json, vite.config.js, tailwind.config.js
    ├── public/assets/                  placeholder SVG assets (logo, empty/, categories/)
    └── src/
        ├── api/client.js               axios, token refresh, error messages
        ├── context/AuthContext.jsx
        ├── components/                 Navbar, ConnectionBanner, SummaryCards, charts,
        │                               TransactionForm/List, BudgetCard, GoalCard,
        │                               EmptyState, CategoryIcon, Pagination
        ├── pages/                      Login, Register, Dashboard, Transactions, Accounts,
        │                               Budgets, Goals, Calculator, Reports, Profile
        └── utils/
```

## Data models

| Model | Fields | Rules |
|---|---|---|
| Profile | user (1:1), currency | created at sign up |
| Category | user, name, color | name unique per user, color must be `#RRGGBB` |
| Account | user, name, kind, opening_balance | name unique per user |
| Transaction | user, type, amount, category, account, description, date, frequency | amount > 0, date between 2000 and 1 year ahead, category and account must be yours |
| Budget | user, category, month, limit_amount | one per user, category and month; month stored as day 1 |
| SavingsGoal | user, name, target_amount, saved_amount, deadline | target > 0, deadline in the future, saved changes only through `/contribute/` |

Deleting a category or account keeps its transactions (they lose that link). Deleting a user removes everything they own.

## Setup

### 1. MySQL
```
mysql -u root -p < database/setup.sql
```
Change `change_me` in the file first and use the same password in `backend/.env`.

### 2. Backend
```
cd backend
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env              # Windows: copy .env.example .env, then edit the values
python manage.py migrate
python manage.py createsuperuser  # optional, for /admin
python manage.py runserver
```
`mysqlclient` needs MySQL client libraries. Ubuntu: `sudo apt install default-libmysqlclient-dev build-essential pkg-config`. macOS: `brew install mysql-client pkg-config`.

**Upgrading from the earlier version?** The easiest clean start is to drop the database and migrate again:
```
mysql -u root -p -e "DROP DATABASE financeflow; CREATE DATABASE financeflow CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
python manage.py migrate
```
If you want to keep your data, just run `python manage.py migrate`. If Django says your models have changes not reflected in migrations, run `python manage.py makemigrations` and then `migrate` again.

### 3. Frontend
```
cd frontend
npm install
npm run dev
```
Open http://localhost:5173. Vite forwards `/api` requests to Django on port 8000.

## API

All endpoints need `Authorization: Bearer <access token>` except register, login, refresh and health. Each user only sees their own data.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/auth/register/ | Create account (limited to 10 per hour per IP) |
| POST | /api/auth/login/ | Get access and refresh tokens (10 per minute) |
| POST | /api/auth/refresh/ | New access token |
| GET, PATCH | /api/auth/me/ | Profile; PATCH email or currency |
| POST | /api/auth/change-password/ | Change password |
| CRUD | /api/transactions/ | Query: `search`, `type`, `category`, `account`, `date_from`, `date_to`, `min_amount`, `max_amount`, `ordering`, `page`, `page_size` |
| GET | /api/transactions/export/ | CSV of the filtered list |
| CRUD | /api/categories/, /api/accounts/, /api/budgets/, /api/goals/ | Lists, create, edit, delete |
| POST | /api/goals/{id}/contribute/ | Add savings `{ "amount": "50.00" }` |
| GET | /api/dashboard/summary/?year=&month= | Totals, categories, trend, alerts, recent |
| GET | /api/reports/monthly/?year=&month= | Report with comparison, daily spend, top expenses |
| POST | /api/calculator/ | `{ monthly_income, items:[{name, amount, frequency, group}], goal_amount?, existing_savings? }` |
| GET | /api/calculator/prefill/ | Averages from the last 3 full months |
| GET | /api/health/ | Checks Django and MySQL |

## Validation

Every write goes through a serializer. Examples: amounts must be greater than zero and fit 10 digits plus 2 decimals; dates outside 2000 to one year ahead are rejected; ids of categories or accounts that belong to another user are rejected; duplicate names, budgets and emails return a clear message; bad filter values (dates, numbers, ordering) return 400 with the field name; passwords go through Django's validators; the calculator accepts at most 100 items and only known frequencies and groups. CSV cells starting with `=`, `+`, `-` or `@` are prefixed so spreadsheets do not run them as formulas.

## CORS

Only origins listed in `CORS_ALLOWED_ORIGINS` (default `localhost:5173` and `127.0.0.1:5173`) may call the API from a browser. Allowed methods: GET, POST, PUT, PATCH, DELETE, OPTIONS. Allowed headers: Authorization, Content-Type, Accept, Origin. Cookies are not used (`CORS_ALLOW_CREDENTIALS = False`). With `DEBUG=True` any local port is accepted. For production, set the real frontend URL in `.env` and use `DEBUG=False`.

## Troubleshooting

Open http://127.0.0.1:8000/api/health/ first.

| You see | Meaning | Fix |
|---|---|---|
| `{"status":"ok","database":"connected"}` | Django and MySQL are fine | Use `npm run dev` and open http://localhost:5173 |
| Page cannot load | Django is not running | `cd backend && python manage.py runserver` |
| `"MySQL not reachable: ..."` | Wrong values in `backend/.env` | Match DB_USER, DB_PASSWORD, DB_NAME with `database/setup.sql` and start MySQL |
| Error 500 on transactions or budgets | Tables missing | `python manage.py migrate` |
| Too many attempts (429) | Login or sign up rate limit | Wait a minute and try again |

Start **both** servers: Django on port 8000 and `npm run dev` on port 5173. Do not open `index.html` directly.

## Placeholder assets

See `frontend/public/assets/README.md`. They are vector placeholders drawn by a script, so replace them with your own artwork (same file names) before submitting.

Video links - https://youtu.be/9l5SSCoESTo
