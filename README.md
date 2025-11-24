# Backend API
## WhatsApp Order Management System

Express.js backend with TypeScript, Prisma ORM, and MySQL.

### Quick Start

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables (see `.env.example`)

3. Generate Prisma Client:
```bash
npm run prisma:generate
```

4. Run migrations:
```bash
npm run prisma:migrate
```

5. Seed database (optional):
```bash
npm run prisma:seed
```

6. Start development server:
```bash
npm run dev
```

### API Endpoints

Base URL: `http://localhost:5000/api/v1`

See `docs/06-api-documentation.md` for complete API documentation.

### Project Structure

```
backend/
├── src/
│   ├── config/          # Configuration files
│   ├── controllers/     # Request handlers
│   ├── middleware/      # Express middleware
│   ├── routes/          # API routes
│   ├── services/        # Business logic
│   ├── types/           # TypeScript types
│   ├── utils/           # Utility functions
│   ├── app.ts           # Express app setup
│   └── index.ts         # Entry point
├── prisma/
│   ├── schema.prisma    # Database schema
│   └── seed.ts          # Database seed
└── package.json
```

### Environment Variables

See `.env.example` for required environment variables.

### Database

Uses Prisma ORM with MySQL. Run migrations with:
```bash
npm run prisma:migrate
```

View database with Prisma Studio:
```bash
npm run prisma:studio
```

