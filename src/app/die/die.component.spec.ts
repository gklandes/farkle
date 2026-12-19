import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { DieComponent } from './die.component';

describe('DieComponent', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  it('should create', () => {
    const fixture = TestBed.createComponent(DieComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('shows the image for its value', () => {
    const fixture = TestBed.createComponent(DieComponent);
    fixture.componentRef.setInput('dieValue', 5);
    fixture.detectChanges();
    const img = fixture.nativeElement.querySelector('img');
    expect(img.getAttribute('src')).toBe('assets/images/d5.svg');
  });

  it('tumbles when rolled, then settles on its value', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(DieComponent);
    const die = fixture.componentInstance;
    fixture.componentRef.setInput('dieValue', 2);
    fixture.componentRef.setInput('spin', 1);
    fixture.detectChanges();
    expect(die.face).toBeNull();

    fixture.componentRef.setInput('dieValue', 5);
    fixture.componentRef.setInput('spin', 2);
    fixture.detectChanges();
    expect(die.face).not.toBeNull();

    vi.advanceTimersByTime(600);
    fixture.detectChanges();
    expect(die.face).toBeNull();
    const img = fixture.nativeElement.querySelector('img');
    expect(img.getAttribute('src')).toBe('assets/images/d5.svg');
    vi.useRealTimers();
  });
});
