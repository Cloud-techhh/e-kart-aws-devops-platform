# Kart — Production-Grade Full-Stack E-Commerce Platform

Kart is a modern, modular, full-stack e-commerce web application built with **FastAPI**, **PostgreSQL**, **SQLAlchemy 2.x**, **Alembic**, and **React (Vite)**. Designed with clean architectural separation, robust database migrations, JWT authentication, role-based authorization, inventory transaction safety, and a responsive UI.

---

## 🚀 Key Features

### 🛍️ Customer Experience
- **Dynamic Homepage**: Hero banners, categorized department shortcuts, featured products, and trending items.
- **Product Catalog & Discovery**: Full-text search, category filtering, price range boundaries, stock availability filter, and multi-option sorting (Newest, Price Asc/Desc, Popular).
- **Product Showcase**: Multi-image galleries with live zoom/thumbnails, real-time stock levels, and verified customer review summaries.
- **Cart Management**: Real-time stock validation, secure price/total calculations performed strictly on the backend, quantity steppers, and single-click removal.
- **Address Book**: Full address CRUD with default shipping destination assignment.
- **End-to-End Checkout**: Atomic multi-item order placement, price snapshotting at purchase time, stock deduction, and simulated Cash on Delivery (COD) / Online payment gateways.
- **Order Tracking & History**: Status lifecycle tracking (`pending` → `confirmed` → `shipped` → `delivered` → `cancelled`), order cancellation with automatic inventory replenishment.
- **Ratings & Reviews**: 1–5 star rating submissions, comments, and average rating aggregations.

### 🛡️ Admin Dashboard & Management
- **Analytics Overview**: High-level KPIs including total revenue, total orders, registered user counts, live order status counts, and low-stock product alerts.
- **Product Management**: Create, edit, delete catalog items, configure brands, pricing, stock levels, and multiple image URLs.
- **Category Taxonomy**: Add, modify, and delete categories with live product count badges.
- **Order Fulfillment**: Track all global orders with live status mutation controls (`pending`, `confirmed`, `shipped`, `delivered`, `cancelled`).
- **User Management**: Inspect registered users and toggle access levels between `customer` and `admin`.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Backend** | Python 3.10+, FastAPI, SQLAlchemy 2.x (Declarative Base), Pydantic v2, Alembic, Uvicorn, Passlib (Bcrypt), Python-Jose (JWT) |
| **Database** | PostgreSQL with strict foreign keys, indexes, and unique constraints |
| **Frontend** | React 18, Vite, React Router v6, Axios, Lucide Icons, Custom Design System CSS |
| **Security** | Hashed passwords (Bcrypt), Bearer JWT tokens, role-based access dependencies, user ownership checks |

---

## 📁 Project Structure

```text
ecommerce/
├── backend/
│   ├── app/
│   │   ├── dependencies/        # Auth & Role verification dependencies
│   │   │   └── auth.py
│   │   ├── models/              # SQLAlchemy 2.x DB Models
│   │   │   ├── address.py
│   │   │   ├── cart.py
│   │   │   ├── category.py
│   │   │   ├── order.py
│   │   │   ├── payment.py
│   │   │   ├── product.py
│   │   │   ├── review.py
│   │   │   └── user.py
│   │   ├── routers/             # Feature-based API endpoints
│   │   │   ├── addresses.py
│   │   │   ├── admin.py
│   │   │   ├── auth.py
│   │   │   ├── cart.py
│   │   │   ├── categories.py
│   │   │   ├── orders.py
│   │   │   ├── payments.py
│   │   │   ├── products.py
│   │   │   ├── reviews.py
│   │   │   └── users.py
│   │   ├── schemas/             # Pydantic v2 validation schemas
│   │   ├── services/            # Core business logic layer
│   │   ├── utils/               # Settings & Password/JWT security
│   │   ├── database.py          # SessionLocal & Base declaration
│   │   ├── main.py              # FastAPI app & CORS configuration
│   │   └── seed.py              # Database populator script
│   ├── alembic/                 # Migration environment & versions
│   ├── alembic.ini              # Alembic config
│   ├── requirements.txt         # Python package dependencies
│   ├── .env                     # Local environment settings
│   └── .env.example             # Template environment file
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/          # Navbar, Footer, Modal, Toast, RatingStars, ProtectedRoute, AdminRoute
│   │   │   └── product/         # ProductCard, ProductFilter, ProductImageGallery
│   │   ├── context/             # AuthContext, CartContext, ToastContext
│   │   ├── pages/               # Home, Products, Detail, Cart, Checkout, Orders, Admin...
│   │   ├── services/            # Axios API wrappers (authService, productService, etc.)
│   │   ├── App.jsx              # Routing & Provider setup
│   │   ├── main.jsx             # React DOM root entry
│   │   └── index.css            # Custom responsive design system
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── .env
│   └── .env.example
│
├── README.md
└── .gitignore
```

---

## ⚙️ Environment Variables

### Backend Configuration (`ecommerce/backend/.env`)
```ini
DATABASE_HOSTNAME=localhost
DATABASE_PORT=5432
DATABASE_NAME=ecommerce_db
DATABASE_USERNAME=postgres
DATABASE_PASSWORD=YOUR_POSTGRES_PASSWORD

SECRET_KEY=YOUR_RANDOM_SECRET_KEY
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
CORS_ORIGINS=http://localhost:5173
```

### Frontend Configuration (`ecommerce/frontend/.env`)
```ini
VITE_API_URL=http://localhost:8000/api
```

---

## 🚀 Getting Started & Setup Guide

### 1. Prerequisites
- **Python 3.10+**
- **Node.js 18+** and **npm**
- **PostgreSQL Server** installed and running

Create the PostgreSQL database if not already created:
```sql
CREATE DATABASE ecommerce_db;
```

---

### 2. Backend Setup

Open a terminal and navigate to the backend folder:

```bash
cd ecommerce/backend

# Create virtual environment
python -m venv .venv

# Activate virtual environment
# Windows (PowerShell):
.venv\Scripts\Activate.ps1
# Windows (CMD):
.venv\Scripts\activate.bat
# Linux/macOS:
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run database migrations
alembic upgrade head

# Seed initial categories, demo products, admin, and test customer
python -m app.seed

# Start FastAPI development server
uvicorn app.main:app --reload --port 8000
```

The backend server is now running at **`http://localhost:8000`**.
- Swagger API Docs: **`http://localhost:8000/docs`**
- Redoc API Docs: **`http://localhost:8000/redoc`**

---

### 3. Frontend Setup

Open a separate terminal window and navigate to the frontend folder:

```bash
cd ecommerce/frontend

# Install dependencies
npm install

# Start Vite dev server
npm run dev
```

The frontend application is now running at **`http://localhost:5173`**.

---

## 🔑 Pre-seeded Demo Credentials

| Role | Email | Password | Access |
|---|---|---|---|
| **Admin** | `admin@kart.com` | `Admin@123` | Full Admin Dashboard, Product/Order/User Management |
| **Customer** | `john@example.com` | `Password@123` | Customer Storefront, Cart, Checkout, Order History, Reviews |

---

## 📦 Alembic Database Migrations Reference

- **Apply all pending migrations:**
  ```bash
  alembic upgrade head
  ```
- **Create a new auto-detected migration:**
  ```bash
  alembic revision --autogenerate -m "add_new_field"
  ```
- **Roll back the latest migration:**
  ```bash
  alembic downgrade -1
  ```

---

## 🧪 Testing the Complete Purchase Flow

1. Open **`http://localhost:5173`** in your browser.
2. Click **Login** and sign in as `john@example.com` / `Password@123`.
3. Browse products, use filters/search, click a product to view details and image galleries.
4. Select quantity and click **Add to Shopping Cart**.
5. Navigate to **Cart**, review quantities/subtotals, and click **Proceed to Checkout**.
6. Choose the default delivery address or add a new address.
7. Select **Test Online Payment** or **Cash on Delivery**, and click **Place Your Order**.
8. You will be redirected to the **Order Confirmation** page displaying purchased items at their locked-in price snapshot.
9. Log in as `admin@kart.com` / `Admin@123` to view live revenue analytics on the **Admin Dashboard** (`/admin`) and transition order status to `shipped` or `delivered`.

---

## 📄 License
This project is created for educational and resume demonstration purposes. All rights reserved.
