import { HttpInterceptorFn } from '@angular/common/http';

export const apiCredentialsInterceptor: HttpInterceptorFn = (request, next) =>
    next(request.clone({ withCredentials: true }));
