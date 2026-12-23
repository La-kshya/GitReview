import type { JwtPayload } from 'jsonwebtoken';

export interface TokenPayload extends JwtPayload {
    sub: string;
    githubId: number;
    login: string;
}
