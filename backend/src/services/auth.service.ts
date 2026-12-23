import jwt from 'jsonwebtoken';
import { AppRepository } from '../repositories/app-repository.js';
import { TokenEncryption } from '../utils/encryption.js';
import { GitHubService } from './github.service.js';

export class AuthService {
    constructor(
        private readonly github: GitHubService,
        private readonly repository: AppRepository,
        private readonly encryption: TokenEncryption,
        private readonly jwtSecret: string
    ) { }

    createOAuthState(): string {
        return jwt.sign({ purpose: 'github_oauth' }, this.jwtSecret, { expiresIn: '10m' });
    }

    verifyOAuthState(state: string): void {
        const payload = jwt.verify(state, this.jwtSecret) as jwt.JwtPayload;
        if (payload.purpose !== 'github_oauth') {
            throw new Error('Invalid OAuth state');
        }
    }

    async authenticate(code: string) {
        const accessToken = await this.github.exchangeCode(code);
        const profile = await this.github.getProfile(accessToken);
        const user = await this.repository.upsertUser(profile, this.encryption.encrypt(accessToken));
        const token = jwt.sign(
            { githubId: Number(user.github_id), login: user.login },
            this.jwtSecret,
            { subject: user.id, expiresIn: '8h' }
        );
        return {
            token,
            user: {
                id: user.id,
                githubId: Number(user.github_id),
                login: user.login,
                name: user.name,
                avatarUrl: user.avatar_url
            }
        };
    }
}
