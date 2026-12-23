import type { RiskLevel } from '../types/domain.js';
import type { ReviewFinding } from './review-finding.js';
import type { ReviewSuggestion } from './review-suggestion.js';

export interface AIReviewResult {
    score: number;
    mergeReady: boolean;
    riskLevel: RiskLevel;
    summary: string;
    findings: ReviewFinding[];
    suggestions: ReviewSuggestion[];
    testRecommendations: string[];
}
