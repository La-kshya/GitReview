import { Component, computed, inject, signal } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../shared/services/api.service';
import type { PullRequest, Review } from '../../shared/interfaces/models';

export function annotatedDiff(review: Review, diff = review.diff) {
    let file = '';
    let line = 0;
    return diff?.split(/\r?\n/).map(text => {
        const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)/.exec(text);
        if (text.startsWith('diff --git ')) {
            file = '';
            line = 0;
        } else if (!line && text.startsWith('+++ b/')) {
            file = text.slice(6).trimEnd();
        } else if (hunk) {
            line = Number(hunk[1]);
        }
        const number = line && /^[+ ]/.test(text) ? line++ : undefined;
        return {
            text, number,
            style: hunk ? 'hunk' : !line ? '' : text.startsWith('+') ? 'plus' : text.startsWith('-') ? 'minus' : '',
            notes: number && file ? review.findings.filter(note => note.file === file && note.line === number) : []
        };
    });
}

function fileDiffs(review: Review) {
    if (!review.diff) return [];
    return review.diff.split(/\r?\n(?=diff --git )/).map(diff => {
        const header = diff.split(/^@@ /m, 1)[0];
        const path = /^\+\+\+ b\/(.+)$/m.exec(header)?.[1]
            ?? /^(?:rename|copy) to (.+)$/m.exec(header)?.[1]
            ?? /^--- a\/(.+)$/m.exec(header)?.[1]
            ?? /^diff --git .+ "?b\/(.+?)"?$/m.exec(header)?.[1]
            ?? 'File changes';
        return { path: path.trimEnd(), lines: annotatedDiff(review, diff) };
    });
}

@Component({
    selector: 'app-pull-request-detail',
    imports: [RouterLink],
    templateUrl: './pull-request-detail.component.html',
    styleUrl: './pull-request-detail.component.scss'
})
export class PullRequestDetailComponent {
    protected readonly api = inject(ApiService);
    private readonly snack = inject(MatSnackBar);
    protected readonly pullRequest = signal<PullRequest | null>(null);
    protected readonly result = signal<Review | null>(null);
    protected readonly reviewing = signal(false);
    protected readonly error = signal('');
    protected readonly severity = signal('');
    protected readonly tabs = ['Findings', 'Code changes', 'Recommendations'];
    protected readonly tab = signal('Findings');
    protected readonly levels = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'INFO'];
    protected readonly groups = [
        { id: 'SECURITY', title: 'Security issues' }, { id: 'CODE_QUALITY', title: 'Code smells' },
        { id: 'TESTING', title: 'Testing gaps' }
    ];
    protected readonly files = computed(() => {
        const review = this.result();
        return review ? fileDiffs(review) : [];
    });
    constructor() {
        this.api.pullRequest(inject(ActivatedRoute).snapshot.paramMap.get('id')!).subscribe({
            next: pr => this.pullRequest.set(pr),
            error: () => this.error.set('Unable to load this pull request.')
        });
    }
    protected findings(category: string) {
        return this.result()?.findings.filter(item =>
            item.category === category && (!this.severity() || this.severity() === item.severity));
    }
    protected async copy(text: string) {
        try {
            await navigator.clipboard.writeText(text);
            this.snack.open('Suggestion copied', 'Close', { duration: 2000 });
        } catch {
            this.snack.open('Unable to copy. Select the text manually.', 'Close', { duration: 4000 });
        }
    }
    protected review(pr: PullRequest) {
        this.reviewing.set(true);
        this.error.set('');
        this.api.createReview(pr.repository_id, pr.number).subscribe({
            next: review => {
                this.result.set(review);
                this.tab.set('Findings');
                this.severity.set('');
                this.reviewing.set(false);
            },
            error: () => {
                this.error.set('The AI review could not be completed. Please try again.');
                this.reviewing.set(false);
            }
        });
    }
}
