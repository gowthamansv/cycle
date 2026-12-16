import { describe, beforeEach, it, expect, vi } from 'vitest';
import { TestBed, ComponentFixture } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { TechniciansListComponent } from './technicians-list.component';
import { UserService } from '../../services/user.service';
import { MiscService } from '../../services/misc.service';
import { TicketService } from '../../services/ticket.service';
import { AuthService } from '../../common/services/auth.service';
import { AppNotificationService } from '../../common/services/notification.service';
import { UserResponse, CreateUserResponse, UpdateUserResponse } from '../../models/api.models';

describe('TechniciansListComponent', () => {
  let component: TechniciansListComponent;
  let fixture: ComponentFixture<TechniciansListComponent>;
  let userServiceMock: any;
  let miscServiceMock: any;
  let ticketServiceMock: any;
  let authServiceMock: any;
  let notificationServiceMock: any;

  const mockUsers: UserResponse[] = [
    {
      id: 'tech-1',
      firstName: 'Marcus',
      lastName: 'Vance',
      email: 'marcus@workshop.com',
      phoneNumber: '+15551234567',
      isActive: true,
      isPendingActivation: false,
      roles: [{ id: 'role-1', name: 'Employee' }],
      groups: [{ id: 'group-1', name: 'Service Team' }]
    },
    {
      id: 'tech-2',
      firstName: 'Elena',
      lastName: 'Rostova',
      email: 'elena@workshop.com',
      phoneNumber: '+15559876543',
      isActive: false,
      isPendingActivation: false,
      roles: [{ id: 'role-2', name: 'Admin' }],
      groups: []
    },
    {
      id: 'tech-3',
      firstName: 'Sam',
      lastName: 'Pending',
      email: 'sam@workshop.com',
      phoneNumber: '+15550001111',
      isActive: false,
      isPendingActivation: true,
      roles: [{ id: 'role-1', name: 'Employee' }],
      groups: []
    }
  ];

  beforeEach(async () => {
    userServiceMock = {
      users: vi.fn(() => mockUsers),
      isLoading: vi.fn(() => false),
      getUsers: vi.fn(() => of(mockUsers)),
      getWorkload: vi.fn(() => of([
        { userId: 'tech-1', activeJobs: 2, completedJobs: 5 },
        { userId: 'tech-2', activeJobs: 0, completedJobs: 0 },
        { userId: 'tech-pending', activeJobs: 0, completedJobs: 0 }
      ])),
      createUser: vi.fn(() => of({ id: 'tech-3', firstName: 'New', lastName: 'Tech', email: 'new@workshop.com', phoneNumber: '+15553334444', isActive: true, createdAt: '' } as CreateUserResponse)),
      updateUser: vi.fn(() => of({ id: 'tech-1', firstName: 'Marcus', lastName: 'Updated', email: 'marcus@workshop.com', phoneNumber: '+15551234567', isActive: true, createdAt: '' } as UpdateUserResponse)),
      deleteUser: vi.fn(() => of(void 0))
    };

    miscServiceMock = {
      users: { set: vi.fn() },
      roles: vi.fn(() => [{ id: 'role-1', name: 'Employee' }]),
      groups: vi.fn(() => [{ id: 'group-1', name: 'Service Team' }]),
      getRoles: vi.fn(() => of([{ id: 'role-1', name: 'Employee' }])),
      getGroups: vi.fn(() => of([{ id: 'group-1', name: 'Service Team' }])),
      isLoading: vi.fn(() => false)
    };

    ticketServiceMock = {
      tickets: vi.fn(() => []),
      getTickets: vi.fn(() => of([]))
    };

    authServiceMock = {
      isAdmin: vi.fn(() => true),
      isAuthenticated: vi.fn(() => true),
      currentUser: vi.fn(() => ({ id: 'admin-self', role: 'Admin' }))
    };

    notificationServiceMock = {
      showSuccess: vi.fn(),
      showError: vi.fn(),
      showWarning: vi.fn(),
      showApiSuccess: vi.fn(),
      handleApiError: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [TechniciansListComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: UserService, useValue: userServiceMock },
        { provide: MiscService, useValue: miscServiceMock },
        { provide: TicketService, useValue: ticketServiceMock },
        { provide: AuthService, useValue: authServiceMock },
        { provide: AppNotificationService, useValue: notificationServiceMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(TechniciansListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should initialize and load staff members via GET /api/users and GET /api/users/workload', () => {
    expect(userServiceMock.getUsers).toHaveBeenCalled();
    expect(userServiceMock.getWorkload).toHaveBeenCalled();
    expect(miscServiceMock.getRoles).toHaveBeenCalled();
    expect(miscServiceMock.getGroups).toHaveBeenCalled();
    expect(ticketServiceMock.getTickets).not.toHaveBeenCalled();
  });

  describe('Create Technician (POST /api/users)', () => {
    it('should validate required fields before submission', () => {
      component.openAddUserModal();
      component.newUser.firstName = '';
      component.newUser.email = '';
      component.newUser.phoneNumber = '';

      component.saveUser();

      expect(notificationServiceMock.showWarning).toHaveBeenCalledWith(
        'Incomplete Details',
        expect.any(String)
      );
      expect(userServiceMock.createUser).not.toHaveBeenCalled();
    });

    it('should submit valid payload and handle successful creation', () => {
      component.openAddUserModal();
      component.newUser.firstName = 'Jane';
      component.newUser.lastName = 'Doe';
      component.newUser.email = 'jane@example.com';
      component.newUser.phoneNumber = '+15553334444';
      component.newUser.password = 'Password123!';
      component.newUser.roleIds = ['role-1'];

      component.saveUser();

      expect(userServiceMock.createUser).toHaveBeenCalledWith(expect.objectContaining({
        firstName: 'Jane',
        lastName: 'Doe',
        email: 'jane@example.com',
        phoneNumber: '+15553334444',
        password: 'Password123!',
        roleIds: ['role-1']
      }));
      expect(component.addUserDialogVisible).toBe(false);
      expect(notificationServiceMock.showApiSuccess).toHaveBeenCalledWith('create', 'Technician', expect.any(String));
    });
  });

  describe('Update Technician (PUT /api/users/{id})', () => {
    it('should populate edit form with existing technician data and blank password', () => {
      const selected = mockUsers[0];
      component.openEditUserModal(selected);

      expect(component.editUserDialogVisible).toBe(true);
      expect(component.editUser.id).toBe('tech-1');
      expect(component.editUser.firstName).toBe('Marcus');
      expect(component.editUser.lastName).toBe('Vance');
      expect(component.editUser.email).toBe('marcus@workshop.com');
      expect(component.editUser.phoneNumber).toBe('+15551234567');
      expect(component.editUser.password).toBe(''); // Never populated!
      expect(component.editUser.roleIds).toEqual(['role-1']);
      expect(component.editUser.groupIds).toEqual(['group-1']);
      expect(component.editUser.isActive).toBe(true);
    });

    it('should update without password when password field is empty', () => {
      component.openEditUserModal(mockUsers[0]);
      component.editUser.firstName = 'Marcus Updated';
      component.editUser.password = ''; // empty

      component.updateUser();

      expect(userServiceMock.updateUser).toHaveBeenCalledWith('tech-1', expect.objectContaining({
        id: 'tech-1',
        firstName: 'Marcus Updated',
        lastName: 'Vance',
        email: 'marcus@workshop.com',
        phoneNumber: '+15551234567'
      }));

      // Verify password was NOT included in payload
      const sentPayload = userServiceMock.updateUser.mock.calls[0][1];
      expect(sentPayload.password).toBeUndefined();
      expect(component.editUserDialogVisible).toBe(false);
      expect(notificationServiceMock.showApiSuccess).toHaveBeenCalledWith('update', 'Technician', expect.any(String));
    });

    it('should update with new password when password field is entered', () => {
      component.openEditUserModal(mockUsers[0]);
      component.editUser.password = 'BrandNewPassword123!';

      component.updateUser();

      const sentPayload = userServiceMock.updateUser.mock.calls[0][1];
      expect(sentPayload.password).toBe('BrandNewPassword123!');
    });
  });

  describe('Delete Technician (DELETE /api/users/{id})', () => {
    it('should open confirmation dialog showing technician name', () => {
      component.openDeleteUserDialog(mockUsers[0]);

      expect(component.deleteUserDialogVisible).toBe(true);
      expect(component.technicianToDelete).toBe(mockUsers[0]);
      expect(component.technicianToDeleteName).toBe('Marcus Vance');
    });

    it('should NOT call delete API if user cancels', () => {
      component.openDeleteUserDialog(mockUsers[0]);
      component.deleteUserDialogVisible = false; // Cancelled

      expect(userServiceMock.deleteUser).not.toHaveBeenCalled();
    });

    it('should call DELETE /api/users/{id} on confirmation and refresh list', () => {
      component.openDeleteUserDialog(mockUsers[0]);
      component.confirmDeleteUser();

      expect(userServiceMock.deleteUser).toHaveBeenCalledWith('tech-1');
      expect(component.deleteUserDialogVisible).toBe(false);
      expect(notificationServiceMock.showApiSuccess).toHaveBeenCalledWith('delete', 'Technician', expect.any(String));
    });

    it('should handle API failure gracefully without corrupted state', () => {
      userServiceMock.deleteUser.mockReturnValueOnce(throwError(() => new Error('Server error')));

      component.openDeleteUserDialog(mockUsers[0]);
      component.confirmDeleteUser();

      expect(notificationServiceMock.handleApiError).toHaveBeenCalledWith('delete technician', expect.any(Error));
      expect(component.isDeleting).toBe(false);
    });
  });

  describe('Phase 03.2B/03.2C User Lifecycle (Filter, Badges, Reversible Deactivate/Reactivate, Pending Onboarding & Guards)', () => {
    it('should filter All, Active, Inactive (excluding pending), and Pending Activation locally without extra API calls and sync eligible miscService.users', () => {
      const initialGetUsersCalls = userServiceMock.getUsers.mock.calls.length;

      expect(component.filteredUsers().map((u) => u.id)).toEqual(['tech-1', 'tech-2', 'tech-3']);

      component.statusFilter.set('active');
      expect(component.filteredUsers().map((u) => u.id)).toEqual(['tech-1']);

      component.statusFilter.set('inactive');
      expect(component.filteredUsers().map((u) => u.id)).toEqual(['tech-2']);

      component.statusFilter.set('pending');
      expect(component.filteredUsers().map((u) => u.id)).toEqual(['tech-3']);

      expect(component.getUserStatusLabel(mockUsers[0])).toBe('Active Staff');
      expect(component.getUserStatusLabel(mockUsers[1])).toBe('Inactive');
      expect(component.getUserStatusLabel(mockUsers[2])).toBe('Pending Activation');

      expect(userServiceMock.getUsers.mock.calls.length).toBe(initialGetUsersCalls);
      expect(miscServiceMock.users.set).toHaveBeenCalledWith([
        {
          id: 'tech-1',
          firstName: 'Marcus',
          lastName: 'Vance',
          email: 'marcus@workshop.com'
        }
      ]);
    });

    it('should detect missing isPendingActivation compatibility mode and guard edit modal for pending users', () => {
      const legacyInactive: UserResponse = {
        id: 'legacy-1',
        firstName: 'Legacy',
        email: 'legacy@workshop.com',
        phoneNumber: '+15557778888',
        isActive: false
      };

      expect(component.hasAmbiguousLifecycleState(legacyInactive)).toBe(true);
      expect(component.isUserAdminInactive(legacyInactive)).toBe(false);
      expect(component.isUserPending(legacyInactive)).toBe(false);
      expect(component.getUserStatusLabel(legacyInactive)).toBe('Inactive (Legacy API)');

      component.openEditUserModal(mockUsers[2]);
      expect(component.editUserIsPending).toBe(true);
      expect(component.editUserHasAmbiguousState).toBe(false);
    });

    it('should deactivate an active user via PUT isActive: false (not DELETE), preserve relationships, and avoid redundant ticket GET', () => {
      const ticketsCallsBefore = ticketServiceMock.getTickets.mock.calls.length;
      const getUsersCallsBefore = userServiceMock.getUsers.mock.calls.length;

      component.openDeactivateUserDialog(mockUsers[0]);
      expect(component.deactivateUserDialogVisible).toBe(true);

      component.confirmDeactivateUser();

      expect(userServiceMock.deleteUser).not.toHaveBeenCalled();
      expect(userServiceMock.updateUser).toHaveBeenCalledWith(
        'tech-1',
        expect.objectContaining({
          id: 'tech-1',
          firstName: 'Marcus',
          phoneNumber: '+15551234567',
          isActive: false
        })
      );

      const sentPayload = userServiceMock.updateUser.mock.calls[0][1];
      expect(sentPayload.roleIds).toBeUndefined();
      expect(sentPayload.groupIds).toBeUndefined();
      expect(sentPayload.serviceCenterIds).toBeUndefined();
      expect((sentPayload as any).deletedAt).toBeUndefined();
      expect((sentPayload as any).tokenVersion).toBeUndefined();

      expect(component.deactivateUserDialogVisible).toBe(false);
      expect(notificationServiceMock.showSuccess).toHaveBeenCalledWith('Staff Deactivated', expect.any(String));
      expect(userServiceMock.getUsers.mock.calls.length).toBe(getUsersCallsBefore + 1);
      expect(ticketServiceMock.getTickets.mock.calls.length).toBe(ticketsCallsBefore);
    });

    it('should reactivate an inactive user via PUT isActive: true (not DELETE)', () => {
      component.openReactivateUserDialog(mockUsers[1]);
      expect(component.reactivateUserDialogVisible).toBe(true);

      component.confirmReactivateUser();

      expect(userServiceMock.deleteUser).not.toHaveBeenCalled();
      expect(userServiceMock.updateUser).toHaveBeenCalledWith(
        'tech-2',
        expect.objectContaining({
          id: 'tech-2',
          firstName: 'Elena',
          phoneNumber: '+15559876543',
          isActive: true
        })
      );
      expect(component.reactivateUserDialogVisible).toBe(false);
      expect(notificationServiceMock.showSuccess).toHaveBeenCalledWith('Staff Reactivated', expect.any(String));
    });

    it('should preserve dialog state and report 409 conflict without false success on deactivation failure', () => {
      userServiceMock.updateUser.mockReturnValueOnce(throwError(() => ({ status: 409, error: { message: 'Open tickets assigned' } })));

      component.openDeactivateUserDialog(mockUsers[0]);
      component.confirmDeactivateUser();

      expect(component.deactivateUserDialogVisible).toBe(true);
      expect(component.isSubmitting).toBe(false);
      expect(notificationServiceMock.showSuccess).not.toHaveBeenCalled();
      expect(notificationServiceMock.handleApiError).toHaveBeenCalledWith('deactivate staff user', expect.anything());
    });

    it('should prevent duplicate lifecycle submissions while request is in flight and detect self-user', () => {
      component.openDeactivateUserDialog(mockUsers[0]);
      component.isSubmitting = true;
      component.confirmDeactivateUser();
      expect(userServiceMock.updateUser).not.toHaveBeenCalled();

      authServiceMock.currentUser.mockReturnValue({ id: 'tech-1', role: 'Admin' });
      expect(component.isSelfUser(mockUsers[0])).toBe(true);
      expect(component.isSelfUser(mockUsers[1])).toBe(false);
    });
  });
});
