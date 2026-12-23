import { AppError } from '../errors/app-error.js';
import type { GitHubError } from '../interfaces/github-error.js';
import type { GitHubProfile } from '../interfaces/github-profile.js';
import type { GitHubPullRequest } from '../interfaces/github-pull-request.js';
import type { GitHubRepository } from '../interfaces/github-repository.js';

export class GitHubService {
    constructor(
        private readonly clientId: string,
        private readonly clientSecret: string,
        private readonly callbackUrl: string,
        instanceUrl = 'https://github.com'
    ) {
        const instance = new URL(instanceUrl);
        this.instanceBaseUrl = instance.origin;
        this.apiBaseUrl = instance.hostname === 'github.com' && !instance.port
            ? 'https://api.github.com'
            : `${instance.origin}/api/v3`;
    }

    private readonly instanceBaseUrl: string;
    private readonly apiBaseUrl: string;

    createAuthorizationUrl(state: string): string {
        const parameters = new URLSearchParams({
            client_id: this.clientId,
            redirect_uri: this.callbackUrl,
            scope: 'read:user repo',
            state
        });
        return `${this.instanceBaseUrl}/login/oauth/authorize?${parameters.toString()}`;
    }

    async exchangeCode(code: string): Promise<string> {
        const response = await fetch(`${this.instanceBaseUrl}/login/oauth/access_token`, {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                client_id: this.clientId,
                client_secret: this.clientSecret,
                code,
                redirect_uri: this.callbackUrl
            })
        });
        const body = await response.json() as { access_token?: string; error_description?: string };
        if (!response.ok || !body.access_token) {
            throw new AppError(
                502,
                body.error_description ?? 'GitHub rejected the authorization code',
                'GITHUB_OAUTH_FAILED'
            );
        }
        return body.access_token;
    }

    getProfile(accessToken: string): Promise<GitHubProfile> {
        return this.request<GitHubProfile>('/user', accessToken);
    }

    getRepositories(accessToken: string): Promise<GitHubRepository[]> {
        return this.request<GitHubRepository[]>(
            '/user/repos?affiliation=owner,collaborator,organization_member&sort=updated&per_page=100',
            accessToken
        );
    }

    getOpenPullRequests(fullName: string, accessToken: string): Promise<GitHubPullRequest[]> {
        return this.request<GitHubPullRequest[]>(
            `/repos/${fullName}/pulls?state=open&sort=updated&per_page=100`,
            accessToken
        );
    }

    getPullRequest(
        fullName: string,
        number: number,
        accessToken: string
    ): Promise<GitHubPullRequest> {
        return this.request<GitHubPullRequest>(`/repos/${fullName}/pulls/${number}`, accessToken);
    }

    async getPullRequestDiff(
        fullName: string,
        number: number,
        accessToken: string
    ): Promise<string> {
        return this.requestText(`/repos/${fullName}/pulls/${number}`, accessToken, 'application/vnd.github.diff');
    }

    private async request<T>(path: string, accessToken: string): Promise<T> {
        const response = await fetch(`${this.apiBaseUrl}${path}`, {
            headers: this.headers(accessToken, 'application/vnd.github+json')
        });
        if (!response.ok) {
            const error = await response.json() as GitHubError;
            throw new AppError(
                response.status === 404 ? 404 : 502,
                error.message ?? 'GitHub API request failed',
                'GITHUB_API_ERROR'
            );
        }
        return response.json() as Promise<T>;
    }

    private async requestText(
        path: string,
        accessToken: string,
        accept: string
    ): Promise<string> {
        const response = await fetch(`${this.apiBaseUrl}${path}`, {
            headers: this.headers(accessToken, accept)
        });
        if (!response.ok) {
            throw new AppError(502, 'Unable to download pull request diff', 'GITHUB_DIFF_ERROR');
        }
        return response.text();
    }

    private headers(accessToken: string, accept: string): Record<string, string> {
        return {
            Accept: accept,
            Authorization: `Bearer ${accessToken}`,
            'X-GitHub-Api-Version': '2022-11-28',
            'User-Agent': 'GitReview-AI'
        };
    }
}
