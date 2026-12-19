import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'app-die',
  template: `
    @if (dieValue) {
      <img
        src="assets/images/d{{ dieValue }}.svg"
        alt="die showing {{ dieValue }}"
        [attr.height]="dieSize ?? null"
        [attr.width]="dieSize ?? null"
      />
    }
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class DieComponent {
  @Input() dieValue = 1;
  @Input() dieSize?: number;
}
