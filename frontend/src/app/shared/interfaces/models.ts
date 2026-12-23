export interface User {
    id: string;
    githubId: number;
    login: string;
    name: string | null;
    avatarUrl: string;
}

export interface Repository {
    language?: string | null;
    id: string;
    name: string;
    full_name: string;
    is_private: boolean;
    html_url: string;
    default_branch: string;
}

export interface PullRequest {
    author_avatar?: string;
    head_ref?: string;
    base_ref?: string;
    id: string;
    repository_id: string;
    number: number;
    title: string;
    body: string | null;
    author_login: string;
    state: string;
    html_url: string;
    additions: number;
    deletions: number;
    changed_files: number;
    github_updated_at: string;
    repository_full_name?: string;
}

export interface ReviewFinding {
    category: 'CODE_QUALITY' | 'SECURITY' | 'TESTING';
    severity: 'INFO' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    title: string;
    description: string;
    file?: string;
    line?: number;
}

export interface ReviewSuggestion {
    title: string;
    description: string;
    file?: string;
}

export interface Review {
    diff?: string;
    diffTruncated?: boolean;
    id: string;
    score: number;
    merge_ready: boolean;
    risk_level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    summary: string;
    findings: ReviewFinding[];
    suggestions: ReviewSuggestion[];
    test_recommendations: string[];
}

export interface RecentReview extends Pick<Review, 'id' | 'score' | 'risk_level' | 'merge_ready'> {
    pull_request_id: string;
    title: string;
    number: number;
    repository_full_name: string;
    created_at: string;
}
