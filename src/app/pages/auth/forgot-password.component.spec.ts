import { describe, beforeEach, afterEach, it, expect, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { ForgotPasswordComponent } from './forgot-password.component';
import { AuthService } from '../../common/services/auth.service';
import { AppNotificationService } from '../../common/services/notification.service';

describe('ForgotPasswordComponent', () => {
  let fixture: ComponentFixture<ForgotPasswordComponent>;
  let component: ForgotPasswordComponent;
  let authServiceMock: { forgotPassword: ReturnType<typeof vi.fn> };
  let notificationMock: {
    showSuccess: ReturnType<typeof vi.fn>;
    showError: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    authServiceMock = {
      forgotPassword: vi.fn(() =>
        of({
          message:
            'If an account exists with this email address, password reset instructions will be sent.',
        })
      ),
    };

    notificationMock = {
      showSuccess: vi.fn(),
      showError: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [ForgotPasswordComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceMock },
        { provide: AppNotificationService, useValue: notificationMock },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ForgotPasswordComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture?.destroy();
  });

  it('1. should load the Forgot Password page with empty invalid form', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Forgot Password?');
    expect(component.forgotPasswordForm).toBeDefined();
    expect(component.forgotPasswordForm.valid).toBe(false);
  });

  it('2. should reject invalid email addresses and block submission', () => {
    component.forgotPasswordForm.setValue({ email: 'not-an-email' });
    component.onSubmit();

    expect(component.forgotPasswordForm.get('email')?.hasError('email')).toBe(true);
    expect(component.isFieldInvalid('email')).toBe(true);
    expect(authServiceMock.forgotPassword).not.toHaveBeenCalled();
  });

  it('3 & 4. should submit valid email, show loading state, prevent duplicate submits, and display success notification', () => {
    const pending$ = new Subject<{ message: string }>();
    authServiceMock.forgotPassword.mockReturnValueOnce(pending$.asObservable());

    component.forgotPasswordForm.setValue({ email: 'user@example.com' });
    component.onSubmit();

    expect(component.isLoading).toBe(true);
    expect(authServiceMock.forgotPassword).toHaveBeenCalledTimes(1);
    expect(authServiceMock.forgotPassword).toHaveBeenCalledWith('user@example.com');

    // Repeated submit while request is in flight should be ignored
    component.onSubmit();
    expect(authServiceMock.forgotPassword).toHaveBeenCalledTimes(1);

    pending$.next({
      message:
        'If an account exists with this email address, password reset instructions will be sent.',
    });
    pending$.complete();

    expect(component.isLoading).toBe(false);
    expect(component.successMessage).toContain('password reset instructions');
    expect(notificationMock.showSuccess).toHaveBeenCalledWith(
      'Reset Link Sent',
      'If an account exists with this email address, password reset instructions will be sent.'
    );
  });

  it('should sanitize backend errors and display an error notification', () => {
    authServiceMock.forgotPassword.mockReturnValueOnce(
      throwError(() => ({
        status: 500,
        error: { message: 'Npgsql.NpgsqlException: connection refused at System.Net' },
      }))
    );

    component.forgotPasswordForm.setValue({ email: 'user@example.com' });
    component.onSubmit();

    expect(component.isLoading).toBe(false);
    expect(component.errorMessage).not.toContain('Npgsql');
    expect(component.errorMessage).toContain('server encountered an issue');
    expect(notificationMock.showError).toHaveBeenCalledWith(
      'Request Failed',
      expect.stringContaining('server encountered an issue')
    );
  });
});
