export interface UserRow {
    id: string;
    github_id: string;
    login: string;
    name: string | null;
    avatar_url: string;
    access_token_encrypted: string;
}
