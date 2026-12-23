import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from '../errors/app-error.js';
import type { TokenPayload } from '../interfaces/token-payload.js';

export function authenticate(jwtSecret: string): RequestHandler {
    return (request, _response, next) => {
        const bearerToken = request.headers.authorization?.startsWith('Bearer ')
            ? request.headers.authorization.slice(7)
            : undefined;
        const token = request.cookies?.gitreview_token as string | undefined ?? bearerToken;

        if (!token) {
            next(new AppError(401, 'Authentication required', 'UNAUTHORIZED'));
            return;
        }

        try {
            const payload = jwt.verify(token, jwtSecret) as TokenPayload;
            request.user = {
                id: payload.sub,
                githubId: payload.githubId,
                login: payload.login
            };
            next();
        } catch {
            next(new AppError(401, 'Invalid or expired authentication token', 'INVALID_TOKEN'));
        }
    };
}
