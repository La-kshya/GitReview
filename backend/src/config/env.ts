import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(3000),
    DATABASE_URL: z.string().url(),
    JWT_SECRET: z.string().min(32),
    DATA_ENCRYPTION_KEY: z.string().regex(/^[a-fA-F0-9]{64}$/),
    GITHUB_CLIENT_ID: z.string().min(1),
    GITHUB_CLIENT_SECRET: z.string().min(1),
    GITHUB_INSTANCE_URL: z.string().url().refine((value) => {
        const url = new URL(value);
        return (
            ['http:', 'https:'].includes(url.protocol) &&
            url.pathname === '/' &&
            !url.search &&
            !url.hash &&
            !url.username &&
            !url.password
        );
    }, 'must be an HTTP(S) origin without a path').default('https://github.com'),
    GITHUB_CALLBACK_URL: z.string().url(),
    FRONTEND_URL: z.string().url(),
    OPENAI_API_KEY: z.string().min(1),
    OPENAI_BASE_URL: z.string().url().default('https://api.openai.com/v1'),
    OPENAI_TLS_INSECURE: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
    OPENAI_API_MODE: z.enum(['chat', 'responses']).default('chat'),
    DATABRICKS_AI_GATEWAY_REQUEST_TAGS: z.string().optional().transform((value) => value || undefined).refine((value) => {
        if (value === undefined) return true;
        try {
            const tags: unknown = JSON.parse(value);
            return typeof tags === 'object' && tags !== null && !Array.isArray(tags) &&
                Object.values(tags).every((tag) => typeof tag === 'string');
        } catch {
            return false;
        }
    }, 'must be a JSON object with string values'),
    OPENAI_MODEL: z.string().default('gpt-4.1-mini')
});

export type AppEnv = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): AppEnv {
    const result = envSchema.safeParse(source);
    if (!result.success) {
        const details = result.error.issues
            .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
            .join(', ');
        throw new Error(`Invalid environment configuration: ${details}`);
    }
    return result.data;
}
