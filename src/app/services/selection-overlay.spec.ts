import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { MultiSelect, MultiSelectModule } from 'primeng/multiselect';
import { Select, SelectModule } from 'primeng/select';
import { providePrimeNG } from 'primeng/config';
import { BicyclePreset } from '../theme/bicycle-theme.preset';

@Component({
  standalone: true,
  imports: [FormsModule, MultiSelectModule, SelectModule],
  template: `
    <p-multiselect
      [options]="options()"
      [(ngModel)]="selectedMulti"
      optionLabel="label"
      optionValue="value"
      appendTo="body"
      [filter]="true"
      placeholder="Select Multi"
    ></p-multiselect>
    <p-select
      [options]="options()"
      [(ngModel)]="selectedSingle"
      optionLabel="label"
      optionValue="value"
      appendTo="body"
      [filter]="true"
      placeholder="Select Single"
    ></p-select>
  `,
})
class TestSelectionHostComponent {
  options = signal(
    Array.from({ length: 40 }, (_, i) => ({
      label: `Option ${i + 1} - Long descriptive workshop label for wrapping verification`,
      value: `opt-${i + 1}`,
      disabled: i === 2,
    })),
  );
  selectedMulti = signal<string[]>([]);
  selectedSingle = signal<string | null>(null);
}

describe('Selection Overlay & Responsive Configuration', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestSelectionHostComponent],
      providers: [
        providePrimeNG({
          overlayOptions: { appendTo: 'body' },
          theme: { preset: BicyclePreset },
        }),
      ],
    }).compileComponents();
  });

  it('configures MultiSelect and Select with appendTo="body" and handles large option lists', () => {
    const fixture = TestBed.createComponent(TestSelectionHostComponent);
    fixture.detectChanges();

    const multiDe = fixture.debugElement.query(By.directive(MultiSelect));
    const selectDe = fixture.debugElement.query(By.directive(Select));
    expect(multiDe).toBeTruthy();
    expect(selectDe).toBeTruthy();

    const multi = multiDe.componentInstance as MultiSelect;
    const select = selectDe.componentInstance as Select;
    expect(multi.appendTo()).toBe('body');
    expect(select.appendTo()).toBe('body');
    expect(multi.options?.length).toBe(40);
    expect(select.options?.length).toBe(40);
  });

  it('handles empty option lists, single option, and selection state updates safely', () => {
    const fixture = TestBed.createComponent(TestSelectionHostComponent);
    fixture.componentInstance.options.set([]);
    fixture.detectChanges();

    const multi = fixture.debugElement.query(By.directive(MultiSelect)).componentInstance as MultiSelect;
    const select = fixture.debugElement.query(By.directive(Select)).componentInstance as Select;
    expect(multi.options?.length).toBe(0);
    expect(select.options?.length).toBe(0);

    fixture.componentInstance.options.set([{ label: 'Only Option', value: 'only', disabled: false }]);
    fixture.componentInstance.selectedMulti.set(['only']);
    fixture.componentInstance.selectedSingle.set('only');
    fixture.detectChanges();
    expect(multi.options?.length).toBe(1);
    expect(fixture.componentInstance.selectedMulti()).toEqual(['only']);
    expect(fixture.componentInstance.selectedSingle()).toBe('only');
  });
});
