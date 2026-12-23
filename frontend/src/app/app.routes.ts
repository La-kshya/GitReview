import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';
import { ApiService } from './shared/services/api.service';
import { DemoService } from './shared/services/demo.service';

const workspace: Routes = [
    {
        path: 'dashboard',
        loadComponent: () => import('./components/dashboard/dashboard.component').then(m => m.DashboardComponent)
    },
    {
        path: 'history',
        data: { history: true },
        loadComponent: () => import('./components/dashboard/dashboard.component').then(m => m.DashboardComponent)
    },
    {
        path: 'repositories',
        loadComponent: () =>
            import('./components/repositories/repositories.component').then(
                (module) => module.RepositoriesComponent
            )
    },
    {
        path: 'repositories/:repositoryId/prs',
        loadComponent: () =>
            import('./components/pull-requests/pull-requests.component').then(
                (module) => module.PullRequestsComponent
            )
    },
    {
        path: 'prs/:id',
        loadComponent: () =>
            import('./components/pull-request-detail/pull-request-detail.component').then(
                (module) => module.PullRequestDetailComponent
            )
    },
    { path: '', pathMatch: 'full', redirectTo: 'repositories' }
];

export const routes: Routes = [
    { path: 'login', loadComponent: () => import('./components/login/login.component').then(m => m.LoginComponent) },
    { path: 'demo', providers: [{ provide: ApiService, useClass: DemoService }], children: workspace },
    { path: '', canActivate: [authGuard], children: workspace },
    { path: '**', redirectTo: '' }
];
