declare global {
    namespace Express {
        interface Request {
            user?: {
                id: string;
                githubId: number;
                login: string;
            };
        }
    }
}

export { };
