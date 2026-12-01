import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { PasswordModule } from 'primeng/password';
import { AuthService } from '../../common/services/auth.service';
import { AppNotificationService } from '../../common/services/notification.service';
import { extractSafeAuthErrorMessage, passwordMatchValidator } from '../../common/functions/validation';
import { AppFloatingConfigurator } from '../../layout/component/app.floatingconfigurator';

const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 100;
const REDIRECT_DELAY_MS = 2000;

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    ButtonModule,
    PasswordModule,
    AppFloatingConfigurator,
  ],
  styleUrl: './auth-glass.scss',
  template: `
    <app-floating-configurator />

    <main class="glass-login-viewport min-h-screen w-full flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      <div class="glow-orb glow-orb-top" aria-hidden="true"></div>
      <div class="glow-orb glow-orb-bottom" aria-hidden="true"></div>

      <div class="w-full max-w-[420px] relative z-10">
        <div class="glass-card p-6 sm:p-10">
          <!-- Brand Logo & Heading -->
          <div class="text-center mb-8">
            <div class="inline-flex items-center justify-center mb-4">
              <img
                src="assets/images/logo.png"
                alt="Freewheel Factory Logo"
                class="h-20 w-auto object-contain drop-shadow-md"
                onerror="this.style.display='none'"
              />
            </div>

            <span class="text-[11px] font-bold uppercase tracking-[0.2em] text-[#fc5d00] block mb-1">
              Freewheel Factory
            </span>
            <h1 class="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-2 mb-2">
              Reset Password
            </h1>
            <p class="text-xs sm:text-sm text-neutral-400 leading-relaxed">
              Create a strong new password for your Freewheel Factory account.
            </p>
          </div>

          <!-- Missing Token Warning -->
          <div *ngIf="!hasValidToken" class="mb-5 animate-fade-in" role="alert" aria-live="assertive">
            <div class="glass-error-banner p-3.5 rounded-xl flex items-start gap-2.5 text-xs">
              <i class="pi pi-exclamation-triangle text-sm shrink-0 mt-0.5 text-red-400" aria-hidden="true"></i>
              <div class="text-red-200 leading-relaxed">
                <p class="font-semibold mb-1">Invalid or missing reset link</p>
                <p class="text-red-200/85">
                  No password reset token was found in the URL. Please request a new reset link.
                </p>
                <a
                  routerLink="/forgot-password"
                  class="inline-flex items-center gap-1.5 mt-2 font-semibold text-[#fc5d00] hover:underline"
                >
                  Request a new reset link
                  <i class="pi pi-arrow-right text-[10px]" aria-hidden="true"></i>
                </a>
              </div>
            </div>
          </div>

          <!-- Success Alert Banner -->
          <div *ngIf="successMessage" class="mb-5 animate-fade-in" role="status" aria-live="polite">
            <div class="glass-success-banner p-3 rounded-xl flex items-start gap-2.5 text-xs">
              <i class="pi pi-check-circle text-sm shrink-0 mt-0.5 text-emerald-400" aria-hidden="true"></i>
              <div class="font-medium text-emerald-200 leading-relaxed">
                {{ successMessage }} Redirecting to login...
              </div>
            </div>
          </div>

          <!-- Error Alert Banner -->
          <div *ngIf="errorMessage && hasValidToken" class="mb-5 animate-fade-in" role="alert" aria-live="assertive">
            <div class="glass-error-banner p-3 rounded-xl flex items-start gap-2.5 text-xs">
              <i class="pi pi-exclamation-circle text-sm shrink-0 mt-0.5 text-red-400" aria-hidden="true"></i>
              <div class="font-medium text-red-200 leading-relaxed">{{ errorMessage }}</div>
            </div>
          </div>

          <!-- Reset Password Form -->
          <form [formGroup]="resetPasswordForm" (ngSubmit)="onSubmit()" class="space-y-5" novalidate>
            <!-- New Password -->
            <div class="space-y-2">
              <label for="newPassword" class="block text-xs font-semibold tracking-wide text-neutral-300 uppercase">
                New Password
              </label>
              <p-password
                inputId="newPassword"
                formControlName="newPassword"
                placeholder="Enter new password"
                [toggleMask]="true"
                [feedback]="false"
                [fluid]="true"
                styleClass="w-full glass-password-wrapper"
                inputStyleClass="glass-input w-full py-2.5 sm:py-3 text-sm"
                [ngClass]="{ 'input-invalid': isFieldInvalid('newPassword') }"
                autocomplete="new-password"
              ></p-password>
              <small *ngIf="isFieldInvalid('newPassword')" class="text-red-400 text-xs block mt-1">
                <span *ngIf="resetPasswordForm.get('newPassword')?.hasError('required')">
                  New password is required.
                </span>
                <span *ngIf="resetPasswordForm.get('newPassword')?.hasError('minlength')">
                  Password must be at least 8 characters.
                </span>
                <span *ngIf="resetPasswordForm.get('newPassword')?.hasError('maxlength')">
                  Password cannot exceed 100 characters.
                </span>
              </small>
            </div>

            <!-- Confirm Password -->
            <div class="space-y-2">
              <label for="confirmPassword" class="block text-xs font-semibold tracking-wide text-neutral-300 uppercase">
                Confirm Password
              </label>
              <p-password
                inputId="confirmPassword"
                formControlName="confirmPassword"
                placeholder="Re-enter new password"
                [toggleMask]="true"
                [feedback]="false"
                [fluid]="true"
                styleClass="w-full glass-password-wrapper"
                inputStyleClass="glass-input w-full py-2.5 sm:py-3 text-sm"
                [ngClass]="{ 'input-invalid': isConfirmPasswordInvalid() }"
                autocomplete="new-password"
              ></p-password>
              <small *ngIf="isConfirmPasswordInvalid()" class="text-red-400 text-xs block mt-1">
                <span *ngIf="resetPasswordForm.get('confirmPassword')?.hasError('required')">
                  Please confirm your new password.
                </span>
                <span
                  *ngIf="
                    !resetPasswordForm.get('confirmPassword')?.hasError('required') &&
                    resetPasswordForm.hasError('passwordMismatch')
                  "
                >
                  Passwords do not match.
                </span>
              </small>
            </div>

            <div
              class="pt-2"
              [class.cursor-not-allowed]="isLoading || !hasValidToken || isResetCompleted || resetPasswordForm.invalid"
            >
              <p-button
                type="submit"
                [label]="isLoading ? 'Resetting Password...' : 'Reset Password'"
                [icon]="isLoading ? 'pi pi-spin pi-spinner' : 'pi pi-key'"
                [loading]="isLoading"
                [disabled]="isLoading || !hasValidToken || isResetCompleted || resetPasswordForm.invalid"
                styleClass="w-full py-3 font-semibold text-sm glass-submit-btn"
              ></p-button>
            </div>
          </form>

          <!-- Back to Login -->
          <div class="mt-6 pt-5 border-t border-white/10 text-center">
            <a
              routerLink="/admin/login"
              class="inline-flex items-center gap-2 text-xs font-medium text-neutral-400 hover:text-[#fc5d00] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#fc5d00] rounded px-2 py-1 transition-colors"
            >
              <i class="pi pi-arrow-left text-[11px]" aria-hidden="true"></i>
              <span>Back to Login</span>
            </a>
          </div>
        </div>
      </div>
    </main>
  `,
})
export class ResetPasswordComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private authService = inject(AuthService);
  private notificationService = inject(AppNotificationService);

  resetPasswordForm!: FormGroup;
  isLoading = false;
  isResetCompleted = false;
  errorMessage: string | null = null;
  successMessage: string | null = null;

  private resetToken = '';
  private routeSub?: Subscription;
  private redirectTimeoutId: ReturnType<typeof setTimeout> | null = null;

  get hasValidToken(): boolean {
    return this.resetToken.length > 0;
  }

  ngOnInit(): void {
    this.initForm();

    this.resetToken = this.extractTokenFromSnapshot();
    this.routeSub = this.route.paramMap.subscribe((params) => {
      const nextToken = (params.get('token') ?? '').trim();
      if (nextToken !== this.resetToken) {
        this.resetToken = nextToken;
        this.isResetCompleted = false;
        this.errorMessage = null;
        this.successMessage = null;
      }
    });
  }

  ngOnDestroy(): void {
    this.routeSub?.unsubscribe();
    if (this.redirectTimeoutId !== null) {
      clearTimeout(this.redirectTimeoutId);
      this.redirectTimeoutId = null;
    }
  }

  private initForm(): void {
    this.resetPasswordForm = this.fb.group(
      {
        newPassword: [
          '',
          [
            Validators.required,
            Validators.minLength(PASSWORD_MIN_LENGTH),
            Validators.maxLength(PASSWORD_MAX_LENGTH),
          ],
        ],
        confirmPassword: ['', [Validators.required]],
      },
      { validators: passwordMatchValidator('newPassword', 'confirmPassword') }
    );
  }

  private extractTokenFromSnapshot(): string {
    const paramToken = this.route.snapshot?.paramMap?.get('token');
    return typeof paramToken === 'string' ? paramToken.trim() : '';
  }

  isFieldInvalid(field: string): boolean {
    const control = this.resetPasswordForm.get(field);
    return !!(control && control.invalid && (control.dirty || control.touched));
  }

  isConfirmPasswordInvalid(): boolean {
    const confirmControl = this.resetPasswordForm.get('confirmPassword');
    const interacted = !!(confirmControl && (confirmControl.dirty || confirmControl.touched));
    if (!interacted) {
      return false;
    }
    return Boolean(confirmControl?.invalid || this.resetPasswordForm.hasError('passwordMismatch'));
  }

  onSubmit(): void {
    if (this.isLoading || this.isResetCompleted) {
      return;
    }

    this.errorMessage = null;
    this.successMessage = null;

    if (!this.hasValidToken) {
      const missingTokenMsg = 'Invalid or missing reset token. Please request a new password reset link.';
      this.errorMessage = missingTokenMsg;
      this.notificationService.showError('Invalid Token', missingTokenMsg);
      return;
    }

    if (this.resetPasswordForm.invalid) {
      this.resetPasswordForm.markAllAsTouched();
      return;
    }

    const newPassword = String(this.resetPasswordForm.value.newPassword ?? '');
    this.isLoading = true;

    this.authService.resetPassword(this.resetToken, newPassword).subscribe({
      next: (response) => {
        this.isLoading = false;
        this.isResetCompleted = true;
        this.resetToken = '';

        this.resetPasswordForm.reset({ newPassword: '', confirmPassword: '' });
        this.resetPasswordForm.markAsPristine();
        this.resetPasswordForm.markAsUntouched();

        const message = response?.message || 'Password updated successfully';
        this.successMessage = message;
        this.notificationService.showSuccess('Password Reset', message);

        this.redirectTimeoutId = setTimeout(() => {
          this.router.navigate(['/admin/login']);
        }, REDIRECT_DELAY_MS);
      },
      error: (err) => {
        this.isLoading = false;
        const friendlyMessage = extractSafeAuthErrorMessage(
          err,
          'Unable to reset your password. Your reset link may be invalid or expired.'
        );
        this.errorMessage = friendlyMessage;
        this.notificationService.showError('Reset Failed', friendlyMessage);
      },
    });
  }
}
