import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { routes } from '../app.routes';
import { GameService } from '../game.service';
import { NewgameComponent } from './newgame.component';

describe('NewgameComponent', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
  });

  it('should create', () => {
    const fixture = TestBed.createComponent(NewgameComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('leaves blank rows out of the game', () => {
    const component = TestBed.createComponent(NewgameComponent).componentInstance;
    const game = TestBed.inject(GameService);
    component.players = [
      { name: '', score: 0 },
      { name: 'Ann', score: 0 },
      { name: '   ', score: 0 },
    ];
    component.startGame();
    expect(game.game.players.map((p) => p.name)).toEqual(['Ann']);
  });
});
