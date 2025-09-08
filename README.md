# Practice Credits - Single Page Application Plan

## 📋 Project Overview

A full-stack application to track a 10-year-old's pocket money with React frontend, Express backend, hosted on AWS using CDK.

## 🏗️ Architecture Overview

### Technology Stack

- **Frontend**: React with TypeScript
- **Backend**: Express.js with TypeScript
- **Database**: SQLite stored in S3
- **Authentication**: Google OAuth with AWS Cognito
- **Infrastructure**: AWS CDK
- **Hosting**: Lambda + API Gateway + S3 + CloudFront

### AWS Architecture

```
CloudFront → S3 (Static Assets) → API Gateway → Lambda (Express App) → S3 (SQLite DB)
                                              ↓
                                    Cognito Identity Pool (Google Auth)
```

## 📁 Project Structure Plan

```
practice-credits/
├── packages/
│   ├── frontend/                 # React SPA
│   │   ├── src/
│   │   │   ├── components/
│   │   │   ├── pages/
│   │   │   ├── services/
│   │   │   ├── hooks/
│   │   │   └── utils/
│   │   ├── public/
│   │   └── package.json
│   │
│   ├── backend/                  # Express API
│   │   ├── src/
│   │   │   ├── routes/
│   │   │   ├── middleware/
│   │   │   ├── services/
│   │   │   ├── models/
│   │   │   └── utils/
│   │   └── package.json
│   │
│   └── infrastructure/           # AWS CDK
│       ├── lib/
│       │   ├── frontend-stack.ts
│       │   ├── backend-stack.ts
│       │   └── auth-stack.ts
│       ├── bin/
│       └── package.json
│
├── package.json                  # Root package.json
├── lerna.json                    # Monorepo config
└── README.md
```

## 🔄 Development Phases

### Phase 1: Project Setup & Infrastructure (Week 1)

1. **Initialize Monorepo**
   - Set up Lerna/Yarn workspaces
   - Configure TypeScript
   - Set up ESLint/Prettier

2. **CDK Infrastructure Setup**
   - Create AWS CDK project
   - Set up basic stacks (Auth, Backend, Frontend)
   - Configure development environment

3. **Authentication Setup**
   - Configure Google OAuth application
   - Set up AWS Cognito Identity Pool
   - Implement federated authentication

### Phase 2: Backend Development (Week 2)

1. **Express API Setup**
   - Initialize Express with TypeScript
   - Set up middleware (CORS, auth, logging)
   - Configure SQLite database connection

2. **Database Schema**

   ```sql
   -- Users table
   CREATE TABLE users (
     id TEXT PRIMARY KEY,
     google_id TEXT UNIQUE,
     email TEXT,
     name TEXT,
     role TEXT CHECK(role IN ('admin', 'user')),
     created_at DATETIME DEFAULT CURRENT_TIMESTAMP
   );

   -- Transactions table
   CREATE TABLE transactions (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     user_id TEXT,
     amount DECIMAL(10,2),
     type TEXT CHECK(type IN ('earned', 'spent')),
     category TEXT,
     description TEXT,
     date DATE,
     created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
     FOREIGN KEY (user_id) REFERENCES users (id)
   );

   -- Categories table
   CREATE TABLE categories (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     name TEXT UNIQUE,
     type TEXT CHECK(type IN ('income', 'expense')),
     color TEXT
   );
   ```

3. **API Endpoints**
   - Authentication endpoints
   - User management
   - Transaction CRUD operations
   - Balance calculations
   - Reporting endpoints

### Phase 3: Frontend Development (Week 3)

1. **React App Setup**
   - Initialize React with TypeScript
   - Set up routing (React Router)
   - Configure state management (Context API or Redux Toolkit)

2. **Core Components**
   - Authentication components
   - Dashboard with balance overview
   - Transaction form (add/edit)
   - Transaction list with filtering
   - Simple reporting/charts

3. **User Interface**
   - Kid-friendly design with bright colors
   - Simple navigation
   - Mobile-responsive design
   - Basic animations for engagement

### Phase 4: Integration & Testing (Week 4)

1. **Integration**
   - Connect frontend to backend APIs
   - Implement authentication flow
   - Test user permissions (admin vs user)

2. **Testing**
   - Unit tests for backend services
   - Integration tests for API endpoints
   - Frontend component tests
   - End-to-end testing

3. **Deployment**
   - Deploy infrastructure using CDK
   - Set up CI/CD pipeline
   - Configure monitoring and logging

## 🔒 Authentication & Authorization

### User Roles

- **Admin**: Can view all transactions, add/edit/delete transactions, manage user
- **User**: Can only view their own transactions (read-only for the 10-year-old)

### Security Implementation

- Google OAuth for authentication
- JWT tokens for API authorization
- Role-based access control
- Input validation and sanitization

## 💾 Database Strategy

### SQLite in S3 Approach

1. **Read Operations**: Download SQLite file from S3, query locally
2. **Write Operations**: Lock mechanism to prevent conflicts, upload updated file
3. **Backup Strategy**: Versioned S3 objects for data recovery
4. **Considerations**: Handle concurrent access, implement retry logic

## 🎨 Features Roadmap

### MVP Features

- [ ] Google authentication
- [ ] Add/view transactions
- [ ] Current balance display
- [ ] Basic transaction categories
- [ ] Simple transaction history

### Future Enhancements

- [ ] Goal setting and tracking
- [ ] Allowance automation
- [ ] Spending insights/charts
- [ ] Photo receipts
- [ ] Reward achievements
- [ ] Export functionality

## 🚀 Deployment Strategy

### Development Environment

- Local development with hot reloading
- Mock authentication for development
- Local SQLite file

### Production Environment

- CloudFront distribution
- Lambda@Edge for API
- S3 for static assets and database
- Cognito for authentication
- CloudWatch for monitoring

## 📊 Monitoring & Analytics

- CloudWatch for application logs
- Error tracking with CloudWatch Alarms
- Usage analytics for feature adoption
- Performance monitoring

## 🛠️ Getting Started

1. **Prerequisites**
   - Node.js 18+ installed
   - AWS CLI configured
   - AWS CDK CLI installed
   - Google Cloud Console access for OAuth setup

2. **Initial Setup**

   ```bash
   # Clone and setup the monorepo
   npm install
   npm run bootstrap

   # Deploy infrastructure
   cd packages/infrastructure
   npm run deploy:dev

   # Start development servers
   npm run dev
   ```

3. **Development Workflow**
   - Frontend runs on `http://localhost:3000`
   - Backend API runs on `http://localhost:3001`
   - Hot reloading enabled for both frontend and backend

## 📝 Progress Tracking

- [ ] Phase 1: Project Setup & Infrastructure
- [ ] Phase 2: Backend Development
- [ ] Phase 3: Frontend Development
- [ ] Phase 4: Integration & Testing

---

_Last updated: August 23, 2025_
