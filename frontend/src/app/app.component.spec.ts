import { OverlayContainer } from '@angular/cdk/overlay';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { MatSnackBar } from '@angular/material/snack-bar';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AppComponent } from './app.component';
import { ApiService } from './shared/services/api.service';

describe('Profile menu', () => {
    let fixture: ComponentFixture<AppComponent>;
    let host: HTMLElement;
    let overlay: HTMLElement;
    const api = {
        currentUser: jest.fn(),
        logout: jest.fn()
    };

    beforeEach(async () => {
        api.currentUser.mockReturnValue(of({
            id: 'user-id',
            githubId: 42,
            login: 'octocat',
            name: 'Octo Cat',
            avatarUrl: 'https://avatars.githubusercontent.com/u/42'
        }));
        api.logout.mockReturnValue(of(undefined));
        await TestBed.configureTestingModule({
            imports: [AppComponent],
            providers: [
                provideRouter([]),
                provideNoopAnimations(),
                { provide: ApiService, useValue: api }
            ]
        }).compileComponents();
        fixture = TestBed.createComponent(AppComponent);
        host = fixture.nativeElement;
        overlay = TestBed.inject(OverlayContainer).getContainerElement();
        fixture.detectChanges();
    });

    async function openMenu(): Promise<void> {
        host.querySelector<HTMLButtonElement>('.profile-button')!.click();
        fixture.detectChanges();
        await fixture.whenStable();
    }

    it('replaces an unavailable profile image with an account icon', () => {
        host.querySelector('img.avatar')!.dispatchEvent(new Event('error'));
        fixture.detectChanges();

        expect(host.querySelector('img.avatar')).toBeNull();
        expect(host.querySelector('.avatar-fallback')?.textContent).toContain('account_circle');
    });

    it('opens logout from the profile and removes the toolbar after logout', async () => {
        const navigate = jest.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
        await openMenu();
        overlay.querySelector<HTMLButtonElement>('[mat-menu-item]')!.click();
        fixture.detectChanges();

        expect(api.logout).toHaveBeenCalled();
        expect(navigate).toHaveBeenCalledWith(['/login']);
        expect(host.querySelector('.profile-button')).toBeNull();
        expect(host.querySelector('nav')).toBeNull();
    });

    it('keeps the profile available and notifies the user when logout fails', async () => {
        const error = new Error('Network failure');
        api.logout.mockReturnValue(throwError(() => error));
        const notify = jest.spyOn(TestBed.inject(MatSnackBar), 'open');
        const log = jest.spyOn(console, 'error').mockImplementation(() => undefined);
        try {
            await openMenu();
            overlay.querySelector<HTMLButtonElement>('[mat-menu-item]')!.click();
            fixture.detectChanges();

            expect(host.querySelector('.profile-button')).not.toBeNull();
            expect(notify).toHaveBeenCalledWith(
                'Unable to log out. Please try again.', 'Close', { duration: 5000 }
            );
        } finally {
            log.mockRestore();
        }
    });
});
