import type { AppEnv } from '../config/env.js';
import type { AppRepository } from '../repositories/app-repository.js';
import type { AuthService } from '../services/auth.service.js';
import type { GitHubService } from '../services/github.service.js';
import type { ReviewService } from '../services/review.service.js';

export interface AppDependencies {
    env: AppEnv;
    repository: AppRepository;
    authService: AuthService;
    githubService: GitHubService;
    reviewService: ReviewService;
}
