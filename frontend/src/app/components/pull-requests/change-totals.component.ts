import { Component, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { catchError, of, switchMap } from 'rxjs';
import { ApiService } from '../../shared/services/api.service';
import type { PullRequest } from '../../shared/interfaces/models';

@Component({
    selector: 'app-change-totals',
    templateUrl: './change-totals.component.html'
})
export class ChangeTotalsComponent {
    readonly pull = input.required<PullRequest>();
    protected readonly totals = signal<PullRequest | null>(null);
    protected readonly failed = signal(false);
    private readonly api = inject(ApiService);

    constructor() {
        toObservable(this.pull).pipe(
            switchMap(pr => {
                this.failed.set(false);
                this.totals.set(null);
                return pr.changed_files > 0 ? of(pr) : this.api.pullRequest(pr.id).pipe(
                    catchError(() => {
                        this.failed.set(true);
                        return of(null);
                    })
                );
            }),
            takeUntilDestroyed()
        ).subscribe(pr => this.totals.set(pr));
    }
}
