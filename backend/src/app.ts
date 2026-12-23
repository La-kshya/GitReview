import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { z } from 'zod';
import { AppError } from './errors/app-error.js';
import type { AppDependencies } from './interfaces/app-dependencies.js';
import { authenticate } from './middleware/authenticate.js';
import { errorHandler } from './middleware/error-handler.js';
import { validateBody, validateQuery } from './middleware/validate.js';
import { asyncHandler } from './utils/async-handler.js';

export type { AppDependencies } from './interfaces/app-dependencies.js';

const callbackQuerySchema = z.object({
    code: z.string().min(1),
    state: z.string().min(1)
});

const repositoryQuerySchema = z.object({
    repositoryId: z.string().uuid()
});

const reviewBodySchema = z.object({
    repositoryId: z.string().uuid(),
    pullRequestNumber: z.number().int().positive()
});

export function createApp(dependencies: AppDependencies) {
    const { env, repository, authService, githubService, reviewService } = dependencies;
    const app = express();
    const requireAuth = authenticate(env.JWT_SECRET);
    const secureCookie = env.NODE_ENV === 'production';
    const frontendDist = resolve(process.cwd(), 'frontend-dist');

    app.set('trust proxy', 1);
    app.use(helmet({
        contentSecurityPolicy: {
            directives: {
                imgSrc: ["'self'", 'data:', 'https://avatars.githubusercontent.com', new URL(env.GITHUB_INSTANCE_URL).origin]
            }
        }
    }));
    app.use(cors({
        origin: env.FRONTEND_URL,
        credentials: true,
        methods: ['GET', 'POST', 'OPTIONS']
    }));
    app.use(express.json({ limit: '1mb' }));
    app.use(cookieParser());
    app.use(rateLimit({
        windowMs: 15 * 60 * 1000,
        limit: env.NODE_ENV === 'test' ? 10_000 : 200,
        standardHeaders: 'draft-7',
        legacyHeaders: false
    }));

    app.get('/api/health', (_request, response) => {
        response.json({ status: 'ok' });
    });

    app.post('/api/auth/github', (request, response) => {
        const state = authService.createOAuthState();
        response.cookie('gitreview_oauth_state', state, {
            httpOnly: true,
            secure: secureCookie,
            sameSite: 'lax',
            maxAge: 10 * 60 * 1000,
            path: '/api/auth/github/callback'
        });
        response.json({ authorizationUrl: githubService.createAuthorizationUrl(state) });
    });

    app.get(
        '/api/auth/github/callback',
        validateQuery(callbackQuerySchema),
        asyncHandler(async (request, response) => {
            const { code, state } = callbackQuerySchema.parse(request.query);
            if (!request.cookies.gitreview_oauth_state || request.cookies.gitreview_oauth_state !== state) {
                throw new AppError(400, 'OAuth state did not match', 'INVALID_OAUTH_STATE');
            }

            try {
                authService.verifyOAuthState(state);
            } catch {
                throw new AppError(400, 'OAuth state is invalid or expired', 'INVALID_OAUTH_STATE');
            }

            const result = await authService.authenticate(code);
            response.clearCookie('gitreview_oauth_state', { path: '/api/auth/github/callback' });
            response.cookie('gitreview_token', result.token, {
                httpOnly: true,
                secure: secureCookie,
                sameSite: 'lax',
                maxAge: 8 * 60 * 60 * 1000,
                path: '/'
            });
            response.redirect(`${env.FRONTEND_URL}/repositories`);
        })
    );

    app.post('/api/auth/logout', (_request, response) => {
        response.clearCookie('gitreview_token', { path: '/' });
        response.status(204).send();
    });

    app.get(
        '/api/auth/me',
        requireAuth,
        asyncHandler(async (request, response) => {
            const user = await repository.findUserById(request.user!.id);
            if (!user) {
                throw new AppError(404, 'User not found', 'USER_NOT_FOUND');
            }
            response.json({
                id: user.id,
                githubId: Number(user.github_id),
                login: user.login,
                name: user.name,
                avatarUrl: user.avatar_url
            });
        })
    );

    app.get(
        '/api/repositories',
        requireAuth,
        asyncHandler(async (request, response) => {
            response.json(await reviewService.getRepositories(request.user!.id));
        })
    );

    app.get(
        '/api/prs',
        requireAuth,
        validateQuery(repositoryQuerySchema),
        asyncHandler(async (request, response) => {
            const { repositoryId } = repositoryQuerySchema.parse(request.query);
            response.json(await reviewService.getPullRequests(request.user!.id, repositoryId));
        })
    );

    app.get(
        '/api/prs/:id',
        requireAuth,
        asyncHandler(async (request, response) => {
            const id = z.string().uuid().parse(request.params.id);
            response.json(await reviewService.getPullRequest(request.user!.id, id));
        })
    );

    app.get(
        '/api/reviews',
        requireAuth,
        asyncHandler(async (request, response) => {
            response.json(await repository.recentReviews(request.user!.id));
        })
    );

    app.post(
        '/api/reviews',
        requireAuth,
        validateBody(reviewBodySchema),
        asyncHandler(async (request, response) => {
            const body = reviewBodySchema.parse(request.body);
            const review = await reviewService.createReview(
                request.user!.id,
                body.repositoryId,
                body.pullRequestNumber
            );
            response.status(201).json(review);
        })
    );

    if (existsSync(frontendDist)) {
        app.use(express.static(frontendDist, { index: false }));
    }
    app.use((request, response, next) => {
        if (request.path.startsWith('/api/') || request.method !== 'GET' || !existsSync(frontendDist)) {
            next(new AppError(404, 'Route not found', 'NOT_FOUND'));
            return;
        }
        response.sendFile(resolve(frontendDist, 'index.html'), (error) => {
            if (error) next(error);
        });
    });
    app.use(errorHandler);

    return app;
}
