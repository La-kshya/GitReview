export interface GitHubRepository {
    language?: string | null;
    id: number;
    name: string;
    full_name: string;
    private: boolean;
    html_url: string;
    default_branch: string;
}
