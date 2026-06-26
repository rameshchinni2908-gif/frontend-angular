import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { switchMap, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { API_BASE_URL } from './api.constants';
import { AuthService } from './auth.service';

const shouldSkipRefresh = (url: string) => (
    url.includes('/auth/login') ||
    url.includes('/auth/refresh-token') ||
    url.includes('/auth/forgot-password') ||
    url.includes('/auth/reset-password')
);

export const authInterceptor: HttpInterceptorFn = (req, next) => {
    const authService = inject(AuthService);
    const accessToken = authService.accessToken();
    const isApiRequest = req.url.startsWith(API_BASE_URL);

    let authRequest = req;

    if (isApiRequest || req.url.startsWith('/api/')) {
        authRequest = authRequest.clone({ withCredentials: true });
    }

    if (accessToken) {
        authRequest = authRequest.clone({ setHeaders: { Authorization: `Bearer ${accessToken}` } });
    }

    return next(authRequest).pipe(
        catchError((error: unknown) => {
            if (!(error instanceof HttpErrorResponse)) {
                return throwError(() => error);
            }

            if (error.status !== 401 || shouldSkipRefresh(req.url)) {
                return throwError(() => error);
            }

            return authService.refreshAccessToken().pipe(
                switchMap((newAccessToken) => {
                    const retryRequest = req.clone({
                        setHeaders: {
                            Authorization: `Bearer ${newAccessToken}`
                        }
                    });

                    return next(retryRequest);
                }),
                catchError((refreshError) => {
                    authService.clearSession();
                    return throwError(() => refreshError);
                })
            );
        })
    );
};
