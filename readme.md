# Multi Tenant Project Backend

A Node.js/TypeScript backend with Express, MongoDB, Prisma, and full infrastructure setup.

## Features

- **Auth & RBAC** - JWT authentication, role-based access control
- **Tasks** - CRUD, assignment, priority, deadlines, status tracking
- **Projects** - Organization-scoped project management
- **Collaboration** - Comments, @mentions, threaded replies, activity feed
- **Notifications** - In-app + email (Resend) for assignments, mentions, comments, deadlines
- **Analytics** - Project progress, team productivity, dashboard summaries
- **Files** - Upload/download attachments (Multer, disk storage)
- **Infrastructure** - Redis caching, BullMQ queues, RabbitMQ messaging

## Quick Start

```bash
# Install dependencies
npm install

# Set up environment
cp .env.example .env

# Start with Docker
docker-compose -f infra/docker/compose.yml up -d

# Run tests
npm test
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server with hot reload |
| `npm test` | Run all tests |
| `npm run test:run` | Run tests once |

## Tech Stack

- **Runtime**: Node.js 20 + TypeScript
- **Framework**: Express 5
- **Database**: MongoDB (Mongoose) + Prisma
- **Cache**: Redis (ioredis)
- **Queue**: BullMQ
- **Messaging**: RabbitMQ (amqplib)
- **Email**: Resend
- **Testing**: Vitest + Supertest
- **Infra**: Docker, Kubernetes, Terraform, Nginx

## Project Structure

```
src/
├── config/       # DB, Redis, logger
├── controller/   # Route handlers
├── middleware/   # Auth, validation, cache, rate limit
├── model/        # Mongoose schemas
├── routes/       # Express routes
├── service/      # Business logic
├── validators/   # Zod schemas
└── __tests__/    # Test suites
```

## API Endpoints

| Route | Description |
|-------|-------------|
| `/api/users` | User auth & profile |
| `/api/organizations` | Org management & RBAC |
| `/api/projects` | Project CRUD |
| `/api/tasks` | Task management |
| `/api/comments` | Comments & replies |
| `/api/notifications` | In-app notifications |
| `/api/analytics` | Project & team analytics |
| `/api/attachments` | File upload/download |

## Deployment

```bash
# Docker Compose
docker-compose -f infra/docker/compose.yml up -d

# Kubernetes
kubectl apply -k infra/k8s/overlays/dev
kubectl apply -k infra/k8s/overlays/prod

# Terraform
cd infra/terraform && terraform init && terraform apply
```

## License

ISC