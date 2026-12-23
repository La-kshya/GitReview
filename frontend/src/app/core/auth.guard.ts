import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { ApiService } from '../shared/services/api.service';

export const authGuard: CanActivateFn = () => {
    const api = inject(ApiService);
    const router = inject(Router);

    return api.currentUser().pipe(
        map(() => true),
        catchError(() => of(router.createUrlTree(['/login'])))
    );
};
