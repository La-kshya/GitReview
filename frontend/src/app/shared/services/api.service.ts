import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import type {
    PullRequest,
    RecentReview,
    Repository,
    Review,
    User
} from '../interfaces/models';

@Injectable({ providedIn: 'root' })
export class ApiService {
    readonly prefix: string = '';
    private readonly http = inject(HttpClient);
    private currentUserRequest?: Observable<User>;

    startGitHubLogin(): Observable<{ authorizationUrl: string }> {
        return this.http.post<{ authorizationUrl: string }>('/api/auth/github', {});
    }

    currentUser(force = false): Observable<User> {
        if (!this.currentUserRequest || force) {
            this.currentUserRequest = this.http
                .get<User>('/api/auth/me')
                .pipe(shareReplay({ bufferSize: 1, refCount: true }));
        }
        return this.currentUserRequest;
    }

    logout(): Observable<void> {
        this.currentUserRequest = undefined;
        return this.http.post<void>('/api/auth/logout', {});
    }

    repositories(): Observable<Repository[]> {
        return this.http.get<Repository[]>('/api/repositories');
    }

    pullRequests(repositoryId: string): Observable<PullRequest[]> {
        const params = new HttpParams().set('repositoryId', repositoryId);
        return this.http.get<PullRequest[]>('/api/prs', { params });
    }

    pullRequest(id: string): Observable<PullRequest> {
        return this.http.get<PullRequest>(`/api/prs/${encodeURIComponent(id)}`);
    }

    recentReviews(): Observable<RecentReview[]> {
        return this.http.get<RecentReview[]>('/api/reviews');
    }

    createReview(repositoryId: string, pullRequestNumber: number): Observable<Review> {
        return this.http.post<Review>('/api/reviews', { repositoryId, pullRequestNumber });
    }
}
