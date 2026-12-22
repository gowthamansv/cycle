import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';
import { TabsModule } from 'primeng/tabs';
import { DialogModule } from 'primeng/dialog';
import { RatingModule } from 'primeng/rating';
import { ClientPortalService } from '../../services/client-portal.service';

@Component({
  selector: 'app-portal-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TableModule,
    ButtonModule,
    InputTextModule,
    SelectModule,
    TagModule,
    TabsModule,
    DialogModule,
    RatingModule,
  ],
  template: `
    <div class="min-h-screen bg-surface-50 dark:bg-surface-950 p-4 md:p-6">
      <div class="max-w-6xl mx-auto flex flex-col gap-5">
        <header class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-surface-0 dark:bg-surface-900 p-5 rounded-xl border border-surface-200 dark:border-surface-800 shadow-sm">
          <div>
            <h1 class="text-2xl font-bold">Welcome, {{ clientPortal.customerName() || 'Customer' }}</h1>
            <p class="text-sm text-muted-color">Your bicycles, service status, invoices, appointments & reminders.</p>
          </div>
          <div class="flex gap-2">
            <p-button label="Book Appointment" icon="pi pi-calendar-plus" size="small" (click)="openApptDialog()" />
            <p-button label="Logout" icon="pi pi-sign-out" severity="secondary" [outlined]="true" size="small" (click)="logout()" />
          </div>
        </header>

        @if (dashboard(); as d) {
          <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div class="p-4 rounded-xl bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-800">
              <div class="text-xs text-muted-color">My Bicycles</div>
              <div class="text-xl font-bold mt-1">{{ d.counts?.bicycleCount ?? 0 }}</div>
            </div>
            <div class="p-4 rounded-xl bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-800">
              <div class="text-xs text-muted-color">Active Services</div>
              <div class="text-xl font-bold mt-1">{{ d.counts?.activeServiceCount ?? 0 }}</div>
            </div>
            <div class="p-4 rounded-xl bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-800">
              <div class="text-xs text-muted-color">Completed Services</div>
              <div class="text-xl font-bold mt-1">{{ d.counts?.completedServiceCount ?? 0 }}</div>
            </div>
            <div class="p-4 rounded-xl bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-800">
              <div class="text-xs text-muted-color">Pending Invoices</div>
              <div class="text-xl font-bold mt-1">{{ d.counts?.pendingInvoiceCount ?? 0 }}</div>
            </div>
          </div>
        }

        <div class="bg-surface-0 dark:bg-surface-900 rounded-xl border border-surface-200 dark:border-surface-800 p-4 shadow-sm">
          <p-tabs [value]="activeTab()" (valueChange)="onTabChange($event)">
            <p-tablist>
              <p-tab value="services">Services & Status</p-tab>
              <p-tab value="bicycles">Bicycles</p-tab>
              <p-tab value="history">Service History</p-tab>
              <p-tab value="invoices">Invoices</p-tab>
              <p-tab value="payments">Payments</p-tab>
              <p-tab value="appointments">Appointments</p-tab>
              <p-tab value="notifications">Notifications</p-tab>
              <p-tab value="profile">Profile</p-tab>
            </p-tablist>

            <p-tabpanels>
              <p-tabpanel value="services">
                <p-table [value]="services()" responsiveLayout="scroll" styleClass="p-datatable-sm">
                  <ng-template #header>
                    <tr><th>Ticket #</th><th>Bicycle</th><th>Service Centre</th><th>Status</th><th>Created</th></tr>
                  </ng-template>
                  <ng-template #body let-s>
                    <tr>
                      <td class="font-mono text-xs">{{ s.ticketNumber }}</td>
                      <td>{{ s.brand }} {{ s.model }}</td>
                      <td>{{ s.serviceCenterName }}</td>
                      <td><p-tag [value]="s.status" severity="info" [rounded]="true" /></td>
                      <td class="text-xs">{{ s.createdAt | date:'mediumDate' }}</td>
                    </tr>
                  </ng-template>
                  <ng-template #emptymessage><tr><td colspan="5" class="text-center p-6 text-muted-color">No service tickets found.</td></tr></ng-template>
                </p-table>
              </p-tabpanel>

              <p-tabpanel value="bicycles">
                <p-table [value]="bicycles()" responsiveLayout="scroll" styleClass="p-datatable-sm">
                  <ng-template #header>
                    <tr><th>Brand</th><th>Model</th><th>Serial #</th><th>Next Service Due</th></tr>
                  </ng-template>
                  <ng-template #body let-b>
                    <tr>
                      <td class="font-semibold">{{ b.brand }}</td>
                      <td>{{ b.model }}</td>
                      <td class="font-mono text-xs">{{ b.serialNumber || '—' }}</td>
                      <td class="text-xs">{{ b.nextServiceDueDate || 'Not scheduled' }}</td>
                    </tr>
                  </ng-template>
                  <ng-template #emptymessage><tr><td colspan="4" class="text-center p-6 text-muted-color">No bicycles registered.</td></tr></ng-template>
                </p-table>
              </p-tabpanel>

              <p-tabpanel value="history">
                <p-table [value]="history()" responsiveLayout="scroll" styleClass="p-datatable-sm">
                  <ng-template #header>
                    <tr><th>Ticket #</th><th>Bicycle</th><th>Work Performed</th><th>Amount</th><th>Completed</th><th>Feedback</th></tr>
                  </ng-template>
                  <ng-template #body let-h>
                    <tr>
                      <td class="font-mono text-xs">{{ h.ticketNumber }}</td>
                      <td>{{ h.cycleBrand }} {{ h.cycleModel }}</td>
                      <td class="text-xs">{{ h.workPerformed || '—' }}</td>
                      <td class="font-mono text-xs">₹{{ h.finalAmount | number:'1.2-2' }}</td>
                      <td class="text-xs">{{ h.completedAt | date:'mediumDate' }}</td>
                      <td>
                        @if (h.hasFeedback) {
                          <p-tag [value]="h.overallRating + ' / 5'" severity="success" [rounded]="true" />
                        } @else {
                          <p-button label="Rate" size="small" [outlined]="true" (click)="openFeedbackDialog(h.ticketId)" />
                        }
                      </td>
                    </tr>
                  </ng-template>
                  <ng-template #emptymessage><tr><td colspan="6" class="text-center p-6 text-muted-color">No completed services yet.</td></tr></ng-template>
                </p-table>
              </p-tabpanel>

              <p-tabpanel value="invoices">
                <p-table [value]="invoices()" responsiveLayout="scroll" styleClass="p-datatable-sm">
                  <ng-template #header>
                    <tr><th>Invoice #</th><th>Centre</th><th>Total</th><th>Paid</th><th>Due</th><th>Status</th><th>PDF</th></tr>
                  </ng-template>
                  <ng-template #body let-inv>
                    <tr>
                      <td class="font-mono text-xs font-semibold">{{ inv.invoiceNumber }}</td>
                      <td>{{ inv.serviceCenterName }}</td>
                      <td class="font-mono text-xs">₹{{ inv.grandTotal | number:'1.2-2' }}</td>
                      <td class="font-mono text-xs">₹{{ inv.paidAmount | number:'1.2-2' }}</td>
                      <td class="font-mono text-xs">₹{{ inv.dueAmount | number:'1.2-2' }}</td>
                      <td><p-tag [value]="inv.invoiceStatus" [severity]="inv.invoiceStatus === 'Paid' ? 'success' : 'warn'" [rounded]="true" /></td>
                      <td><p-button icon="pi pi-file-pdf" [text]="true" size="small" ariaLabel="Download PDF" (click)="downloadPdf(inv)" /></td>
                    </tr>
                  </ng-template>
                  <ng-template #emptymessage><tr><td colspan="7" class="text-center p-6 text-muted-color">No issued invoices.</td></tr></ng-template>
                </p-table>
              </p-tabpanel>

              <p-tabpanel value="payments">
                <p-table [value]="payments()" responsiveLayout="scroll" styleClass="p-datatable-sm">
                  <ng-template #header>
                    <tr><th>Invoice #</th><th>Method</th><th>Amount</th><th>Status</th><th>Date</th></tr>
                  </ng-template>
                  <ng-template #body let-p>
                    <tr>
                      <td class="font-mono text-xs">{{ p.invoiceNumber }}</td>
                      <td>{{ p.paymentMethod }}</td>
                      <td class="font-mono text-xs">₹{{ p.amount | number:'1.2-2' }}</td>
                      <td><p-tag [value]="p.paymentStatus" severity="success" [rounded]="true" /></td>
                      <td class="text-xs">{{ p.paidAt | date:'medium' }}</td>
                    </tr>
                  </ng-template>
                  <ng-template #emptymessage><tr><td colspan="5" class="text-center p-6 text-muted-color">No payments recorded.</td></tr></ng-template>
                </p-table>
              </p-tabpanel>

              <p-tabpanel value="appointments">
                <p-table [value]="appointments()" responsiveLayout="scroll" styleClass="p-datatable-sm">
                  <ng-template #header>
                    <tr><th>Appt #</th><th>Date</th><th>Time</th><th>Centre</th><th>Bicycle</th><th>Status</th></tr>
                  </ng-template>
                  <ng-template #body let-a>
                    <tr>
                      <td class="font-mono text-xs">{{ a.appointmentNumber }}</td>
                      <td class="text-xs">{{ a.appointmentDate }}</td>
                      <td class="text-xs">{{ a.appointmentTime }}</td>
                      <td>{{ a.serviceCenterName }}</td>
                      <td>{{ a.brand }} {{ a.model }}</td>
                      <td><p-tag [value]="a.status" severity="info" [rounded]="true" /></td>
                    </tr>
                  </ng-template>
                  <ng-template #emptymessage><tr><td colspan="6" class="text-center p-6 text-muted-color">No appointments.</td></tr></ng-template>
                </p-table>
              </p-tabpanel>

              <p-tabpanel value="notifications">
                <p-table [value]="notifications()" responsiveLayout="scroll" styleClass="p-datatable-sm">
                  <ng-template #header>
                    <tr><th>Channel</th><th>Type</th><th>Subject</th><th>Status</th><th>Date</th></tr>
                  </ng-template>
                  <ng-template #body let-n>
                    <tr>
                      <td>{{ n.channel }}</td>
                      <td>{{ n.notificationType }}</td>
                      <td>{{ n.subject || '—' }}</td>
                      <td><p-tag [value]="n.status" severity="secondary" [rounded]="true" /></td>
                      <td class="text-xs">{{ n.createdAt | date:'medium' }}</td>
                    </tr>
                  </ng-template>
                  <ng-template #emptymessage><tr><td colspan="5" class="text-center p-6 text-muted-color">No notifications.</td></tr></ng-template>
                </p-table>
              </p-tabpanel>

              <p-tabpanel value="profile">
                @if (profile(); as pr) {
                  <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm max-w-2xl">
                    <div><div class="text-xs text-muted-color">Name</div><div class="font-semibold">{{ pr.name }}</div></div>
                    <div><div class="text-xs text-muted-color">Phone (Read-Only)</div><div class="font-mono">{{ pr.phoneNumber }}</div></div>
                    <div><div class="text-xs text-muted-color">Email</div><div>{{ pr.email || '—' }}</div></div>
                    <div><div class="text-xs text-muted-color">Address</div><div>{{ pr.address || '—' }}</div></div>
                  </div>
                }
              </p-tabpanel>
            </p-tabpanels>
          </p-tabs>
        </div>

        <!-- Appointment Request Dialog -->
        <p-dialog header="Request Appointment" [(visible)]="apptDialogVisible" [modal]="true" [style]="{ width: 'min(95vw, 30rem)' }">
          <div class="flex flex-col gap-3 pt-2">
            <div class="flex flex-col gap-1">
              <label class="text-xs font-medium">Bicycle *</label>
              <p-select [options]="bicycles()" [(ngModel)]="apptCycleId" optionLabel="model" optionValue="id" appendTo="body" placeholder="Select bicycle" />
            </div>
            <div class="flex flex-col gap-1">
              <label class="text-xs font-medium">Service Centre *</label>
              <p-select [options]="serviceCenters()" [(ngModel)]="apptCenterId" optionLabel="name" optionValue="id" appendTo="body" placeholder="Select centre" />
            </div>
            <div class="flex flex-col gap-1">
              <label class="text-xs font-medium">Date *</label>
              <input type="date" pInputText [(ngModel)]="apptDate" />
            </div>
            <div class="flex flex-col gap-1">
              <label class="text-xs font-medium">Time (IST) *</label>
              <input type="time" pInputText [(ngModel)]="apptTime" />
            </div>
            <div class="flex flex-col gap-1">
              <label class="text-xs font-medium">Service Details *</label>
              <input type="text" pInputText [(ngModel)]="apptDetails" placeholder="e.g. Brake adjustment & chain lube" />
            </div>
          </div>
          <ng-template #footer>
            <div class="flex justify-end gap-2">
              <p-button label="Cancel" severity="secondary" [text]="true" (click)="apptDialogVisible = false" />
              <p-button label="Submit Request" [disabled]="!apptCycleId || !apptDetails.trim()" (click)="submitAppointment()" />
            </div>
          </ng-template>
        </p-dialog>

        <!-- Feedback Dialog -->
        <p-dialog header="Service Feedback" [(visible)]="feedbackDialogVisible" [modal]="true" [style]="{ width: 'min(95vw, 28rem)' }">
          <div class="flex flex-col gap-3 pt-2">
            <div class="flex flex-col gap-1">
              <label class="text-xs font-medium">Overall Rating *</label>
              <p-rating [(ngModel)]="feedbackRating" />
            </div>
            <div class="flex flex-col gap-1">
              <label class="text-xs font-medium">Comments</label>
              <input type="text" pInputText [(ngModel)]="feedbackComments" placeholder="Optional comments" />
            </div>
          </div>
          <ng-template #footer>
            <div class="flex justify-end gap-2">
              <p-button label="Cancel" severity="secondary" [text]="true" (click)="feedbackDialogVisible = false" />
              <p-button label="Submit" [disabled]="feedbackRating < 1" (click)="submitFeedback()" />
            </div>
          </ng-template>
        </p-dialog>
      </div>
    </div>
  `,
})
export class PortalDashboardComponent implements OnInit {
  clientPortal = inject(ClientPortalService);
  private router = inject(Router);

  activeTab = signal<string>('services');
  dashboard = signal<any | null>(null);
  services = signal<any[]>([]);
  bicycles = signal<any[]>([]);
  history = signal<any[]>([]);
  invoices = signal<any[]>([]);
  payments = signal<any[]>([]);
  appointments = signal<any[]>([]);
  serviceCenters = signal<any[]>([]);
  notifications = signal<any[]>([]);
  profile = signal<any | null>(null);

  apptDialogVisible = false;
  apptCycleId = '';
  apptCenterId = '';
  apptDate = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  apptTime = '10:00';
  apptDetails = '';

  feedbackDialogVisible = false;
  feedbackTicketId = '';
  feedbackRating = 5;
  feedbackComments = '';

  ngOnInit(): void {
    this.clientPortal.getDashboard().subscribe({ next: (d) => this.dashboard.set(d) });
    this.clientPortal.getBicycles().subscribe({ next: (r) => this.bicycles.set(r.items) });
    this.loadTab('services');
  }

  onTabChange(tab: string | number | undefined): void {
    if (typeof tab === 'string') {
      this.activeTab.set(tab);
      this.loadTab(tab);
    }
  }

  loadTab(tab: string): void {
    if (tab === 'services') this.clientPortal.getServices().subscribe({ next: (r) => this.services.set(r.items) });
    else if (tab === 'history') this.clientPortal.getServiceHistory().subscribe({ next: (r) => this.history.set(r.items) });
    else if (tab === 'invoices') this.clientPortal.getInvoices().subscribe({ next: (r) => this.invoices.set(r.items) });
    else if (tab === 'payments') this.clientPortal.getPayments().subscribe({ next: (r) => this.payments.set(r.payments) });
    else if (tab === 'appointments') {
      this.clientPortal.getAppointments().subscribe({
        next: (r) => {
          this.appointments.set(r.items);
          this.serviceCenters.set(r.serviceCenters);
        },
      });
    } else if (tab === 'notifications') this.clientPortal.getNotifications().subscribe({ next: (r) => this.notifications.set(r.notifications) });
    else if (tab === 'profile') this.clientPortal.getProfile().subscribe({ next: (p) => this.profile.set(p) });
  }

  openApptDialog(): void {
    if (this.serviceCenters().length === 0) {
      this.clientPortal.getAppointments().subscribe({
        next: (r) => {
          this.serviceCenters.set(r.serviceCenters);
          this.apptCenterId = r.serviceCenters[0]?.id ?? '';
        },
      });
    } else {
      this.apptCenterId = this.serviceCenters()[0]?.id ?? '';
    }
    this.apptCycleId = this.bicycles()[0]?.id ?? '';
    this.apptDialogVisible = true;
  }

  submitAppointment(): void {
    this.clientPortal
      .createAppointment({
        serviceCenterId: this.apptCenterId || undefined,
        cycleId: this.apptCycleId,
        appointmentDate: this.apptDate,
        appointmentTime: this.apptTime + ':00',
        serviceDetails: this.apptDetails.trim(),
        idempotencyKey: `portal-appt-${Date.now()}`,
      })
      .subscribe({
        next: () => {
          this.apptDialogVisible = false;
          this.loadTab('appointments');
        },
      });
  }

  openFeedbackDialog(ticketId: string): void {
    this.feedbackTicketId = ticketId;
    this.feedbackRating = 5;
    this.feedbackComments = '';
    this.feedbackDialogVisible = true;
  }

  submitFeedback(): void {
    this.clientPortal
      .submitFeedback({
        ticketId: this.feedbackTicketId,
        overallRating: this.feedbackRating,
        comments: this.feedbackComments.trim() || null,
      })
      .subscribe({
        next: () => {
          this.feedbackDialogVisible = false;
          this.loadTab('history');
        },
      });
  }

  downloadPdf(inv: { id: string; invoiceNumber: string }): void {
    this.clientPortal.downloadInvoicePdf(inv.id).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `invoice-${inv.invoiceNumber}.pdf`;
        a.click();
        URL.revokeObjectURL(url);
      },
    });
  }

  logout(): void {
    this.clientPortal.logout().subscribe({
      next: () => this.router.navigateByUrl('/portal/login'),
      error: () => {
        this.clientPortal.clearSession();
        this.router.navigateByUrl('/portal/login');
      },
    });
  }
}
