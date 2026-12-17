# FinanceFlow

Personal finance web app: React + Tailwind CSS frontend, Django REST Framework backend, MySQL database, JWT authentication.

## Folder structure

```
financeflow/
├── database/setup.sql          MySQL database and user
├── backend/
│   ├── manage.py
│   ├── requirements.txt
│   ├── .env.example            copy to .env
│   ├── config/                 settings, urls, wsgi/asgi
│   ├── accounts/               register, login (JWT), current user
│   └── finance/                models, serializers, views, urls
└── frontend/
    ├── package.json, vite.config.js, tailwind.config.js
    └── src/
        ├── api/client.js       axios + token refresh
        ├── context/AuthContext.jsx
        ├── components/         Navbar, ProtectedRoute, SummaryCards,
        │                       SpendingChart, TrendChart, TransactionForm,
        │                       TransactionList, BudgetCard
        ├── pages/              Login, Register, Dashboard, Transactions, Budgets
        └── utils/format.js
```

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
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env            # then edit the values
python manage.py makemigrations accounts finance
python manage.py migrate
python manage.py createsuperuser   # optional, for /admin
python manage.py runserver
```
`mysqlclient` needs MySQL client libraries. Ubuntu: `sudo apt install default-libmysqlclient-dev build-essential pkg-config`. macOS: `brew install mysql-client pkg-config`.

### 3. Frontend
```
cd frontend
npm install
npm run dev
```
Open http://localhost:5173. Vite forwards `/api` requests to Django on port 8000.

## API

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/auth/register/ | Create account |
| POST | /api/auth/login/ | Get access + refresh token |
| POST | /api/auth/refresh/ | New access token |
| GET | /api/auth/me/ | Current user |
| CRUD | /api/transactions/ | Income and expenses (`?type=`, `?category=`, `?date_from=`, `?date_to=`) |
| CRUD | /api/categories/ | Categories |
| CRUD | /api/budgets/ | Monthly budgets (includes `spent`) |
| GET | /api/dashboard/summary/?year=&month= | Totals, spending by category, 6-month trend |

Every endpoint except register and login needs `Authorization: Bearer <access token>`, and each user only sees their own data.
