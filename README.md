ShopSphere is a Full-Stack e-commerce web application designed to provide customers with a smooth, secure, and user-friendly online shopping experience.
The platform allows user to explore products, search and filter categories, manage shopping carts, maintain wishlists, securely register and log in, and proceed through 
the checkout process.
ShopSphere also includes a dedicated Admin Dashboard with the role-based access control, allowing administrators to manage the platform separately from the customer-facing
shopping website.
The application follows a modular architecture, integrating a React frontend with a Python FastAPI backend and a PostgreSQL relational database.
Key Feature:
1. Responsive Homepage : Modern and user-friendly shopping interface.
2. Product Catelog : Browser products across different categories.
3. Product Search : Find Products using the search functionality.
4. Category filtering: Explore products based on categories.
5. Shopping Cart: Add, remove, and update product quantities.

Wishlist: Save favorite products for future purchases.

User Profile: Access customer account information.

Product Reviews & Ratings: Submit product reviews and ratings.

Shipping Information: Enter and validate delivery details.

Checkout Workflow: Manage cart items and proceed through checkout.

Notifications: Display user-friendly success and error messages.

🔐 Authentication & Security

User registration and login.

Email-based OTP verification.

Six-digit OTP verification.

OTP expiration after 5 minutes.

60-second OTP resend cooldown.

Maximum OTP verification attempts.

JWT-based authentication.

Protected API endpoints.

Role-based access control.

Secure password hashing using PBKDF2-HMAC-SHA256 with 600,000 iterations.

Token-based authorization using Axios interceptors.

Environment-based configuration for sensitive credentials.

CORS configuration for frontend-backend communication.

👨‍💻 Admin Dashboard

ShopSphere provides a separate administrative interface rather than mixing administrative functionality with the customer shopping experience.

Dedicated admin login workflow.

Separate admin dashboard route.

Role-based authorization.

Protected administrative access.

Separation of customer and administrator authentication flows.

Administrative interface for store management.

📦 Shopping & Order Management

Backend-integrated cart functionality.

Persistent cart and wishlist data for authenticated users.

Product quantity management.

Shipping address collection.

Customer contact information validation.

Order and order-item database models.

Product review management.

🛠️ Technology Stack

Category

Technologies

Frontend

React 19

Build Tool

Vite 8

Programming Languages

Python, JavaScript

Backend Framework

FastAPI

Database

PostgreSQL

ORM

SQLAlchemy 2.1

Authentication

JWT

Password Security

PBKDF2-HMAC-SHA256

API Communication

Axios, REST APIs

Email Verification

SMTP, Email OTP

UI Icons

Lucide React

Containerization

Docker, Docker Compose

Database Hosting

Neon PostgreSQL

Backend Deployment

Render

Frontend Deployment

Vercel

Version Control

Git, GitHub

🏗️ System Architecture

ShopSphere follows a client-server architecture.

             CUSTOMER / ADMIN
                    |
                    |
              React Frontend
               (React + Vite)
                    |
                    |
               Axios Client
                    |
                    |
                REST APIs
                    |
                    |
              FastAPI Backend
                    |
          ----------------------
          |          |         |
       Routers    Schemas    Security
          |          |         |
          ----------------------
                    |
                    |
               SQLAlchemy ORM
                    |
                    |
             PostgreSQL DB
                    |
                    |
              Neon Database

Architecture Explanation

Frontend: React handles the user interface, navigation, forms, product displays, and application state.

API Layer: Axios communicates with the backend through REST API requests.

Backend: FastAPI processes requests, validates data, applies business logic, and handles authentication.

Database: SQLAlchemy manages database operations and relationships.

Authentication: JWT tokens secure protected routes and API requests.

Deployment: Docker supports containerized development, while Render, Vercel, and Neon support cloud deployment.

📂 Project Structure

ShopSphere/
│
├── backend/
│   │
│   ├── app/
│   │   ├── models/
│   │   │   ├── user.py
│   │   │   ├── product.py
│   │   │   ├── cart_item.py
│   │   │   ├── wishlist_item.py
│   │   │   ├── order.py
│   │   │   ├── order_item.py
│   │   │   ├── product_review.py
│   │   │   ├── email_otp.py
│   │   │   └── password_reset_otp.py
│   │   │
│   │   ├── routers/
│   │   │   ├── auth.py
│   │   │   └── ...
│   │   │
│   │   ├── schemas/
│   │   ├── utils/
│   │   └── database.py
│   │
│   ├── main.py
│   ├── Dockerfile
│   └── requirements.txt
│
├── frontend/
│   │
│   ├── src/
│   │   ├── api/
│   │   │   ├── auth.js
│   │   │   └── ...
│   │   │
│   │   ├── App.jsx
│   │   ├── AuthPage.jsx
│   │   ├── ...
│   │
│   ├── public/
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── docker-compose.yml
├── .gitignore
└── README.md

Note: This is a representative project structure. Additional files and modules may exist in the repository.

🔄 Authentication Workflow

ShopSphere implements a secure email OTP-based authentication system.

User Registration

User enters registration details.

Frontend sends registration information to the backend.

Backend validates the submitted information.

A six-digit OTP is generated and sent to the registered email address.

User enters the OTP.

Backend verifies the OTP and its expiration.

After successful verification, the account is authenticated.

User Login

User enters email and password.

Backend validates the credentials.

Password verification is performed securely.

A JWT access token is generated after successful authentication.

Frontend stores the token in local storage.

Axios attaches the token to subsequent protected API requests.

Admin Authentication

Admin authentication is handled separately from customer registration.

Admin routes are identified independently.

Backend role-based authorization validates administrator privileges.

Unauthorized users cannot access protected admin resources.

🗄️ Database Design

ShopSphere uses PostgreSQL with SQLAlchemy ORM.

The main database entities include:

Model

Purpose

User

Stores customer and administrator account information

Product

Stores product details, pricing, categories, and availability

CartItem

Maintains customer shopping cart items

WishlistItem

Stores products saved by customers

Order

Maintains customer order information

OrderItem

Stores individual products associated with orders

ProductReview

Stores customer ratings and reviews

EmailOTP

Manages email verification OTPs

PasswordResetOTP

Supports password reset verification

Database Features

Relational database design.

SQLAlchemy ORM integration.

Model relationships and foreign keys.

Unique constraints for product reviews.

PostgreSQL support.

Neon cloud database integration.

🚀 Installation & Setup

Follow these steps to run ShopSphere locally.

Prerequisites

Install the following:

Python 3.10+

Node.js and npm

PostgreSQL

Git

Docker Desktop (optional)

1. Clone the Repository

git clone https://github.com/aakritisingh09/ShopSphere-ecommerce_website.git

cd ShopSphere-ecommerce_website

2. Backend Setup

Navigate to the backend directory:

cd backend

Create a virtual environment:

python -m venv venv

Activate the environment on Windows:

.\venv\Scripts\Activate.ps1

Install dependencies:

pip install -r requirements.txt

Configure the backend environment variables in your .env file according to the application's configuration.

Example configuration:

DATABASE_URL=your_postgresql_database_url
SECRET_KEY=your_secure_secret_key
ALGORITHM=HS256

Also configure the SMTP/email credentials required by the email OTP service.

Start the backend:

uvicorn main:app --reload

Backend URL:

http://127.0.0.1:8000

API documentation:

http://127.0.0.1:8000/docs

3. Frontend Setup

Open another terminal:

cd frontend

Install dependencies:

npm install

Create a .env file in the frontend directory:

VITE_API_URL=http://127.0.0.1:8000

Start the development server:

npm run dev

Frontend URL:

http://localhost:5173

🐳 Docker Setup

ShopSphere supports Docker-based development using Docker Compose.

Make sure Docker Desktop is running.

From the project root directory, execute:

docker compose up --build

To run containers in the background:

docker compose up -d --build

To stop the containers:

docker compose down

To view running containers:

docker compose ps

🌐 Deployment

ShopSphere uses cloud services for deployment and database hosting.

Component

Platform

Frontend

Vercel

Backend

Render

PostgreSQL Database

Neon

Source Code

GitHub

Deployment Process

Push the latest source code to GitHub.

Deploy the frontend using Vercel.

Deploy the backend using Render and its Docker configuration.

Configure the Neon PostgreSQL database connection.

Add required environment variables to the backend deployment.

Configure the frontend API URL using VITE_API_URL.

Configure production CORS origins.

Verify frontend-backend connectivity and database operations.

Important: Never commit .env files, database credentials, SMTP passwords, JWT secrets, or other sensitive information to GitHub.

🔒 Security Implementation

Security is an important part of ShopSphere's backend architecture.

Password hashing using PBKDF2-HMAC-SHA256.

JWT-based authentication.

Protected API endpoints.

Role-based access control.

Email OTP verification.

OTP expiration and attempt restrictions.

Input validation using Pydantic.

Database operations through SQLAlchemy ORM.

Environment variable management.

CORS configuration.

Separation of administrator and customer access.

💡 Technical Challenges & Solutions

1. Authentication and OTP Verification

Challenge: Implementing secure registration and login with email verification while preventing unauthorized access.

Solution: Developed an email OTP verification workflow with expiration, resend cooldown, and verification-attempt limits. Integrated JWT authentication for protected backend resources.

2. Customer and Admin Login Separation

Challenge: Preventing administrator accounts from being redirected to the customer shopping interface.

Solution: Implemented separate frontend route handling for admin pages and backend role-based authorization to distinguish administrator access from customer access.

3. Frontend and Backend Integration

Challenge: Maintaining consistent communication between React components and FastAPI endpoints.

Solution: Used Axios for centralized API communication and token attachment through request interceptors.

4. Database Integration

Challenge: Managing multiple related entities such as users, products, carts, wishlists, orders, and reviews.

Solution: Used SQLAlchemy ORM with PostgreSQL to organize database models, relationships, and constraints.

5. Deployment and Environment Configuration

Challenge: Configuring frontend, backend, and database services across separate hosting platforms.

Solution: Used Docker for containerization, Render for backend hosting, Vercel for frontend hosting, and Neon for PostgreSQL database hosting.

🔮 Future Enhancements

The following improvements can further expand the platform:

Integration of a secure online payment gateway such as Razorpay.

Complete order tracking and delivery management.

Advanced product recommendation system.

Enhanced admin analytics and reporting.

Coupon and discount management.

Product inventory alerts.

Automated order confirmation emails.

Improved automated testing.

Advanced product filtering and sorting.

Performance optimization and caching.

👩‍💻 Developer

Aakriti Singh

B.Tech – Computer Science and Engineering

Interested in Python Development, Full-Stack Development, Backend Engineering, and AI/ML.

GitHub: https://github.com/aakritisingh09

Project Repository: https://github.com/aakritisingh09/ShopSphere-ecommerce\_website

   
