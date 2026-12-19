import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  Input,
  OnChanges,
  OnDestroy,
  SimpleChanges,
  inject,
} from '@angular/core';

// How far from its final face each frame of a tumbling die is. Fixed rather than
// random, so the animation never touches the dice roll itself.
const TUMBLE = [3, 5, 1, 4, 2, 5];

@Component({
  selector: 'app-die',
  template: `
    @if (dieValue) {
      <img
        src="assets/images/d{{ face ?? dieValue }}.svg"
        alt="die showing {{ dieValue }}"
        [class.tumbling]="face !== null"
        [attr.height]="dieSize ?? null"
        [attr.width]="dieSize ?? null"
      />
    }
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class DieComponent implements OnChanges, OnDestroy {
  @Input() dieValue = 1;
  @Input() dieSize?: number;
  // counts the times this die has been rolled; a change tumbles it
  @Input() spin?: number;

  // the face flashing past while tumbling, or null when at rest
  face: number | null = null;

  private view = inject(ChangeDetectorRef);
  private timer?: ReturnType<typeof setInterval>;

  ngOnChanges (changes: SimpleChanges): void {
    // a die that is only just appearing was not rolled just now
    if (!changes['spin'] || changes['spin'].firstChange) { return; }
    this.stop();
    let frame = 0;
    const show = () => this.face = (this.dieValue + TUMBLE[frame]) % 6 + 1;
    show();
    this.timer = setInterval(() => {
      if (++frame < TUMBLE.length) { show(); } else { this.stop(); }
      this.view.markForCheck();
    }, 80);
  }

  ngOnDestroy (): void {
    this.stop();
  }

  private stop (): void {
    clearInterval(this.timer);
    this.face = null;
  }
}
