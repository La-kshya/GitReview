import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../shared/services/api.service';
import type { RecentReview } from '../../shared/interfaces/models';

@Component({
    imports: [RouterLink, DatePipe],
    templateUrl: './dashboard.component.html',
    styleUrl: './dashboard.component.scss'
})
export class DashboardComponent {
    protected readonly history = !!inject(ActivatedRoute).snapshot.data['history'];
    protected readonly api = inject(ApiService);
    protected readonly reviews = signal<RecentReview[] | null>(null);
    protected readonly error = signal(false);
    protected readonly rows = computed(() => this.reviews()?.slice(0, this.history ? 50 : 5));
    protected readonly chart = computed(() => this.reviews()?.slice(0, 14).reverse());
    protected readonly ready = computed(() => this.reviews()?.filter(item => item.merge_ready).length);
    protected readonly average = computed(() => {
        const items = this.reviews() ?? [];
        return items.length ? Math.round(items.reduce((sum, item) => sum + item.score, 0) / items.length) : 0;
    });
    protected readonly risks = computed(() => ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].map(level => ({
        level, count: this.reviews()?.filter(item => item.risk_level === level).length ?? 0
    })));
    constructor() {
        this.api.recentReviews().subscribe({ next: data => this.reviews.set(data), error: () => this.error.set(true) });
    }
}
