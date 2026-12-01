import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { AuthService } from '../../common/services/auth.service';
import { AppNotificationService } from '../../common/services/notification.service';
import { extractSafeAuthErrorMessage } from '../../common/functions/validation';
import { AppFloatingConfigurator } from '../../layout/component/app.floatingconfigurator';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    ButtonModule,
    InputTextModule,
    IconFieldModule,
    InputIconModule,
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
              Forgot Password?
            </h1>
            <p class="text-xs sm:text-sm text-neutral-400 leading-relaxed">
              Enter your registered email address to receive a password reset link.
            </p>
          </div>

          <!-- Success Alert Banner -->
          <div *ngIf="successMessage" class="mb-5 animate-fade-in" role="status" aria-live="polite">
            <div class="glass-success-banner p-3 rounded-xl flex items-start gap-2.5 text-xs">
              <i class="pi pi-check-circle text-sm shrink-0 mt-0.5 text-emerald-400" aria-hidden="true"></i>
              <div class="font-medium text-emerald-200 leading-relaxed">{{ successMessage }}</div>
            </div>
          </div>

          <!-- Error Alert Banner -->
          <div *ngIf="errorMessage" class="mb-5 animate-fade-in" role="alert" aria-live="assertive">
            <div class="glass-error-banner p-3 rounded-xl flex items-start gap-2.5 text-xs">
              <i class="pi pi-exclamation-circle text-sm shrink-0 mt-0.5 text-red-400" aria-hidden="true"></i>
              <div class="font-medium text-red-200 leading-relaxed">{{ errorMessage }}</div>
            </div>
          </div>

          <!-- Forgot Password Form -->
          <form [formGroup]="forgotPasswordForm" (ngSubmit)="onSubmit()" class="space-y-5" novalidate>
            <div class="space-y-2">
              <label for="email" class="block text-xs font-semibold tracking-wide text-neutral-300 uppercase">
                Email Address
              </label>
              <p-iconfield iconPosition="left" class="w-full block">
                <p-inputicon styleClass="pi pi-envelope text-neutral-400 text-sm"></p-inputicon>
                <input
                  pInputText
                  id="email"
                  type="email"
                  formControlName="email"
                  placeholder="name@example.com"
                  class="glass-input w-full py-2.5 sm:py-3 text-sm"
                  [ngClass]="{ 'input-invalid': isFieldInvalid('email') }"
                  [attr.aria-invalid]="isFieldInvalid('email')"
                  aria-describedby="email-error"
                  autocomplete="email"
                />
              </p-iconfield>
              <small id="email-error" *ngIf="isFieldInvalid('email')" class="text-red-400 text-xs block mt-1">
                <span *ngIf="forgotPasswordForm.get('email')?.hasError('required')">
                  Email address is required.
                </span>
                <span *ngIf="forgotPasswordForm.get('email')?.hasError('email')">
                  Please enter a valid email address.
                </span>
                <span *ngIf="forgotPasswordForm.get('email')?.hasError('maxlength')">
                  Email address cannot exceed 254 characters.
                </span>
              </small>
            </div>

            <div class="pt-2" [class.cursor-not-allowed]="isLoading || forgotPasswordForm.invalid">
              <p-button
                type="submit"
                [label]="isLoading ? 'Sending Reset Link...' : 'Send Reset Link'"
                [icon]="isLoading ? 'pi pi-spin pi-spinner' : 'pi pi-send'"
                [loading]="isLoading"
                [disabled]="isLoading || forgotPasswordForm.invalid"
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
export class ForgotPasswordComponent implements OnInit {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private notificationService = inject(AppNotificationService);

  forgotPasswordForm!: FormGroup;
  isLoading = false;
  errorMessage: string | null = null;
  successMessage: string | null = null;

  ngOnInit(): void {
    this.forgotPasswordForm = this.fb.group({
      email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    });
  }

  isFieldInvalid(field: string): boolean {
    const control = this.forgotPasswordForm.get(field);
    return !!(control && control.invalid && (control.dirty || control.touched));
  }

  onSubmit(): void {
    if (this.isLoading) {
      return;
    }

    this.errorMessage = null;
    this.successMessage = null;

    if (this.forgotPasswordForm.invalid) {
      this.forgotPasswordForm.markAllAsTouched();
      return;
    }

    const email = String(this.forgotPasswordForm.value.email ?? '').trim();
    this.isLoading = true;

    this.authService.forgotPassword(email).subscribe({
      next: (response) => {
        this.isLoading = false;
        const message =
          response?.message ||
          'If an account exists with this email address, password reset instructions will be sent.';
        this.successMessage = message;
        this.notificationService.showSuccess('Reset Link Sent', message);
      },
      error: (err) => {
        this.isLoading = false;
        const friendlyMessage = extractSafeAuthErrorMessage(
          err,
          'Unable to send password reset instructions right now. Please try again.'
        );
        this.errorMessage = friendlyMessage;
        this.notificationService.showError('Request Failed', friendlyMessage);
      },
    });
  }
}
