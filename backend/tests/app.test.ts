import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp, type AppDependencies } from '../src/app.js';
import type { AppEnv } from '../src/config/env.js';

const env: AppEnv = {
    NODE_ENV: 'test',
    PORT: 3000,
    DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
    JWT_SECRET: 'test-secret-that-is-at-least-32-characters',
    DATA_ENCRYPTION_KEY: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
    GITHUB_CLIENT_ID: 'client',
    GITHUB_CLIENT_SECRET: 'secret',
    GITHUB_INSTANCE_URL: 'https://github.com',
    GITHUB_CALLBACK_URL: 'http://localhost:3000/api/auth/github/callback',
    FRONTEND_URL: 'http://localhost:4200',
    OPENAI_API_KEY: 'openai-key',
    OPENAI_BASE_URL: 'https://api.openai.com/v1',
    OPENAI_TLS_INSECURE: false,
    OPENAI_API_MODE: 'chat',
    OPENAI_MODEL: 'test-model'
};

function buildApp(overrides: Partial<AppDependencies> = {}) {
    const repository = {
        recentReviews: jest.fn().mockImplementation(async (id: string) =>
            id === '4dbfbb6a-2a54-45fb-9331-c4e29b67ec4d' ? [{ score: 91 }] : []),
        findUserById: jest.fn().mockResolvedValue({
            id: '4dbfbb6a-2a54-45fb-9331-c4e29b67ec4d',
            github_id: '42',
            login: 'octocat',
            name: 'Octo Cat',
            avatar_url: 'https://example.com/avatar.png'
        })
    };
    const authService = {
        createOAuthState: jest.fn().mockReturnValue('signed-state'),
        verifyOAuthState: jest.fn(),
        authenticate: jest.fn()
    };
    const githubService = {
        createAuthorizationUrl: jest.fn().mockReturnValue('https://github.com/login/oauth/authorize')
    };
    const reviewService = {
        getRepositories: jest.fn().mockResolvedValue([]),
        getPullRequests: jest.fn().mockResolvedValue([]),
        getPullRequest: jest.fn(),
        createReview: jest.fn()
    };

    return createApp({
        env,
        repository,
        authService,
        githubService,
        reviewService,
        ...overrides
    } as unknown as AppDependencies);
}

function authToken(): string {
    return jwt.sign(
        { githubId: 42, login: 'octocat' },
        env.JWT_SECRET,
        { subject: '4dbfbb6a-2a54-45fb-9331-c4e29b67ec4d' }
    );
}

describe('GitReview API', () => {
    it('loads recent reviews only for the authenticated user', async () => {
        const app = buildApp();
        await request(app).get('/api/reviews').expect(401);
        await request(app).get('/api/reviews').set('Authorization', `Bearer ${authToken()}`)
            .expect(200, [{ score: 91 }]);
    });

    it('reports health without authentication', async () => {
        const response = await request(buildApp()).get('/api/health');

        expect(response.status).toBe(200);
        expect(response.body).toEqual({ status: 'ok' });
    });

    it('allows GitHub avatars without allowing arbitrary image hosts or inline scripts', async () => {
        const response = await request(buildApp()).get('/api/health');
        const policy = response.headers['content-security-policy'] as string;
        const imageSources = policy.split(';').find((directive) => directive.startsWith('img-src '));

        expect(imageSources).toBe("img-src 'self' data: https://avatars.githubusercontent.com https://github.com");
        expect(policy).toContain("script-src-attr 'none'");
    });

    it('allows avatars from the configured GitHub Enterprise origin', async () => {
        const response = await request(buildApp({
            env: { ...env, GITHUB_INSTANCE_URL: 'https://github.example.com' }
        })).get('/api/health');

        expect(response.headers['content-security-policy']).toContain('https://github.example.com');
    });

    it('starts GitHub OAuth and sets a state cookie', async () => {
        const response = await request(buildApp()).post('/api/auth/github');

        expect(response.status).toBe(200);
        expect(response.body.authorizationUrl).toContain('github.com');
        expect(response.headers['set-cookie']?.[0]).toContain('gitreview_oauth_state');
    });

    it('validates review input', async () => {
        const response = await request(buildApp())
            .post('/api/reviews')
            .set('Authorization', `Bearer ${authToken()}`)
            .send({ repositoryId: 'not-a-uuid', pullRequestNumber: 0 });

        expect(response.status).toBe(400);
        expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('validates repository query parameters without mutating the request query', async () => {
        const validResponse = await request(buildApp())
            .get('/api/prs?repositoryId=4dbfbb6a-2a54-45fb-9331-c4e29b67ec4d')
            .set('Authorization', `Bearer ${authToken()}`);
        const invalidResponse = await request(buildApp())
            .get('/api/prs?repositoryId=invalid')
            .set('Authorization', `Bearer ${authToken()}`);

        expect(validResponse.status).toBe(200);
        expect(validResponse.body).toEqual([]);
        expect(invalidResponse.status).toBe(400);
        expect(invalidResponse.body.error.code).toBe('VALIDATION_ERROR');
    });
});
