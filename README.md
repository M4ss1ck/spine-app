# Spine App

A book tracking application built with [Payload CMS](https://payloadcms.com/) and [Next.js](https://nextjs.org/). Track your reading progress, manage your book collection, and organize books into series.

## Tech Stack

- **Framework:** Next.js 15 with App Router
- **CMS:** Payload CMS 3.x
- **Database:** PostgreSQL 16
- **Object Storage:** MinIO (S3-compatible)
- **Styling:** Tailwind CSS
- **Package Manager:** pnpm

## Local Development

### Prerequisites

- [Node.js](https://nodejs.org/) 22.x or later
- [pnpm](https://pnpm.io/) (recommended) or npm
- [Docker](https://www.docker.com/) and Docker Compose

### Option 1: Full Docker Setup (Recommended)

The easiest way to get started is using Docker Compose, which sets up the app, PostgreSQL, and MinIO automatically.

1. Clone the repository:

   ```bash
   git clone <your-repo-url>
   cd spine-app
   ```

2. Copy the environment variables:

   ```bash
   cp .env.example .env
   ```

3. Start all services:

   ```bash
   docker-compose up -d
   ```

4. Open [http://localhost:3000](http://localhost:3000) and create your first admin user.

**Services:**

| Service       | URL                                                        |
| ------------- | ---------------------------------------------------------- |
| App           | [http://localhost:3000](http://localhost:3000)             |
| Admin Panel   | [http://localhost:3000/admin](http://localhost:3000/admin) |
| PostgreSQL    | `localhost:5433`                                           |
| MinIO Console | [http://localhost:9011](http://localhost:9011)             |
| MinIO API     | `localhost:9010`                                           |

### Option 2: Docker for Services + Local App (Hot Reload)

For development with hot reload, run the database and MinIO in Docker while running the app locally.

1. Start only the database and MinIO:

   ```bash
   docker compose up -d db minio minio-init
   ```

2. Copy and adjust environment variables for local development:

   ```bash
   cp .env.example .env
   ```

   Update `.env` with local connection strings:

   ```bash
   DATABASE_URL=postgresql://postgres:postgres@localhost:5433/spine
   S3_ENDPOINT=http://localhost:9010
   ```

3. Install dependencies and start the dev server:

   ```bash
   pnpm install
   pnpm dev
   ```

4. Open [http://localhost:3000](http://localhost:3000) and create your first admin user.

### Option 3: Docker Compose Watch (Full Docker with File Sync)

For containerized development with automatic file syncing, use Docker Compose Watch:

```bash
docker compose up --watch
```

This watches your `./src` directory and syncs changes to the container, triggering a rebuild. When `package.json` or `pnpm-lock.yaml` changes, the image is rebuilt automatically.

## Environment Variables

| Variable               | Description                  | Default                 |
| ---------------------- | ---------------------------- | ----------------------- |
| `DATABASE_URL`         | PostgreSQL connection string | -                       |
| `PAYLOAD_SECRET`       | Secret key for Payload CMS   | -                       |
| `S3_ENDPOINT`          | MinIO/S3 endpoint URL        | `http://localhost:9000` |
| `S3_REGION`            | S3 region                    | `us-east-1`             |
| `S3_ACCESS_KEY_ID`     | S3 access key                | -                       |
| `S3_SECRET_ACCESS_KEY` | S3 secret key                | -                       |
| `S3_BUCKET`            | S3 bucket name for media     | `media`                 |
| `MINIO_ROOT_USER`      | MinIO admin username         | `minioadmin`            |
| `MINIO_ROOT_PASSWORD`  | MinIO admin password         | `minioadmin123`         |

## Collections

- **Users** - Authentication-enabled collection with admin panel access
- **Books** - Book entries with metadata, cover images, and reading status
- **Series** - Group books into series
- **ReadProgress** - Track reading progress per book per user
- **Media** - Uploads collection with S3 storage

## Deployment on Coolify

[Coolify](https://coolify.io/) is a self-hosted platform for deploying applications. Here's how to deploy Spine App:

### 1. Set Up PostgreSQL

1. In Coolify, go to **Resources** → **New** → **Database** → **PostgreSQL**
2. Configure the database:
   - Name: `spine-db`
   - Database: `spine`
   - Username: `postgres`
   - Password: (generate a secure password)
3. Deploy and note the internal connection URL (e.g., `postgresql://postgres:password@spine-db:5432/spine`)

### 2. Set Up MinIO (S3 Storage)

1. Go to **Resources** → **New** → **Service** → **MinIO**
2. Configure MinIO:
   - Set `MINIO_ROOT_USER` and `MINIO_ROOT_PASSWORD`
   - Expose port 9000 (API) and optionally 9001 (Console)
3. After deployment, access the MinIO Console and create a bucket named `media`
4. Set the bucket policy to public (or configure appropriate access)

### 3. Deploy the Application

1. Go to **Resources** → **New** → **Application**
2. Connect your Git repository
3. Configure build settings:
   - **Build Pack:** Dockerfile
   - **Dockerfile Location:** `Dockerfile`
4. Set environment variables:

   ```
   DATABASE_URL=postgresql://postgres:password@spine-db:5432/spine
   PAYLOAD_SECRET=your-super-secret-key-min-32-chars
   S3_ENDPOINT=http://minio:9000
   S3_REGION=us-east-1
   S3_ACCESS_KEY_ID=your-minio-user
   S3_SECRET_ACCESS_KEY=your-minio-password
   S3_BUCKET=media
   ```

5. Configure networking:
   - Set the exposed port to `3000`
   - Configure your domain/subdomain
6. Deploy!

### 4. Create Admin User

After deployment, visit your domain and follow the on-screen instructions to create your first admin user.

### Tips for Coolify Deployment

- Use Coolify's internal network names for service connections (e.g., `spine-db` instead of localhost)
- Generate a strong `PAYLOAD_SECRET` (at least 32 characters)
- For the S3 endpoint, use the internal Docker network address of MinIO
- Enable persistent volumes for PostgreSQL and MinIO data

## Scripts

| Command               | Description              |
| --------------------- | ------------------------ |
| `pnpm dev`            | Start development server |
| `pnpm build`          | Build for production     |
| `pnpm start`          | Start production server  |
| `pnpm lint`           | Run ESLint               |
| `pnpm test`           | Run all tests            |
| `pnpm test:int`       | Run integration tests    |
| `pnpm test:e2e`       | Run end-to-end tests     |
| `pnpm generate:types` | Generate Payload types   |

## License

MIT
