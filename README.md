# JobHunter - Upwork Proposal Generator

A NestJS backend application that integrates with Upwork and Claude AI to automatically generate compelling freelance proposals.

## Features

- **User Authentication** – JWT-based registration and login
- **Upwork Integration** – OAuth 2.0 connection and job search via Upwork GraphQL API
- **AI Proposal Generation** – Personalized proposals powered by Anthropic's Claude
- **Proposal Management** – Save, list, and delete generated proposals
- **Role-Based Access Control** – USER and ADMIN roles

## Tech Stack

- **Framework:** NestJS 11 (TypeScript)
- **Database:** MongoDB with Mongoose
- **Authentication:** Passport.js + JWT
- **AI:** Anthropic Claude API (`claude-opus-4-6`)
- **HTTP Client:** Axios

---

## Prerequisites

- **Node.js** v18 or higher
- **npm** v9 or higher
- **MongoDB** v6 or higher (local or cloud, e.g. MongoDB Atlas)
- **Anthropic API Key** – from [console.anthropic.com](https://console.anthropic.com)
- **Upwork Developer Account** – for OAuth credentials (optional, needed for proposal generation)

---

## Getting Started

### 1. Clone the repository

```bash
git clone <repository-url>
cd JobHunter
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy the example environment file and fill in your values:

```bash
cp .env.example .env
```

Edit `.env`:

```env
# App
PORT=3000
NODE_ENV=development

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=7d

# Upwork API (OAuth 2.0)
UPWORK_CLIENT_ID=your-upwork-client-id
UPWORK_CLIENT_SECRET=your-upwork-client-secret
UPWORK_CALLBACK_URL=http://localhost:3000/api/v1/upwork/callback

# Anthropic Claude API
ANTHROPIC_API_KEY=your-anthropic-api-key

# Database (MongoDB)
MONGODB_URI=mongodb://localhost:27017/jobhunter
```

> **MongoDB Atlas (cloud):** Replace `MONGODB_URI` with your Atlas connection string:
> ```
> MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/jobhunter
> ```

### 4. Start MongoDB (local)

If you are running MongoDB locally:

```bash
# macOS (Homebrew)
brew services start mongodb-community

# Ubuntu / Debian
sudo systemctl start mongod

# Docker
docker run -d -p 27017:27017 --name mongodb mongo:latest
```

### 5. Run the application

```bash
# Development (hot-reload)
npm run start:dev

# Production
npm run build
npm run start:prod
```

The API will be available at `http://localhost:3000/api/v1`.

---

## API Endpoints

### Health Check

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/` | Application health check |

### Authentication

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/auth/register` | Register a new user |
| POST | `/api/v1/auth/login` | Login and receive JWT token |

**Register example:**
```json
POST /api/v1/auth/register
{
  "email": "user@example.com",
  "password": "password123",
  "fullName": "Jane Doe",
  "title": "Full Stack Developer",
  "skills": ["TypeScript", "Node.js", "React"],
  "hourlyRate": 75
}
```

**Login example:**
```json
POST /api/v1/auth/login
{
  "email": "user@example.com",
  "password": "password123"
}
```

Response includes `access_token` — use it as `Authorization: Bearer <token>` for all protected routes.

### Users (JWT required)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/users/profile` | Get current user profile |
| PUT | `/api/v1/users/profile` | Update current user profile |
| GET | `/api/v1/users` | List all users (Admin only) |
| GET | `/api/v1/users/:id` | Get user by ID |
| PUT | `/api/v1/users/:id` | Update user by ID |

### Upwork Integration (JWT required)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/upwork/connect` | Redirect to Upwork OAuth |
| GET | `/api/v1/upwork/callback` | Handle OAuth callback |
| GET | `/api/v1/upwork/jobs?query=...` | Search Upwork jobs |
| GET | `/api/v1/upwork/jobs/:jobId` | Get job details |

### Proposals (JWT required)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/proposals/generate` | Generate AI proposal |
| GET | `/api/v1/proposals` | List user proposals |
| GET | `/api/v1/proposals/:id` | Get proposal by ID |
| DELETE | `/api/v1/proposals/:id` | Delete a proposal |

**Generate proposal example:**
```json
POST /api/v1/proposals/generate
{
  "jobId": "~01234567890abcdef",
  "bidAmount": 500,
  "tone": "professional",
  "additionalContext": "I have built 3 similar e-commerce platforms."
}
```

---

## Running Tests

```bash
# Unit tests
npm run test

# Unit tests with watch mode
npm run test:watch

# Test coverage report
npm run test:cov

# End-to-end tests
npm run test:e2e
```

---

## Project Structure

```
src/
├── auth/               # Authentication (register, login, JWT strategies)
├── common/             # Guards, decorators
├── proposals/          # Proposal generation and management
│   ├── proposal.schema.ts   # Mongoose schema
│   └── proposals.service.ts # Business logic + Claude AI integration
├── upwork/             # Upwork OAuth and job search
├── users/              # User management
│   └── user.schema.ts       # Mongoose schema
├── app.module.ts       # Root module (MongoDB connection)
└── main.ts             # Application entry point
```

---

## Environment Variables Reference

| Variable | Required | Description |
|----------|----------|-------------|
| `PORT` | No | Server port (default: 3000) |
| `NODE_ENV` | No | Environment: `development` or `production` |
| `JWT_SECRET` | Yes | Secret key for signing JWT tokens |
| `JWT_EXPIRES_IN` | No | JWT expiry duration (default: `7d`) |
| `MONGODB_URI` | Yes | MongoDB connection URI |
| `ANTHROPIC_API_KEY` | Yes | Anthropic API key for Claude |
| `UPWORK_CLIENT_ID` | Yes* | Upwork OAuth client ID |
| `UPWORK_CLIENT_SECRET` | Yes* | Upwork OAuth client secret |
| `UPWORK_CALLBACK_URL` | Yes* | Upwork OAuth callback URL |

*Required only if using Upwork integration and proposal generation.
