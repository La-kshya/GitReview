export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type FindingCategory = 'CODE_QUALITY' | 'SECURITY' | 'TESTING';
export type FindingSeverity = 'INFO' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type { AIReviewResult } from '../interfaces/ai-review-result.js';
export type { GitHubProfile } from '../interfaces/github-profile.js';
export type { GitHubPullRequest } from '../interfaces/github-pull-request.js';
export type { GitHubRepository } from '../interfaces/github-repository.js';
export type { ReviewFinding } from '../interfaces/review-finding.js';
export type { ReviewSuggestion } from '../interfaces/review-suggestion.js';
