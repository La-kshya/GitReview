export interface GitHubPullRequest {
    id: number;
    number: number;
    title: string;
    body: string | null;
    state: string;
    html_url: string;
    created_at: string;
    updated_at: string;
    user: {
        login: string;
        avatar_url?: string;
    };
    head: {
        sha: string;
        ref: string;
    };
    base: {
        sha: string;
        ref: string;
    };
    additions?: number;
    deletions?: number;
    changed_files?: number;
}
