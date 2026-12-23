import { AsyncPipe } from '@angular/common';
import { Component, ElementRef, HostListener, ViewChild, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatMenuModule } from '@angular/material/menu';
import { MatSnackBar } from '@angular/material/snack-bar';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { catchError, of } from 'rxjs';
import { ApiService } from './shared/services/api.service';

@Component({
    selector: 'app-root',
    imports: [AsyncPipe, RouterLink, RouterLinkActive, RouterOutlet, MatMenuModule],
    templateUrl: './app.component.html'
})
export class AppComponent {
    private readonly api = inject(ApiService);
    private readonly router = inject(Router);
    private readonly snackBar = inject(MatSnackBar);
    protected user$ = this.api.currentUser().pipe(catchError(() => of(null)));
    protected readonly avatarFailed = signal(false);
    protected readonly loggingOut = signal(false);
    protected readonly light = signal(localStorage.getItem('gitreview-theme') === 'light');
    protected readonly compact = signal(false);
    protected readonly demo = signal(false);
    protected readonly query = signal('');
    protected readonly links = [
        { path: '/dashboard', icon: 'dashboard', name: 'Dashboard' },
        { path: '/repositories', icon: 'folder_open', name: 'Repositories' },
        { path: '/history', icon: 'history', name: 'Review history' }
    ];
    @ViewChild('palette') private palette?: ElementRef<HTMLDialogElement>;
    @ViewChild('search') private search?: ElementRef<HTMLInputElement>;

    constructor() {
        document.documentElement.classList.toggle('light', this.light());
        this.router.events.pipe(takeUntilDestroyed()).subscribe(event => {
            if (event instanceof NavigationEnd) this.demo.set(event.urlAfterRedirects.startsWith('/demo/'));
        });
    }

    protected prefix() { return this.demo() ? '/demo' : ''; }
    protected matches() { return this.links.filter(link => link.name.toLowerCase().includes(this.query().toLowerCase())); }
    protected jump() {
        const item = this.matches()[0];
        if (item) {
            this.palette?.nativeElement.close();
            void this.router.navigateByUrl(this.prefix() + item.path);
        }
    }
    @HostListener('document:keydown', ['$event'])
    protected shortcut(event: KeyboardEvent) {
        if (this.palette && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
            event.preventDefault();
            this.openMenu();
        }
    }
    protected openMenu() {
        this.query.set('');
        if (this.search) this.search.nativeElement.value = '';
        this.palette?.nativeElement.showModal();
    }
    protected toggleTheme() {
        this.light.update(value => !value);
        document.documentElement.classList.toggle('light', this.light());
        localStorage.setItem('gitreview-theme', this.light() ? 'light' : 'dark');
    }
    protected logout(): void {
        this.loggingOut.set(true);
        this.api.logout().subscribe({
            next: () => {
                this.user$ = of(null);
                this.loggingOut.set(false);
                void this.router.navigate(['/login']);
            },
            error: (error: unknown) => {
                this.loggingOut.set(false);
                console.error('Logout failed', error);
                this.snackBar.open('Unable to log out. Please try again.', 'Close', { duration: 5000 });
            }
        });
    }
}
