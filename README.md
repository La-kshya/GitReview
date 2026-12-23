# GitReview AI

GitReview AI is a focused MVP: **GitHub login → select a repository → select an open PR → analyze its diff with OpenAI → view security issues, code smells, test recommendations, and the overall score**.

Choose **Live demo** on the sign-in page or visit `/demo/repositories` to explore the interface without GitHub or an AI key. Demo reviews use local sample data and reset on reload. Use Ctrl+K (Cmd+K on macOS) to switch pages. The theme preference is stored locally.

Dashboard and Review history summarize the latest 50 reviews for the signed-in user. History links open the current PR, not a historical snapshot. After running a review, **Code changes** shows a separate block for each file, with the path at the top and findings matched by file and new line number. The diff is not stored in the reviews table.

## Architecture

```text
gitreview-ai/
├── backend/
│   ├── src/
│   │   ├── config/           # Environment and PostgreSQL setup
│   │   ├── errors/           # Typed application errors
│   │   ├── interfaces/       # Application, domain, and database interfaces
│   │   ├── middleware/       # JWT, validation, and error handling
│   │   ├── repositories/     # PostgreSQL access
│   │   ├── services/         # GitHub, OpenAI, auth, and review use cases
│   │   ├── types/            # Domain type aliases
│   │   ├── utils/            # Encryption and async helpers
│   │   ├── app.ts            # Express composition root
│   │   └── server.ts         # Runtime entry point
│   ├── tests/                # Jest and Supertest tests
│   └── Dockerfile            # Builds API and bundles the Angular app
├── frontend/
│   ├── src/app/
│   │   ├── components/       # Views with separate templates and styles
│   │   ├── core/             # Authentication guard and HTTP interceptor
│   │   └── shared/           # API and demo services, domain interfaces
├── database/schema.sql       # PostgreSQL schema, indexes, and triggers
├── .github/workflows/ci.yml  # Test, build, and Docker validation
└── docker-compose.yml
```

Express serves the compiled Angular client and API from one origin, keeping OAuth and JWT cookies first-party without a separate proxy. Admin tools, notifications, complex analytics, monthly reports, and email are intentionally out of scope.

## Prerequisites

- Node.js 20.19 or later
- npm 10 or later
- Docker Desktop and Docker Compose
- A GitHub OAuth App
- An OpenAI API key

Both projects target TypeScript's rolling `ESNext` JavaScript version. New language features and APIs may require a newer Node.js version or browser, or an appropriate polyfill; upgrading TypeScript can also change the emitted JavaScript.

## GitHub OAuth setup

Create an OAuth App under **GitHub Settings → Developer settings → OAuth Apps**:

- Homepage URL for Docker: `http://localhost:8080`
- Authorization callback URL for Docker: `http://localhost:8080/api/auth/github/callback`
- For GitHub Enterprise Server, set `GITHUB_INSTANCE_URL` to the server's root URL (for example, `https://github.example.com`). The default is `https://github.com`.

The requested `read:user repo` scope is required to read private repositories and PR diffs. For a public-repository-only deployment, narrow the scope in `GitHubService`.

## Run locally with Docker

1. Copy `.env.example` to `.env` and fill in `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, and `OPENAI_API_KEY`. The callback and frontend URL defaults are already set for Docker Compose at port `8080`.
2. Generate and set strong local secrets:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

   Use the first value for `JWT_SECRET` and the second for `DATA_ENCRYPTION_KEY`.

3. Start the app and PostgreSQL:

   ```powershell
   docker compose up --build
   ```

4. Open `http://localhost:8080`, sign in with GitHub, choose a repository and open PR, then run an AI review.

To use another AI provider, set `OPENAI_BASE_URL` to any OpenAI-compatible Chat Completions endpoint (for example, OpenRouter `https://openrouter.ai/api/v1` or Ollama `http://host.docker.internal:11434/v1`), and set `OPENAI_API_KEY` and `OPENAI_MODEL` for that provider. Providers without API keys still need a placeholder value. The provider and model must support `json_schema` structured outputs.

For Databricks AI Gateway, configure these values in `.env`, using your Databricks token as the API key:

```dotenv
OPENAI_API_KEY=<your-databricks-token>
OPENAI_BASE_URL=https://dbc-b40437c6-87d6.cloud.databricks.com/ai-gateway/openai/v1
OPENAI_MODEL=model_service.models.1adp-gpt-5-4-mini
OPENAI_API_MODE=responses
DATABRICKS_AI_GATEWAY_REQUEST_TAGS={"registry_id":"personal"}
```

The configured model must support Responses API `json_schema` structured outputs. Reviews send PR metadata and diffs to the configured provider; only review repositories you are authorized to share with it.

If the provider uses a certificate from a private CA, `OPENAI_TLS_INSECURE=true` temporarily disables certificate verification for AI requests only. This exposes prompts, PR diffs, and the API key to interception, so use it only for local testing and switch back to a trusted CA certificate as soon as possible.

PostgreSQL data is retained in the `postgres-data` volume. The schema is applied automatically only when the database volume is first initialized. To stop the services, press Ctrl+C and run `docker compose down`.

Database SSL is controlled by `DATABASE_URL`, not `NODE_ENV`. The local Docker PostgreSQL container does not use SSL. For a hosted database, use the provider's connection URL and TLS settings; use `sslmode=verify-full` for certificate-verified TLS and configure the provider's CA certificate if needed. Append it with `?sslmode=verify-full`, or `&sslmode=verify-full` if the URL already contains query parameters.

### Optional source-development mode

For live frontend/backend editing, start PostgreSQL with `docker compose up postgres -d`, run `npm ci`, and start `npm run dev:backend` and `npm run dev:frontend` in separate terminals. In `.env`, set `GITHUB_CALLBACK_URL=http://localhost:3000/api/auth/github/callback` and `FRONTEND_URL=http://localhost:4200`; update the OAuth App callback to match.

## API

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/auth/github` | Create a signed OAuth state and return the GitHub authorization URL |
| `GET` | `/api/auth/github/callback` | Exchange the OAuth code and set an HTTP-only JWT cookie |
| `GET` | `/api/auth/me` | Return the authenticated GitHub profile |
| `POST` | `/api/auth/logout` | Clear the JWT cookie |
| `GET` | `/api/repositories` | Synchronize and list accessible repositories |
| `GET` | `/api/prs?repositoryId=...` | Synchronize open pull requests |
| `GET` | `/api/prs/:id` | Return a synchronized pull request |
| `GET` | `/api/reviews` | Return the user's 50 most recent review summaries |
| `POST` | `/api/reviews` | Analyze and persist a PR review |

Review request:

```json
{
  "repositoryId": "5b5aa024-b738-4f42-a9cf-b1f77dbbb354",
  "pullRequestNumber": 42
}
```

The AI response is schema-constrained and validated before persistence. Diffs are capped at 120,000 characters; the model is told when truncation occurs.

## Tests and builds

```powershell
npm test
npm run build
```

The backend suite uses Jest and Supertest. The Angular API client suite uses Jest with Angular's testing utilities.

The production frontend disables critical-CSS inlining so stylesheets load without inline event handlers, which Helmet's Content Security Policy blocks. Keep this setting when changing build optimizations; it is required for the local icon font and shared styles to apply in Docker.

## Security controls

- GitHub OAuth state is signed, short-lived, stored in an HTTP-only cookie, and compared on callback.
- Application authentication uses an eight-hour JWT in an HTTP-only cookie.
- GitHub access tokens are encrypted at rest with AES-256-GCM.
- Helmet, strict CORS, rate limiting, Zod validation, parameterized SQL, and ownership checks protect the API.
- Profile images are allowed from GitHub's avatar host and the configured GitHub instance; unavailable avatars show an account icon. Click the profile in the toolbar to log out.
- OpenAI receives bounded PR metadata and diff content; the system prompt treats diff text as untrusted input.
- Secrets are injected through environment variables; do not commit `.env`.

Rotate `JWT_SECRET` and `DATA_ENCRYPTION_KEY` through a controlled migration. Changing the encryption key without re-encrypting existing rows makes stored GitHub access tokens unreadable.

## Hosting a demo

For a short public demo, use a platform that can run the combined Docker image (for example, Render or Railway) plus its managed PostgreSQL offering. Configure the service to build with `backend/Dockerfile` from the repository root, set the required application environment variables in the platform dashboard, and run `database/schema.sql` once against the managed database. Register the service's HTTPS URL as the GitHub OAuth homepage and set its callback to `https://<demo-host>/api/auth/github/callback`. Keep demo access and API usage limited, and never put real secrets in the image or repository.

## CI/CD

The included GitHub Actions workflow installs locked dependencies, runs all tests, builds both applications, and verifies the combined Docker image. A demo host can be configured separately to redeploy the image after changes are merged.
