import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, finalize, map, Observable, of, shareReplay, tap, throwError } from 'rxjs';
import { API_BASE_URL } from './api.constants';
import { normalizeApiError } from './error.utils';
import { AuthLoginResponse, AuthRefreshResponse, User } from './models';

const ACCESS_TOKEN_KEY = 'token';
const USER_KEY = 'authUser';

@Injectable({ providedIn: 'root' })
export class AuthService {
    private readonly http = inject(HttpClient);
    private readonly router = inject(Router);

    private readonly accessTokenSignal = signal<string | null>(localStorage.getItem(ACCESS_TOKEN_KEY));
    private readonly userSignal = signal<User | null>(this.readStoredUser());
    private refreshInFlight$: Observable<string> | null = null;

    readonly accessToken = computed(() => this.accessTokenSignal());
    readonly user = computed(() => this.userSignal());
    readonly isAuthenticated = computed(() => Boolean(this.accessTokenSignal()));

    private readStoredUser(): User | null {
        const raw = localStorage.getItem(USER_KEY);

        if (!raw) {
            return null;
        }

        try {
            return JSON.parse(raw) as User;
        } catch {
            return null;
        }
    }

    private persistSession(data: { user?: User | null; accessToken?: string | null }) {
        if (data.user !== undefined) {
            this.userSignal.set(data.user);
            if (data.user) {
                localStorage.setItem(USER_KEY, JSON.stringify(data.user));
            } else {
                localStorage.removeItem(USER_KEY);
            }
        }

        if (data.accessToken !== undefined) {
            this.accessTokenSignal.set(data.accessToken);
            if (data.accessToken) {
                localStorage.setItem(ACCESS_TOKEN_KEY, data.accessToken);
            } else {
                localStorage.removeItem(ACCESS_TOKEN_KEY);
            }
        }

    }

    clearSession(redirectToLogin = true) {
        this.persistSession({ user: null, accessToken: null });

        if (redirectToLogin) {
            this.router.navigateByUrl('/');
        }
    }

    login(email: string, password: string): Observable<User> {
        return this.http.post<AuthLoginResponse>(`${API_BASE_URL}/auth/login`, { email, password }).pipe(
            tap((response) => {
                this.persistSession({
                    user: response.user,
                    accessToken: response.accessToken || response.token
                });
            }),
            map((response) => response.user),
            catchError((error) => throwError(() => normalizeApiError(error)))
        );
    }

    refreshAccessToken(): Observable<string> {
        if (this.refreshInFlight$) {
            return this.refreshInFlight$;
        }

        this.refreshInFlight$ = this.http
            .post<AuthRefreshResponse>(`${API_BASE_URL}/auth/refresh-token`, {})
            .pipe(
                tap((response) => {
                    this.persistSession({
                        accessToken: response.accessToken
                    });
                }),
                map((response) => response.accessToken),
                finalize(() => {
                    this.refreshInFlight$ = null;
                }),
                shareReplay(1)
            );

        return this.refreshInFlight$;
    }

    logout(): Observable<void> {
        const accessToken = this.accessTokenSignal();

        const request$: Observable<unknown> = accessToken
            ? this.http.post(`${API_BASE_URL}/auth/logout`, {})
            : of(null);

        return request$.pipe(
            catchError(() => of(null)),
            tap(() => this.clearSession(false)),
            map(() => void 0)
        );
    }

    forgotPassword(email: string): Observable<string> {
        return this.http.post<{ msg: string }>(`${API_BASE_URL}/auth/forgot-password`, { email }).pipe(
            map((response) => response.msg),
            catchError((error) => throwError(() => normalizeApiError(error)))
        );
    }

    resetPassword(token: string, newPassword: string): Observable<string> {
        return this.http
            .post<{ msg: string }>(`${API_BASE_URL}/auth/reset-password`, {
                token,
                newPassword
            })
            .pipe(
                map((response) => response.msg),
                catchError((error) => throwError(() => normalizeApiError(error)))
            );
    }

    changePassword(currentPassword: string, newPassword: string): Observable<string> {
        return this.http
            .patch<{ msg: string }>(`${API_BASE_URL}/auth/change-password`, {
                currentPassword,
                newPassword
            })
            .pipe(
                map((response) => response.msg),
                catchError((error) => throwError(() => normalizeApiError(error)))
            );
    }
}
