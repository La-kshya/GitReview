import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { MatSelectModule } from '@angular/material/select';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../shared/services/api.service';
import type { PullRequest } from '../../shared/interfaces/models';
import { ChangeTotalsComponent } from './change-totals.component';

@Component({
    selector: 'app-pull-requests',
    imports: [MatSelectModule, RouterLink, DatePipe, ChangeTotalsComponent],
    templateUrl: './pull-requests.component.html'
})
export class PullRequestsComponent {
    protected readonly api = inject(ApiService);
    protected readonly pulls = signal<PullRequest[] | null>(null);
    protected readonly query = signal('');
    protected readonly order = signal('latest');
    protected readonly error = signal(false);
    protected readonly filtered = computed(() => this.pulls()?.filter(pr =>
        `${pr.title} ${pr.author_login} #${pr.number}`.toLowerCase().includes(this.query().trim().toLowerCase())
    ).sort((a, b) => this.order() === 'author' ? a.author_login.localeCompare(b.author_login)
        : this.order() === 'number' ? b.number - a.number : Date.parse(b.github_updated_at) - Date.parse(a.github_updated_at)));
    constructor() {
        this.api.pullRequests(inject(ActivatedRoute).snapshot.paramMap.get('repositoryId')!).subscribe({
            next: prs => this.pulls.set(prs), error: () => this.error.set(true)
        });
    }
}
