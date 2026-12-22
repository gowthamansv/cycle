import { Component, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { ClientPortalService } from '../../services/client-portal.service';

@Component({
  selector: 'app-portal-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, ButtonModule, InputTextModule],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-surface-50 dark:bg-surface-950 p-4">
      <div class="w-full max-w-md bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-2xl p-6 shadow-lg flex flex-col gap-5">
        <div class="text-center">
          <h1 class="text-2xl font-bold text-surface-900 dark:text-surface-0">Customer Portal</h1>
          <p class="text-sm text-muted-color mt-1">Sign in with your registered workshop phone number.</p>
        </div>

        @if (errorMessage()) {
          <div class="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 text-red-700 dark:text-red-300 text-sm">
            {{ errorMessage() }}
          </div>
        }

        @if (infoMessage()) {
          <div class="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 text-blue-700 dark:text-blue-300 text-sm">
            {{ infoMessage() }}
          </div>
        }

        <div class="flex flex-col gap-1.5">
          <label for="portal-phone" class="text-sm font-medium">Registered Phone Number *</label>
          <input
            id="portal-phone"
            type="tel"
            pInputText
            [(ngModel)]="phone"
            [disabled]="otpSent()"
            placeholder="+91 98765 43210"
          />
        </div>

        <fieldset class="flex flex-col gap-1.5 border-0 p-0 m-0">
          <legend class="text-sm font-medium mb-1">OTP Delivery Channel *</legend>
          <div class="grid grid-cols-2 gap-2">
            <button
              type="button"
              class="p-2.5 rounded-lg border text-sm font-medium cursor-pointer transition-colors"
              [class.border-primary]="channel() === 'SMS'"
              [class.bg-primary-50]="channel() === 'SMS'"
              [class.text-primary]="channel() === 'SMS'"
              [class.border-surface-300]="channel() !== 'SMS'"
              [attr.aria-pressed]="channel() === 'SMS'"
              (click)="channel.set('SMS')"
            >
              <i class="pi pi-mobile mr-1.5"></i>SMS
            </button>
            <button
              type="button"
              class="p-2.5 rounded-lg border text-sm font-medium cursor-pointer transition-colors"
              [class.border-primary]="channel() === 'WhatsApp'"
              [class.bg-primary-50]="channel() === 'WhatsApp'"
              [class.text-primary]="channel() === 'WhatsApp'"
              [class.border-surface-300]="channel() !== 'WhatsApp'"
              [attr.aria-pressed]="channel() === 'WhatsApp'"
              (click)="channel.set('WhatsApp')"
            >
              <i class="pi pi-whatsapp mr-1.5"></i>WhatsApp
            </button>
          </div>
        </fieldset>

        @if (!otpSent()) {
          <p-button
            [label]="loading() ? 'Requesting...' : 'Send OTP'"
            [disabled]="loading() || phone.trim().length < 7"
            styleClass="w-full"
            (click)="requestOtp()"
          />
        } @else {
          <div class="flex flex-col gap-1.5">
            <label for="portal-otp" class="text-sm font-medium">6-Digit OTP *</label>
            <input
              id="portal-otp"
              type="text"
              pInputText
              [(ngModel)]="otp"
              maxlength="6"
              placeholder="Enter 6-digit OTP"
            />
          </div>

          <p-button
            [label]="loading() ? 'Verifying...' : 'Verify & Sign In'"
            [disabled]="loading() || otp.trim().length !== 6"
            styleClass="w-full"
            (click)="verifyOtp()"
          />

          <div class="flex items-center justify-between text-xs text-muted-color">
            <button type="button" class="underline cursor-pointer bg-transparent border-none p-0 text-primary" (click)="resetPhone()">
              Change phone
            </button>
            <button
              type="button"
              class="underline cursor-pointer bg-transparent border-none p-0 text-primary disabled:opacity-50"
              [disabled]="cooldown() > 0 || loading()"
              (click)="requestOtp()"
            >
              {{ cooldown() > 0 ? ('Resend in ' + cooldown() + 's') : 'Resend OTP' }}
            </button>
          </div>
        }

        <div class="text-center text-xs text-muted-color pt-2 border-t border-surface-200 dark:border-surface-800">
          Workshop staff? <a routerLink="/admin/login" class="text-primary underline">Staff Login</a>
        </div>
      </div>
    </div>
  `,
})
export class PortalLoginComponent implements OnDestroy {
  private clientPortal = inject(ClientPortalService);
  private router = inject(Router);

  phone = '';
  otp = '';
  channel = signal<'SMS' | 'WhatsApp'>('SMS');
  otpSent = signal(false);
  loading = signal(false);
  errorMessage = signal<string | null>(null);
  infoMessage = signal<string | null>(null);
  cooldown = signal(0);
  private timerId: ReturnType<typeof setInterval> | null = null;

  ngOnDestroy(): void {
    if (this.timerId) clearInterval(this.timerId);
  }

  requestOtp(): void {
    if (this.loading()) return;
    this.loading.set(true);
    this.errorMessage.set(null);
    this.infoMessage.set(null);

    this.clientPortal.requestOtp(this.phone.trim(), this.channel()).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.otpSent.set(true);
        this.infoMessage.set(res.message);
        this.startCooldown(res.resendCooldownSeconds ?? 60);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(err?.error?.detail || err?.error?.message || 'OTP service unavailable.');
      },
    });
  }

  verifyOtp(): void {
    if (this.loading()) return;
    this.loading.set(true);
    this.errorMessage.set(null);

    this.clientPortal.verifyOtp(this.phone.trim(), this.otp.trim()).subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigateByUrl('/portal');
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(err?.error?.detail || err?.error?.message || 'Invalid or expired OTP.');
      },
    });
  }

  resetPhone(): void {
    this.otpSent.set(false);
    this.otp = '';
    this.errorMessage.set(null);
    this.infoMessage.set(null);
  }

  private startCooldown(seconds: number): void {
    if (this.timerId) clearInterval(this.timerId);
    this.cooldown.set(seconds);
    this.timerId = setInterval(() => {
      const next = this.cooldown() - 1;
      this.cooldown.set(Math.max(0, next));
      if (next <= 0 && this.timerId) {
        clearInterval(this.timerId);
        this.timerId = null;
      }
    }, 1000);
  }
}
