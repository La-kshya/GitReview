import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ApiService } from './api.service';

describe('ApiService', () => {
    let service: ApiService;
    let http: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [ApiService, provideHttpClient(), provideHttpClientTesting()]
        });
        service = TestBed.inject(ApiService);
        http = TestBed.inject(HttpTestingController);
    });

    afterEach(() => http.verify());

    it('requests pull requests for a repository', () => {
        service.pullRequests('repository-id').subscribe((pullRequests) => {
            expect(pullRequests).toEqual([]);
        });

        const request = http.expectOne(
            (candidate) =>
                candidate.url === '/api/prs' &&
                candidate.params.get('repositoryId') === 'repository-id'
        );
        expect(request.request.method).toBe('GET');
        request.flush([]);
    });

    it('sends the review request payload', () => {
        service.createReview('repository-id', 17).subscribe();

        const request = http.expectOne('/api/reviews');
        expect(request.request.method).toBe('POST');
        expect(request.request.body).toEqual({
            repositoryId: 'repository-id',
            pullRequestNumber: 17
        });
        request.flush({});
    });
});
