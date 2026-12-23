import { GitHubService } from '../src/services/github.service.js';

describe('GitHubService instance URLs', () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('uses github.com OAuth and API endpoints by default', async () => {
        const fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValue(
            new Response(JSON.stringify({ login: 'octocat' }), { status: 200 })
        );
        const service = new GitHubService('client', 'secret', 'http://localhost/callback');

        expect(new URL(service.createAuthorizationUrl('state')).origin).toBe('https://github.com');
        await service.getProfile('token');
        expect(fetchMock.mock.calls[0]?.[0]).toBe('https://api.github.com/user');
    });

    it('uses the configured Enterprise instance for OAuth and its API', async () => {
        const fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValue(
            new Response(JSON.stringify({ login: 'octocat' }), { status: 200 })
        );
        const service = new GitHubService(
            'client',
            'secret',
            'http://localhost/callback',
            'https://github.example.com'
        );

        expect(new URL(service.createAuthorizationUrl('state')).origin).toBe('https://github.example.com');
        await service.getProfile('token');
        expect(fetchMock.mock.calls[0]?.[0]).toBe('https://github.example.com/api/v3/user');
    });
});
