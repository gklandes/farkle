import { TestBed } from '@angular/core/testing';

import { GameService } from './game.service';

describe('GameService', () => {
  beforeEach(() => localStorage.clear());

  it('saves a new game and rotates turns', () => {
    const service = TestBed.inject(GameService);
    expect(service.hasGame()).toBe(false);

    service.newGame([{ name: 'A', score: 0 }, { name: 'B', score: 0 }], 1000);
    expect(service.hasGame()).toBe(true);
    expect([service.getTurn().index, service.getTurn().index, service.getTurn().index]).toEqual([0, 1, 0]);
  });
});
