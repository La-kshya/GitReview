import { createApp } from './app.js';
import { createDatabase } from './config/database.js';
import { loadEnv } from './config/env.js';
import { AppRepository } from './repositories/app-repository.js';
import { AIReviewService } from './services/ai-review.service.js';
import { AuthService } from './services/auth.service.js';
import { GitHubService } from './services/github.service.js';
import { ReviewService } from './services/review.service.js';
import { TokenEncryption } from './utils/encryption.js';

const env = loadEnv();
const database = createDatabase(env.DATABASE_URL);
const repository = new AppRepository(database);
const encryption = new TokenEncryption(env.DATA_ENCRYPTION_KEY);
const githubService = new GitHubService(
    env.GITHUB_CLIENT_ID,
    env.GITHUB_CLIENT_SECRET,
    env.GITHUB_CALLBACK_URL,
    env.GITHUB_INSTANCE_URL
);
const aiService = new AIReviewService(
    env.OPENAI_API_KEY,
    env.OPENAI_MODEL,
    env.OPENAI_BASE_URL,
    env.OPENAI_TLS_INSECURE,
    env.OPENAI_API_MODE,
    env.DATABRICKS_AI_GATEWAY_REQUEST_TAGS
);
if (env.OPENAI_TLS_INSECURE) {
    console.warn('WARNING: TLS certificate verification is disabled for the AI provider (OPENAI_TLS_INSECURE=true).');
}
const authService = new AuthService(
    githubService,
    repository,
    encryption,
    env.JWT_SECRET
);
const reviewService = new ReviewService(repository, githubService, aiService, encryption);

const app = createApp({
    env,
    repository,
    authService,
    githubService,
    reviewService
});

const server = app.listen(env.PORT, () => {
    console.log(`GitReview AI API listening on port ${env.PORT}`);
});

async function shutdown(signal: string): Promise<void> {
    console.log(`Received ${signal}; shutting down`);
    server.close(async () => {
        await database.end();
        process.exit(0);
    });
}

process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));
