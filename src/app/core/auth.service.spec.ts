import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from './auth.service';

describe('AuthService', () => {
    let service: AuthService;
    let httpMock: HttpTestingController;

    beforeEach(() => {
        localStorage.clear();

        TestBed.configureTestingModule({
            providers: [
                AuthService,
                provideRouter([]),
                provideHttpClient(),
                provideHttpClientTesting()
            ]
        });

        service = TestBed.inject(AuthService);
        httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
        httpMock.verify();
        localStorage.clear();
    });

    it('logs in and persists auth session', () => {
        let emittedUserEmail: string | undefined;

        service.login('user@example.com', 'pass123').subscribe((user) => {
            emittedUserEmail = user.email;
        });

        const req = httpMock.expectOne('http://localhost:5000/api/auth/login');
        expect(req.request.method).toBe('POST');

        req.flush({
            accessToken: 'access-token-1',
            refreshToken: 'refresh-token-1',
            token: 'legacy-token',
            expiresIn: '3m',
            user: {
                id: 'u1',
                name: 'User',
                email: 'user@example.com'
            }
        });

        expect(emittedUserEmail).toBe('user@example.com');
        expect(service.isAuthenticated()).toBeTrue();
        expect(service.accessToken()).toBe('access-token-1');
        expect(service.refreshToken()).toBe('refresh-token-1');
        expect(service.user()?.email).toBe('user@example.com');
    });

    it('shares in-flight refresh token call', () => {
        localStorage.setItem('refreshToken', 'refresh-token-1');
        (service as any).refreshTokenSignal.set('refresh-token-1');

        let first: string | undefined;
        let second: string | undefined;
        let unexpectedError: unknown;

        service.refreshAccessToken().subscribe({
            next: (value) => {
                first = value;
            },
            error: (error) => {
                unexpectedError = error;
            }
        });

        service.refreshAccessToken().subscribe({
            next: (value) => {
                second = value;
            },
            error: (error) => {
                unexpectedError = error;
            }
        });

        const refreshRequests = httpMock.match('http://localhost:5000/api/auth/refresh-token');
        expect(refreshRequests.length).toBe(1);

        refreshRequests[0].flush({
            accessToken: 'access-token-2',
            refreshToken: 'refresh-token-2',
            expiresIn: '3m'
        });

        expect(first).toBe('access-token-2');
        expect(second).toBe('access-token-2');
        expect(unexpectedError).toBeUndefined();
        expect(service.accessToken()).toBe('access-token-2');
        expect(service.refreshToken()).toBe('refresh-token-2');
    });
});
