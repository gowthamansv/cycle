import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { PasswordModule } from 'primeng/password';
import { InputTextModule } from 'primeng/inputtext';
import { AuthService } from '../../common/services/auth.service';
import { AppNotificationService } from '../../common/services/notification.service';
import { extractSafeAuthErrorMessage, passwordMatchValidator } from '../../common/functions/validation';
import { AppFloatingConfigurator } from '../../layout/component/app.floatingconfigurator';

const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 100;
const REDIRECT_DELAY_MS = 2000;

@Component({
  selector: 'app-activate-account',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    ButtonModule,
    PasswordModule,
    InputTextModule,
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
              Activate Account
            </h1>
            <p class="text-xs sm:text-sm text-neutral-400 leading-relaxed">
              Set a strong password to activate your Freewheel Factory account.
            </p>
          </div>

          <div *ngIf="!hasValidToken() && !successMessage()" class="mb-5 animate-fade-in" role="alert" aria-live="assertive">
            <div class="glass-error-banner p-3.5 rounded-xl flex items-start gap-2.5 text-xs">
              <i class="pi pi-exclamation-triangle text-sm shrink-0 mt-0.5 text-red-400" aria-hidden="true"></i>
              <div class="text-red-200 leading-relaxed">
                <p class="font-semibold mb-1">Invalid or missing activation link</p>
                <p class="text-red-200/85">
                  No activation token was found in the URL. Request a new activation email below.
                </p>
              </div>
            </div>
          </div>

          <div *ngIf="successMessage()" class="mb-5 animate-fade-in" role="status" aria-live="polite">
            <div class="glass-success-banner p-3 rounded-xl flex items-start gap-2.5 text-xs">
              <i class="pi pi-check-circle text-sm shrink-0 mt-0.5 text-emerald-400" aria-hidden="true"></i>
              <div class="font-medium text-emerald-200 leading-relaxed">
                {{ successMessage() }} Redirecting to login...
              </div>
            </div>
          </div>

          <div *ngIf="errorMessage()" class="mb-5 animate-fade-in" role="alert" aria-live="assertive">
            <div class="glass-error-banner p-3 rounded-xl flex items-start gap-2.5 text-xs">
              <i class="pi pi-exclamation-circle text-sm shrink-0 mt-0.5 text-red-400" aria-hidden="true"></i>
              <span class="font-medium text-red-200 leading-relaxed">{{ errorMessage() }}</span>
            </div>
          </div>

          <form *ngIf="hasValidToken() && !successMessage()" [formGroup]="activateForm" (ngSubmit)="onSubmit()" novalidate>
            <div class="mb-4">
              <label for="newPassword" class="block text-xs font-semibold text-neutral-300 uppercase tracking-wider mb-2">
                New Password
              </label>
              <p-password
                inputId="newPassword"
                formControlName="newPassword"
                [toggleMask]="true"
                [feedback]="false"
                placeholder="At least 8 characters"
                styleClass="w-full"
                inputStyleClass="w-full"
              />
            </div>

            <div class="mb-6">
              <label for="confirmPassword" class="block text-xs font-semibold text-neutral-300 uppercase tracking-wider mb-2">
                Confirm Password
              </label>
              <p-password
                inputId="confirmPassword"
                formControlName="confirmPassword"
                [toggleMask]="true"
                [feedback]="false"
                placeholder="Repeat your password"
                styleClass="w-full"
                inputStyleClass="w-full"
              />
            </div>

            <button
              pButton
              type="submit"
              label="Activate Account"
              [loading]="isSubmitting()"
              [disabled]="activateForm.invalid || isSubmitting()"
              class="w-full py-3 font-semibold text-sm rounded-xl bg-[#fc5d00] border-[#fc5d00] text-white hover:bg-[#e55400]"
            ></button>
          </form>

          <!-- Resend Activation Section -->
          <div class="mt-6 pt-5 border-t border-white/10">
            <p class="text-xs text-neutral-400 mb-3">
              Need a new activation link? Enter your account email:
            </p>
            <div *ngIf="resendMessage()" class="mb-3 p-2.5 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-xs text-emerald-200" role="status">
              {{ resendMessage() }}
            </div>
            <form [formGroup]="resendForm" (ngSubmit)="onResend()" class="flex gap-2" novalidate>
              <input
                pInputText
                type="email"
                formControlName="email"
                placeholder="you@example.com"
                class="flex-1 text-xs"
              />
              <button
                pButton
                type="submit"
                label="Resend"
                [loading]="isResending()"
                [disabled]="resendForm.invalid || isResending()"
                class="text-xs px-3 py-2"
              ></button>
            </form>
          </div>

          <div class="mt-6 text-center">
            <a routerLink="/admin/login" class="text-xs text-neutral-400 hover:text-white transition-colors">
              Back to Login
            </a>
          </div>
        </div>
      </div>
    </main>
  `,
})
export class ActivateAccountComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private authService = inject(AuthService);
  private notificationService = inject(AppNotificationService);

  private token = '';
  private redirectTimer: ReturnType<typeof setTimeout> | null = null;
  private subs = new Subscription();

  hasValidToken = signal(false);
  isSubmitting = signal(false);
  isResending = signal(false);
  successMessage = signal('');
  errorMessage = signal('');
  resendMessage = signal('');

  activateForm: FormGroup = this.fb.group(
    {
      newPassword: ['', [Validators.required, Validators.minLength(PASSWORD_MIN_LENGTH), Validators.maxLength(PASSWORD_MAX_LENGTH)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: passwordMatchValidator }
  );

  resendForm: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
  });

  ngOnInit(): void {
    const queryToken = this.route.snapshot.queryParamMap.get('token')?.trim() || '';
    const paramToken = this.route.snapshot.paramMap.get('token')?.trim() || '';
    this.token = queryToken || paramToken;
    this.hasValidToken.set(this.token.length > 0);
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
    if (this.redirectTimer) {
      clearTimeout(this.redirectTimer);
    }
  }

  onSubmit(): void {
    if (!this.hasValidToken() || this.activateForm.invalid || this.isSubmitting()) {
      this.activateForm.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set('');
    const newPassword = String(this.activateForm.value.newPassword || '');

    this.subs.add(
      this.authService.activateAccount(this.token, newPassword).subscribe({
        next: (res) => {
          this.isSubmitting.set(false);
          this.successMessage.set(res?.message || 'Account activated successfully.');
          this.activateForm.reset();
          this.notificationService.showSuccess('Account Activated', this.successMessage());
          this.redirectTimer = setTimeout(() => {
            this.router.navigate(['/admin/login']);
          }, REDIRECT_DELAY_MS);
        },
        error: (err) => {
          this.isSubmitting.set(false);
          this.errorMessage.set(
            extractSafeAuthErrorMessage(
              err,
              'Unable to activate account. The activation link may be invalid or expired.'
            )
          );
        },
      })
    );
  }

  onResend(): void {
    if (this.resendForm.invalid || this.isResending()) {
      this.resendForm.markAllAsTouched();
      return;
    }

    this.isResending.set(true);
    this.resendMessage.set('');
    this.errorMessage.set('');
    const email = String(this.resendForm.value.email || '').trim();

    this.subs.add(
      this.authService.resendActivation(email).subscribe({
        next: (res) => {
          this.isResending.set(false);
          this.resendMessage.set(
            res?.message ||
              'If an eligible pending account exists for that email, a new activation link has been sent.'
          );
        },
        error: (err) => {
          this.isResending.set(false);
          this.errorMessage.set(
            extractSafeAuthErrorMessage(
              err,
              'Unable to process activation resend right now. Please try again later.'
            )
          );
        },
      })
    );
  }
}
