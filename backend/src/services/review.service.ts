import { AppError } from '../errors/app-error.js';
import { AppRepository } from '../repositories/app-repository.js';
import { TokenEncryption } from '../utils/encryption.js';
import { AIReviewService } from './ai-review.service.js';
import { GitHubService } from './github.service.js';

export class ReviewService {
    constructor(
        private readonly repository: AppRepository,
        private readonly github: GitHubService,
        private readonly ai: AIReviewService,
        private readonly encryption: TokenEncryption
    ) { }

    async getRepositories(userId: string) {
        const token = await this.getAccessToken(userId);
        const repositories = await this.github.getRepositories(token);
        const saved = await this.repository.upsertRepositories(userId, repositories);
        return saved.map((repo, index) => ({ ...repo, language: repositories[index]?.language }));
    }

    async getPullRequests(userId: string, repositoryId: string) {
        const repository = await this.getOwnedRepository(userId, repositoryId);
        const token = await this.getAccessToken(userId);
        const pullRequests = await this.github.getOpenPullRequests(repository.full_name, token);
        return Promise.all(
            pullRequests.map(async (pr) => ({
                ...await this.repository.upsertPullRequest(repository.id, pr),
                head_ref: pr.head.ref,
                base_ref: pr.base.ref,
                author_avatar: pr.user.avatar_url
            }))
        );
    }

    async getPullRequest(userId: string, pullRequestId: string) {
        const pullRequest = await this.repository.findPullRequest(userId, pullRequestId);
        if (!pullRequest) {
            throw new AppError(404, 'Pull request not found', 'PULL_REQUEST_NOT_FOUND');
        }
        // GitHub list responses omit totals; older synchronized rows also contain placeholder zeros.
        if (pullRequest.changed_files === 0) {
            const token = await this.getAccessToken(userId);
            const full = await this.github.getPullRequest(pullRequest.repository_full_name, pullRequest.number, token);
            if (full.changed_files == null || full.additions == null || full.deletions == null) {
                throw new AppError(502, 'GitHub did not return change totals', 'GITHUB_STATS_UNAVAILABLE');
            }
            const updated = await this.repository.upsertPullRequest(pullRequest.repository_id, full);
            return { ...pullRequest, ...updated };
        }
        return pullRequest;
    }

    async createReview(userId: string, repositoryId: string, pullRequestNumber: number) {
        const repository = await this.getOwnedRepository(userId, repositoryId);
        const token = await this.getAccessToken(userId);
        const [pullRequest, diff] = await Promise.all([
            this.github.getPullRequest(repository.full_name, pullRequestNumber, token),
            this.github.getPullRequestDiff(repository.full_name, pullRequestNumber, token)
        ]);
        const savedPullRequest = await this.repository.upsertPullRequest(repository.id, pullRequest);
        const review = await this.ai.analyze(pullRequest, diff);
        const saved = await this.repository.saveReview(
            savedPullRequest.id as string,
            userId,
            this.ai.model,
            review
        );
        return { ...saved, diff: diff.slice(0, 120_000), diffTruncated: diff.length > 120_000 };
    }

    private async getOwnedRepository(userId: string, repositoryId: string) {
        const repository = await this.repository.findRepository(userId, repositoryId);
        if (!repository) {
            throw new AppError(404, 'Repository not found', 'REPOSITORY_NOT_FOUND');
        }
        return repository;
    }

    private async getAccessToken(userId: string): Promise<string> {
        const user = await this.repository.findUserById(userId);
        if (!user) {
            throw new AppError(401, 'Authenticated user no longer exists', 'USER_NOT_FOUND');
        }
        return this.encryption.decrypt(user.access_token_encrypted);
    }
}
