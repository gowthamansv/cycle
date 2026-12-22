import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PurchasesListComponent } from './purchases-list.component';
import { PurchaseService } from '../../services/purchase.service';
import { SupplierService } from '../../services/supplier.service';
import { MiscService } from '../../services/misc.service';
import { PartsService } from '../../services/parts.service';
import { AuthService } from '../../common/services/auth.service';
import { AppNotificationService } from '../../common/services/notification.service';

describe('Phase 17.5 Incoming Goods & SKU/HSN Integration', () => {
  let purchaseServiceMock: any;
  let supplierServiceMock: any;
  let miscServiceMock: any;
  let partsServiceMock: any;
  let authServiceMock: any;
  let notifyMock: any;

  beforeEach(async () => {
    purchaseServiceMock = {
      getPurchasesPaged: vi.fn().mockReturnValue(of({ items: [], totalCount: 0, page: 1, pageSize: 20 })),
      createPurchase: vi.fn().mockReturnValue(of({ id: 'p-1', purchaseNumber: 'PUR-1', grandTotal: 1500 })),
      postPurchase: vi.fn().mockReturnValue(of({ purchaseId: 'p-1', status: 'Posted' })),
      createIncomingBatch: vi.fn().mockReturnValue(
        of({
          incomingBatchId: 'batch-1',
          totalGroups: 2,
          batchGrandTotal: 4686,
          groups: [],
        })
      ),
      postIncomingBatch: vi.fn().mockReturnValue(
        of({
          incomingBatchId: 'batch-1',
          postedCount: 2,
          batchGrandTotal: 4686,
          purchases: [],
        })
      ),
    };

    supplierServiceMock = {
      getSuppliersPaged: vi.fn().mockReturnValue(
        of({
          items: [
            { id: 'sup-a', name: 'Vendor A', isActive: true },
            { id: 'sup-b', name: 'Vendor B', isActive: true },
          ],
          totalCount: 2,
          page: 1,
          pageSize: 100,
        })
      ),
    };

    miscServiceMock = {
      getParts: vi.fn().mockReturnValue(
        of([
          {
            id: 'prod-1',
            name: 'Brake Pad',
            sku: 'SV009',
            hsnSacCode: '8714',
            sellingPrice: 250,
            gstRate: 5,
            purchaseTaxRate: 18,
          },
          {
            id: 'prod-zero',
            name: 'Spoke Nipple',
            sku: 'SV010',
            hsnSacCode: '8714',
            sellingPrice: 50,
            gstRate: 0,
            purchaseTaxRate: 0,
          },
        ])
      ),
    };

    partsServiceMock = {
      createPart: vi.fn().mockReturnValue(
        of({
          id: 'prod-new',
          name: 'Inline Rim',
          sku: 'SV099',
          hsnSacCode: '8714',
          purchaseCost: 300,
          sellingPrice: 450,
          gstRate: 12,
          purchaseTaxRate: 12,
          isActive: true,
        })
      ),
    };

    authServiceMock = {
      isAdmin: vi.fn().mockReturnValue(true),
    };

    notifyMock = {
      showSuccess: vi.fn(),
      showError: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [PurchasesListComponent],
      providers: [
        { provide: PurchaseService, useValue: purchaseServiceMock },
        { provide: SupplierService, useValue: supplierServiceMock },
        { provide: MiscService, useValue: miscServiceMock },
        { provide: PartsService, useValue: partsServiceMock },
        { provide: AuthService, useValue: authServiceMock },
        { provide: AppNotificationService, useValue: notifyMock },
      ],
    }).compileComponents();
  });

  it('allows optional supplier (null) and defaults GST from purchaseTaxRate preserving 0%', () => {
    const fixture = TestBed.createComponent(PurchasesListComponent);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    comp.openNewPurchaseDialog();
    const line = comp.draftGroups[0].lines[0];
    line.productId = 'prod-zero';
    line.quantity = 10;
    line.enteredUnitCost = 20;
    comp.onProductSelected(line);

    expect(line.gstPreset).toBe(0);
    expect(comp.draftGroups[0].supplierId).toBeNull();
    expect(comp.isDraftValid()).toBe(true);

    comp.saveDraft(false);
    expect(purchaseServiceMock.createPurchase).toHaveBeenCalledWith(
      expect.objectContaining({
        supplierId: null,
        items: [expect.objectContaining({ productId: 'prod-zero', gstRate: 0 })],
      })
    );
  });

  it('submits and posts multi-vendor incoming batch atomically with per-line GST override', () => {
    const fixture = TestBed.createComponent(PurchasesListComponent);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    comp.openNewPurchaseDialog();
    comp.draftGroups[0].supplierId = 'sup-a';
    comp.draftGroups[0].lines[0].productId = 'prod-1';
    comp.onProductSelected(comp.draftGroups[0].lines[0]);
    expect(comp.draftGroups[0].lines[0].gstPreset).toBe(18);
    comp.draftGroups[0].lines[0].gstPreset = 0; // Per-line override without changing catalogue
    comp.draftGroups[0].lines[0].quantity = 10;
    comp.draftGroups[0].lines[0].enteredUnitCost = 150;

    comp.addIncomingGroup();
    comp.draftGroups[1].supplierId = 'sup-b';
    comp.draftGroups[1].lines[0].productId = 'prod-1';
    comp.onProductSelected(comp.draftGroups[1].lines[0]);
    comp.draftGroups[1].lines[0].quantity = 15;
    comp.draftGroups[1].lines[0].enteredUnitCost = 180;

    expect(comp.getDraftTotals().base).toBe(4200);
    expect(comp.getDraftTotals().gross).toBe(4686);

    comp.saveDraft(true);
    expect(purchaseServiceMock.createIncomingBatch).toHaveBeenCalled();
    expect(purchaseServiceMock.postIncomingBatch).toHaveBeenCalledWith(
      expect.objectContaining({ incomingBatchId: 'batch-1' })
    );
  });

  it('creates a new product inline with SKU and HSN and selects it on the active line', () => {
    const fixture = TestBed.createComponent(PurchasesListComponent);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    comp.openNewPurchaseDialog();
    comp.openInlineProductDialog(0, 0);
    comp.inlineProduct = {
      name: 'Inline Rim',
      sku: 'SV099',
      hsnSacCode: '8714',
      purchaseCost: 300,
      sellingPrice: 450,
      quantity: 4,
      gstRate: 12,
      purchaseTaxRate: 12,
    };

    comp.saveInlineProduct();
    expect(partsServiceMock.createPart).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Inline Rim',
        sku: 'SV099',
        hsnSacCode: '8714',
      })
    );
    expect(comp.draftGroups[0].lines[0].productId).toBe('prod-new');
    expect(comp.draftGroups[0].lines[0].quantity).toBe(4);
    expect(comp.inlineProductDialogVisible).toBe(false);
  });
});
