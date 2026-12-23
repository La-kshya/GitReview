import { Injectable } from '@angular/core';
import { delay, of, throwError } from 'rxjs';
import type { ApiService } from './api.service';
import type { PullRequest, RecentReview, Review } from '../interfaces/models';

const repositories = ['orbit-web', 'prism-ui', 'atlas-api'].map((name, index) => ({
    id: name, name, full_name: `studio/${name}`, default_branch: 'main',
    is_private: index === 2, html_url: '', language: ['TypeScript', 'SCSS', 'Go'][index]
}));
const ago = (days: number) => new Date(Date.now() - days * 86400000).toISOString();
const pulls: PullRequest[] = repositories.flatMap((repo, index) =>
    ['Format cart totals', 'Display order discounts'].map((title, i) => ({
        id: `${repo.id}-${i}`, repository_id: repo.id, repository_full_name: repo.full_name,
        number: 128 - index * 10 - i, title, author_login: i ? 'kai' : 'maya',
        body: 'Show the final order amount with a percentage discount.', state: 'open',
        html_url: '', additions: 3, deletions: 2, changed_files: 2, github_updated_at: ago(i),
        head_ref: i ? 'feature/discounts' : 'fix/cart-total', base_ref: 'main'
    })));

@Injectable()
export class DemoService implements Pick<ApiService,
    'prefix' | 'repositories' | 'pullRequests' | 'pullRequest' | 'recentReviews' | 'createReview'> {
    readonly prefix = '/demo';
    private history: RecentReview[] = pulls.map((pr, index) => ({
        id: pr.id, pull_request_id: pr.id, number: pr.number, title: pr.title,
        repository_full_name: pr.repository_full_name!, created_at: ago(index),
        score: [88, 95, 72, 92, 86, 97][index], merge_ready: index % 2 === 1,
        risk_level: index % 2 ? 'LOW' : 'MEDIUM'
    }));

    repositories() { return of(repositories); }
    recentReviews() { return of(this.history); }
    pullRequests(id: string) { return of(pulls.filter(pr => pr.repository_id === id)); }
    pullRequest(id: string) {
        const pr = pulls.find(item => item.id === id);
        return pr ? of(pr) : throwError(() => new Error('Unknown demo pull request'));
    }
    createReview(repository: string, number: number) {
        const pr = pulls.find(item => item.repository_id === repository && item.number === number);
        if (!pr) return throwError(() => new Error('Unknown demo pull request'));
        const review: Review = {
            id: String(Date.now()), score: 88, merge_ready: false, risk_level: 'MEDIUM',
            summary: 'The discount calculation is clear, but an out-of-range discount can produce a negative total.',
            findings: [{
                category: 'CODE_QUALITY', severity: 'MEDIUM', title: 'Check the discount range',
                description: 'Validate that discount is between 0 and 100 before applying it.',
                file: 'src/cart.ts', line: 13
            }],
            suggestions: [{ title: 'Keep currency formatting consistent', description: 'Use a shared currency formatter for the cart and checkout.' }],
            test_recommendations: ['Cover 0%, 100% and invalid discounts.', 'Check rounding for fractional prices.'],
            diff: `diff --git a/src/cart.ts b/src/cart.ts
--- a/src/cart.ts
+++ b/src/cart.ts
@@ -12,3 +12,4 @@
 function total(price, discount) {
-  return price;
+  const amount = price * (1 - discount / 100);
+  return amount.toFixed(2);
 }
diff --git a/src/checkout.html b/src/checkout.html
--- a/src/checkout.html
+++ b/src/checkout.html
@@ -8,1 +8,1 @@
-<span>Subtotal</span>
+<span>Discounted total</span>`
        };
        this.history = [{
            ...review, pull_request_id: pr.id, number, title: pr.title,
            repository_full_name: pr.repository_full_name!, created_at: ago(0)
        }, ...this.history].slice(0, 50);
        return of(review).pipe(delay(900));
    }
}
