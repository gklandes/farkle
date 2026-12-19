import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { NewgameComponent } from './newgame.component';

describe('NewgameComponent', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  it('should create', () => {
    const fixture = TestBed.createComponent(NewgameComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });
});
