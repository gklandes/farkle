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

  it('adds and focuses the next player field on Enter, up to six', () => {
    const fixture = TestBed.createComponent(NewgameComponent);
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    const inputs = () => fixture.nativeElement.querySelectorAll('input');
    const enter = (i: number) => {
      inputs()[i].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
      fixture.detectChanges();
    };

    enter(0);
    expect(fixture.componentInstance.players.length).toBe(2);
    expect(document.activeElement).toBe(inputs()[1]);

    for (let i = 1; i < 6; i++) { enter(i); }
    expect(fixture.componentInstance.players.length).toBe(6);
    // the seventh field is the target score
    expect(document.activeElement).toBe(inputs()[6]);
    fixture.nativeElement.remove();
  });

  it('starts with the players from the last game, scores cleared', () => {
    const game = TestBed.inject(GameService);
    game.newGame([{ name: 'Ann', score: 0 }, { name: 'Bo', score: 0 }], 1000);
    game.updatePlayer(0, 500);

    const fixture = TestBed.createComponent(NewgameComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance.players).toEqual(
      [{ name: 'Ann', score: 0 }, { name: 'Bo', score: 0 }]);
    // the saved game is untouched until a new one starts
    expect(game.game.players[0].score).toBe(500);
  });
});
