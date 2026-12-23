import { AppError } from '../errors/app-error.js';
import type { AIReviewResult } from '../interfaces/ai-review-result.js';
import type { Database } from '../interfaces/database.js';
import type { GitHubProfile } from '../interfaces/github-profile.js';
import type { GitHubPullRequest } from '../interfaces/github-pull-request.js';
import type { GitHubRepository } from '../interfaces/github-repository.js';
import type { RepositoryRow } from '../interfaces/repository-row.js';
import type { UserRow } from '../interfaces/user-row.js';

export class AppRepository {
    constructor(private readonly database: Database) { }

    async upsertUser(profile: GitHubProfile, encryptedToken: string): Promise<UserRow> {
        const result = await this.database.query<UserRow>(
            `INSERT INTO users (github_id, login, name, avatar_url, access_token_encrypted)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (github_id) DO UPDATE SET
         login = EXCLUDED.login,
         name = EXCLUDED.name,
         avatar_url = EXCLUDED.avatar_url,
         access_token_encrypted = EXCLUDED.access_token_encrypted
       RETURNING *`,
            [profile.id, profile.login, profile.name, profile.avatar_url, encryptedToken]
        );
        return result.rows[0]!;
    }

    async findUserById(userId: string): Promise<UserRow | undefined> {
        const result = await this.database.query<UserRow>(
            'SELECT * FROM users WHERE id = $1',
            [userId]
        );
        return result.rows[0];
    }

    async upsertRepositories(userId: string, repositories: GitHubRepository[]): Promise<RepositoryRow[]> {
        const saved: RepositoryRow[] = [];
        for (const repository of repositories) {
            const result = await this.database.query<RepositoryRow>(
                `INSERT INTO repositories
           (user_id, github_id, name, full_name, is_private, html_url, default_branch)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (user_id, github_id) DO UPDATE SET
           name = EXCLUDED.name,
           full_name = EXCLUDED.full_name,
           is_private = EXCLUDED.is_private,
           html_url = EXCLUDED.html_url,
           default_branch = EXCLUDED.default_branch
         RETURNING *`,
                [
                    userId,
                    repository.id,
                    repository.name,
                    repository.full_name,
                    repository.private,
                    repository.html_url,
                    repository.default_branch
                ]
            );
            saved.push(result.rows[0]!);
        }
        return saved;
    }

    async findRepository(userId: string, repositoryId: string): Promise<RepositoryRow | undefined> {
        const result = await this.database.query<RepositoryRow>(
            'SELECT * FROM repositories WHERE id = $1 AND user_id = $2',
            [repositoryId, userId]
        );
        return result.rows[0];
    }

    async upsertPullRequest(repositoryId: string, pullRequest: GitHubPullRequest) {
        const result = await this.database.query(
            `INSERT INTO pull_requests (
         repository_id, github_id, number, title, body, author_login, state, html_url,
         head_sha, base_sha, additions, deletions, changed_files, github_created_at,
         github_updated_at
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
       ON CONFLICT (repository_id, number) DO UPDATE SET
         github_id = EXCLUDED.github_id,
         title = EXCLUDED.title,
         body = EXCLUDED.body,
         author_login = EXCLUDED.author_login,
         state = EXCLUDED.state,
         html_url = EXCLUDED.html_url,
         head_sha = EXCLUDED.head_sha,
         base_sha = EXCLUDED.base_sha,
         additions = CASE WHEN $16 AND pull_requests.head_sha = EXCLUDED.head_sha
           AND pull_requests.base_sha = EXCLUDED.base_sha THEN pull_requests.additions ELSE EXCLUDED.additions END,
         deletions = CASE WHEN $16 AND pull_requests.head_sha = EXCLUDED.head_sha
           AND pull_requests.base_sha = EXCLUDED.base_sha THEN pull_requests.deletions ELSE EXCLUDED.deletions END,
         changed_files = CASE WHEN $16 AND pull_requests.head_sha = EXCLUDED.head_sha
           AND pull_requests.base_sha = EXCLUDED.base_sha THEN pull_requests.changed_files ELSE EXCLUDED.changed_files END,
         github_updated_at = EXCLUDED.github_updated_at
       RETURNING *`,
            [
                repositoryId,
                pullRequest.id,
                pullRequest.number,
                pullRequest.title,
                pullRequest.body,
                pullRequest.user.login,
                pullRequest.state,
                pullRequest.html_url,
                pullRequest.head.sha,
                pullRequest.base.sha,
                pullRequest.additions ?? 0,
                pullRequest.deletions ?? 0,
                pullRequest.changed_files ?? 0,
                pullRequest.created_at,
                pullRequest.updated_at,
                pullRequest.changed_files == null || pullRequest.additions == null || pullRequest.deletions == null
            ]
        );
        const savedPullRequest = result.rows[0];
        if (!savedPullRequest) {
            throw new AppError(500, 'Pull request could not be persisted', 'PULL_REQUEST_SAVE_FAILED');
        }
        return savedPullRequest;
    }

    async findPullRequest(userId: string, pullRequestId: string) {
        const result = await this.database.query(
            `SELECT pr.*, r.full_name AS repository_full_name, r.user_id
       FROM pull_requests pr
       JOIN repositories r ON r.id = pr.repository_id
       WHERE pr.id = $1 AND r.user_id = $2`,
            [pullRequestId, userId]
        );
        return result.rows[0];
    }

    async recentReviews(userId: string) {
        const result = await this.database.query(
            `SELECT v.id, v.pull_request_id, v.score, v.merge_ready, v.risk_level, v.created_at,
              pr.title, pr.number, r.full_name AS repository_full_name
       FROM reviews v
       JOIN pull_requests pr ON pr.id = v.pull_request_id
       JOIN repositories r ON r.id = pr.repository_id
       WHERE v.user_id = $1 AND r.user_id = $1
       ORDER BY v.created_at DESC LIMIT 50`,
            [userId]
        );
        return result.rows;
    }

    async saveReview(
        pullRequestId: string,
        userId: string,
        model: string,
        review: AIReviewResult
    ) {
        const result = await this.database.query(
            `INSERT INTO reviews (
         pull_request_id, user_id, score, merge_ready, risk_level, summary,
         findings, suggestions, test_recommendations, model
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb, $9::jsonb, $10)
       RETURNING *`,
            [
                pullRequestId,
                userId,
                review.score,
                review.mergeReady,
                review.riskLevel,
                review.summary,
                JSON.stringify(review.findings),
                JSON.stringify(review.suggestions),
                JSON.stringify(review.testRecommendations),
                model
            ]
        );
        return result.rows[0];
    }

}
