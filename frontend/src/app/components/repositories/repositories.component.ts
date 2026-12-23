import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../shared/services/api.service';
import type { Repository } from '../../shared/interfaces/models';

@Component({
    selector: 'app-repositories',
    imports: [RouterLink],
    templateUrl: './repositories.component.html',
    styleUrl: './repositories.component.scss'
})
export class RepositoriesComponent {
    protected readonly repositories = signal<Repository[] | null>(null);
    protected readonly query = signal('');
    protected readonly list = signal(false);
    protected readonly error = signal(false);
    protected readonly filtered = computed(() => this.repositories()?.filter(repo =>
        repo.full_name.toLowerCase().includes(this.query().trim().toLowerCase())));
    constructor() {
        inject(ApiService).repositories().subscribe({
            next: repos => this.repositories.set(repos), error: () => this.error.set(true)
        });
    }
}
