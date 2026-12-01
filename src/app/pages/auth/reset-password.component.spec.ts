import { describe, beforeEach, afterEach, it, expect, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { BehaviorSubject, of, throwError } from 'rxjs';
import { ResetPasswordComponent } from './reset-password.component';
import { AuthService } from '../../common/services/auth.service';
import { AppNotificationService } from '../../common/services/notification.service';

describe('ResetPasswordComponent', () => {
  let fixture: ComponentFixture<ResetPasswordComponent>;
  let component: ResetPasswordComponent;
  let authServiceMock: { resetPassword: ReturnType<typeof vi.fn> };
  let notificationMock: {
    showSuccess: ReturnType<typeof vi.fn>;
    showError: ReturnType<typeof vi.fn>;
  };
  let paramMap$: BehaviorSubject<ReturnType<typeof convertToParamMap>>;
  let router: Router;

  async function setupWithToken(token: string | null) {
    paramMap$ = new BehaviorSubject(convertToParamMap(token ? { token } : {}));

    await TestBed.configureTestingModule({
      imports: [ResetPasswordComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceMock },
        { provide: AppNotificationService, useValue: notificationMock },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: paramMap$.value },
            paramMap: paramMap$.asObservable(),
          },
        },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture = TestBed.createComponent(ResetPasswordComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  beforeEach(() => {
    vi.useFakeTimers();
    sessionStorage.clear();
    localStorage.clear();

    authServiceMock = {
      resetPassword: vi.fn(() => of({ message: 'Password updated successfully' })),
    };

    notificationMock = {
      showSuccess: vi.fn(),
      showError: vi.fn(),
    };
  });

  afterEach(() => {
    fixture?.destroy();
    vi.useRealTimers();
    sessionStorage.clear();
    localStorage.clear();
  });

  it('5. should extract URL token from ActivatedRoute without storing it in storage', async () => {
    await setupWithToken('abcdef1234567890');

    expect(component.hasValidToken).toBe(true);
    expect(sessionStorage.length).toBe(0);
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i) ?? '';
      expect(key).not.toContain('abcdef1234567890');
      expect(localStorage.getItem(key) ?? '').not.toContain('abcdef1234567890');
    }
  });

  it('6. should handle missing token safely and prevent submission', async () => {
    await setupWithToken(null);

    expect(component.hasValidToken).toBe(false);

    component.resetPasswordForm.setValue({
      newPassword: 'NewSecurePassword123!',
      confirmPassword: 'NewSecurePassword123!',
    });
    component.onSubmit();

    expect(authServiceMock.resetPassword).not.toHaveBeenCalled();
    expect(component.errorMessage).toContain('missing reset token');
    expect(notificationMock.showError).toHaveBeenCalledWith(
      'Invalid Token',
      expect.stringContaining('missing reset token')
    );
  });

  it('7. should reject passwords that do not match via custom FormGroup validator', async () => {
    await setupWithToken('abcdef1234567890');

    component.resetPasswordForm.setValue({
      newPassword: 'NewSecurePassword123!',
      confirmPassword: 'DifferentPassword123!',
    });
    component.resetPasswordForm.get('confirmPassword')?.markAsTouched();
    component.onSubmit();

    expect(component.resetPasswordForm.hasError('passwordMismatch')).toBe(true);
    expect(component.isConfirmPasswordInvalid()).toBe(true);
    expect(authServiceMock.resetPassword).not.toHaveBeenCalled();
  });

  it('8. should reject password shorter than 8 characters', async () => {
    await setupWithToken('abcdef1234567890');

    component.resetPasswordForm.setValue({
      newPassword: 'Short1!',
      confirmPassword: 'Short1!',
    });
    component.onSubmit();

    expect(component.resetPasswordForm.get('newPassword')?.hasError('minlength')).toBe(true);
    expect(authServiceMock.resetPassword).not.toHaveBeenCalled();
  });

  it('9. should reject password longer than 100 characters', async () => {
    await setupWithToken('abcdef1234567890');

    const tooLong = 'A'.repeat(101);
    component.resetPasswordForm.setValue({
      newPassword: tooLong,
      confirmPassword: tooLong,
    });
    component.onSubmit();

    expect(component.resetPasswordForm.get('newPassword')?.hasError('maxlength')).toBe(true);
    expect(authServiceMock.resetPassword).not.toHaveBeenCalled();
  });

  it('10 & 12. should submit valid password, show toast, clear inputs, block reuse, and redirect to login after ~2s', async () => {
    await setupWithToken('abcdef1234567890');

    component.resetPasswordForm.setValue({
      newPassword: 'NewSecurePassword123!',
      confirmPassword: 'NewSecurePassword123!',
    });
    component.onSubmit();

    expect(authServiceMock.resetPassword).toHaveBeenCalledTimes(1);
    expect(authServiceMock.resetPassword).toHaveBeenCalledWith(
      'abcdef1234567890',
      'NewSecurePassword123!'
    );

    expect(component.isLoading).toBe(false);
    expect(component.isResetCompleted).toBe(true);
    expect(component.resetPasswordForm.value).toEqual({
      newPassword: '',
      confirmPassword: '',
    });
    expect(notificationMock.showSuccess).toHaveBeenCalledWith(
      'Password Reset',
      'Password updated successfully'
    );

    // Resubmission with same token must be blocked
    component.resetPasswordForm.setValue({
      newPassword: 'AnotherPassword123!',
      confirmPassword: 'AnotherPassword123!',
    });
    component.onSubmit();
    expect(authServiceMock.resetPassword).toHaveBeenCalledTimes(1);

    // Redirect happens after ~2 seconds
    expect(router.navigate).not.toHaveBeenCalled();
    vi.advanceTimersByTime(2000);
    expect(router.navigate).toHaveBeenCalledWith(['/admin/login']);
  });

  it('11. should display appropriate error for expired or invalid token without exposing raw traces', async () => {
    await setupWithToken('expired-token-123');

    authServiceMock.resetPassword.mockReturnValueOnce(
      throwError(() => ({
        status: 400,
        error: { message: 'Invalid or expired token' },
      }))
    );

    component.resetPasswordForm.setValue({
      newPassword: 'NewSecurePassword123!',
      confirmPassword: 'NewSecurePassword123!',
    });
    component.onSubmit();

    expect(component.isLoading).toBe(false);
    expect(component.isResetCompleted).toBe(false);
    expect(component.errorMessage).toBe('Invalid or expired token');
    expect(notificationMock.showError).toHaveBeenCalledWith(
      'Reset Failed',
      'Invalid or expired token'
    );
  });
});
