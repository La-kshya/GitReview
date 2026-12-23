import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../shared/services/api.service';

@Component({
    selector: 'app-login',
    imports: [RouterLink],
    templateUrl: './login.component.html',
    styleUrl: './login.component.scss'
})
export class LoginComponent {
    private readonly api = inject(ApiService);
    protected readonly loading = signal(false);
    protected readonly error = signal('');
    protected login(): void {
        this.loading.set(true);
        this.error.set('');
        this.api.startGitHubLogin().subscribe({
            next: ({ authorizationUrl }) => window.location.assign(authorizationUrl),
            error: () => {
                this.loading.set(false);
                this.error.set('Unable to connect to GitHub. Please try again.');
            }
        });
    }
}
