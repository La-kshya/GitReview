import { Agent } from 'node:https';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { loadEnv } from '../src/config/env.js';
import { AIReviewService } from '../src/services/ai-review.service.js';
import type { GitHubPullRequest } from '../src/types/domain.js';

type ClientWithAgent = { client: { httpAgent?: Agent } };

describe('AI provider TLS configuration', () => {
    it('keeps certificate verification enabled by default', () => {
        const service = new AIReviewService('key', 'model', 'https://ai.example.com/v1');

        expect((service as unknown as ClientWithAgent).client.httpAgent).toBeUndefined();
    });
});

describe('Responses API integration', () => {
    let server: Server;
    let baseURL: string;
    const requests: Array<{ url: string | undefined; tags: string | string[] | undefined; body: unknown }> = [];
    let output = '';

    const pullRequest: GitHubPullRequest = {
        id: 1,
        number: 2,
        title: 'Synthetic test',
        body: null,
        state: 'open',
        html_url: 'https://example.com/pr/2',
        created_at: '2025-01-01T00:00:00Z',
        updated_at: '2025-01-01T00:00:00Z',
        user: { login: 'test' },
        head: { sha: 'head', ref: 'feature' },
        base: { sha: 'base', ref: 'main' }
    };

    beforeAll(async () => {
        server = createServer((request, response) => {
            let body = '';
            request.setEncoding('utf8');
            request.on('data', (chunk: string) => { body += chunk; });
            request.on('end', () => {
                requests.push({
                    url: request.url,
                    tags: request.headers['databricks-ai-gateway-request-tags'],
                    body: JSON.parse(body) as unknown
                });
                response.writeHead(200, { 'Content-Type': 'application/json' });
                response.end(JSON.stringify(request.url === '/v1/chat/completions'
                    ? { choices: [{ message: { content: output } }] }
                    : {
                        object: 'response',
                        output: [{ type: 'message', content: [{ type: 'output_text', text: output }] }]
                    }));
            });
        });
        await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
        baseURL = `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1`;
    });

    afterAll(async () => {
        await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    });

    it('sends the gateway header and structured review request, then validates the response', async () => {
        output = JSON.stringify({
            score: 90,
            mergeReady: true,
            riskLevel: 'LOW',
            summary: 'Synthetic review',
            findings: [{ category: 'TESTING', severity: 'LOW', title: 'Test', description: 'Add a test', file: null, line: null }],
            suggestions: [],
            testRecommendations: []
        });
        const service = new AIReviewService('test-key', 'test-model', baseURL, false, 'responses', '{"registry_id":"personal"}');
        const result = await service.analyze(pullRequest, 'synthetic diff');
        expect(result.findings).toEqual([
            expect.objectContaining({ file: undefined, line: undefined })
        ]);
        expect(requests[0]).toMatchObject({
            url: '/v1/responses',
            tags: '{"registry_id":"personal"}',
            body: {
                model: 'test-model',
                text: { format: { type: 'json_schema', name: 'pull_request_review', strict: true } },
                input: [
                    { role: 'system', content: expect.any(String) },
                    { role: 'user', content: expect.stringContaining('synthetic diff') }
                ]
            }
        });
    });

    it('rejects reviews that do not match the application schema', async () => {
        output = JSON.stringify({ summary: 'incomplete' });
        const service = new AIReviewService('test-key', 'test-model', baseURL, false, 'responses');
        await expect(service.analyze(pullRequest, 'synthetic diff')).rejects.toMatchObject({ code: 'AI_INVALID_RESPONSE' });
    });

    it('retains Chat Completions as the default without gateway headers', async () => {
        output = JSON.stringify({
            score: 90, mergeReady: true, riskLevel: 'LOW', summary: 'Synthetic review',
            findings: [], suggestions: [], testRecommendations: []
        });
        const service = new AIReviewService('test-key', 'test-model', baseURL);
        await expect(service.analyze(pullRequest, 'synthetic diff')).resolves.toMatchObject({ score: 90 });
        expect(requests[requests.length - 1]).toMatchObject({
            url: '/v1/chat/completions',
            tags: undefined,
            body: { model: 'test-model', response_format: { type: 'json_schema' } }
        });
    });

    it('validates gateway tag configuration and permits an unset Compose value', () => {
        expect(loadEnv({ ...process.env, DATABRICKS_AI_GATEWAY_REQUEST_TAGS: '' }).DATABRICKS_AI_GATEWAY_REQUEST_TAGS).toBeUndefined();
        expect(() => loadEnv({ ...process.env, DATABRICKS_AI_GATEWAY_REQUEST_TAGS: '{"registry_id":42}' }))
            .toThrow('DATABRICKS_AI_GATEWAY_REQUEST_TAGS');
    });
});

describe('AI provider TLS configuration', () => {
    it('disables certificate verification only when explicitly requested', () => {
        const service = new AIReviewService('key', 'model', 'https://ai.example.com/v1', true);
        const agent = (service as unknown as ClientWithAgent).client.httpAgent;

        expect(agent).toBeInstanceOf(Agent);
        expect(agent?.options.rejectUnauthorized).toBe(false);
    });

    it('parses OPENAI_TLS_INSECURE strictly', () => {
        expect(loadEnv({ ...process.env, OPENAI_TLS_INSECURE: undefined }).OPENAI_TLS_INSECURE).toBe(false);
        expect(loadEnv({ ...process.env, OPENAI_TLS_INSECURE: 'false' }).OPENAI_TLS_INSECURE).toBe(false);
        expect(loadEnv({ ...process.env, OPENAI_TLS_INSECURE: 'true' }).OPENAI_TLS_INSECURE).toBe(true);
        expect(() => loadEnv({ ...process.env, OPENAI_TLS_INSECURE: 'yes' })).toThrow('OPENAI_TLS_INSECURE');
    });
});
