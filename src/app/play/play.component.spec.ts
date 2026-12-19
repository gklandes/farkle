import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { routes } from '../app.routes';
import { GameService } from '../game.service';
import { PlayComponent } from './play.component';

describe('PlayComponent', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
  });

  it('should create', () => {
    const fixture = TestBed.createComponent(PlayComponent);
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });

  // Clicks through the DOM so that the view is marked for refresh, as in the app.
  function click(fixture: ComponentFixture<PlayComponent>, selector: string) {
    fixture.nativeElement.querySelector(selector).click();
    fixture.detectChanges();
  }

  // Starts a game and rolls the given faces.
  function rollFaces(faces: number[]) {
    TestBed.inject(GameService).newGame([{ name: 'A', score: 0 }], 1000);
    const fixture = TestBed.createComponent(PlayComponent);
    fixture.detectChanges();
    let n = 0;
    vi.spyOn(Math, 'random').mockImplementation(() => (faces[n++] - 1) / 6 + 0.01);
    click(fixture, '.btn-success');
    vi.restoreAllMocks();
    return fixture;
  }

  const autoScores: [string, number[], number][] = [
    ['straight', [1, 2, 3, 4, 5, 6], 1000],
    ['three pair', [2, 2, 3, 3, 4, 4], 1500],
    ['two triples', [2, 2, 2, 3, 3, 3], 2500],
    ['six of a kind', [4, 4, 4, 4, 4, 4], 3000],
  ];

  for (const [name, faces, points] of autoScores) {
    it(`accepts ${name} and frees all six dice`, () => {
      const fixture = rollFaces(faces);
      const play = fixture.componentInstance;
      expect(play.turn.rollScore).toBe(points);
      expect(fixture.nativeElement.querySelector('.btn-warning')).toBeTruthy();

      click(fixture, '.btn-warning');
      expect(play.turn.score).toBe(points);
      expect(play.dice.every((die) => die.status === 'open')).toBe(true);
    });
  }

  it('scores a triple when only three dice are left', () => {
    const fixture = rollFaces([1, 5, 1, 2, 3, 4]);
    const play = fixture.componentInstance;
    for (const i of [0, 1, 2]) {
      fixture.nativeElement.querySelectorAll('.die-tray')[i].querySelector('.set').click();
      fixture.detectChanges();
    }
    click(fixture, '.btn-warning');

    let n = 0;
    vi.spyOn(Math, 'random').mockImplementation(() => [3, 3, 3][n++] / 6 - 0.1);
    click(fixture, '.btn-success');
    vi.restoreAllMocks();
    expect(play.turn.rollScore).toBe(300);
  });

  it('does not count a die twice when its set is taken after it', () => {
    const fixture = rollFaces([1, 1, 1, 2, 3, 4]);
    const play = fixture.componentInstance;
    play.take(new Event('click'), 0, 'one');
    play.take(new Event('click'), 1, 'triple');
    expect(play.turn.rollScore).toBe(300);
  });

  it('needs a kept die before a roll can be accepted', () => {
    const fixture = rollFaces([1, 2, 2, 3, 4, 6]);
    const play = fixture.componentInstance;
    const accept = fixture.nativeElement.querySelector('.btn-warning');
    expect(accept.classList).toContain('disabled');
    click(fixture, '.btn-warning');
    expect(play.phase).toBe('roll');

    click(fixture, '.die-tray .set');
    expect(accept.classList).not.toContain('disabled');
    click(fixture, '.btn-warning');
    expect(play.phase).toBe('prep');
  });

  it('resumes the same turn, after leaving the screen or reloading', () => {
    TestBed.inject(GameService).newGame(
      [{ name: 'A', score: 0 }, { name: 'B', score: 0 }],
      1000,
    );
    const first = TestBed.createComponent(PlayComponent);
    first.detectChanges();
    let n = 0;
    vi.spyOn(Math, 'random').mockImplementation(() => [0, 0.2, 0.2, 0.4, 0.6, 0.9][n++]);
    click(first, '.btn-success');
    vi.restoreAllMocks();
    click(first, '.die-tray .set');
    const before = first.componentInstance;

    const check = (play: PlayComponent) => {
      expect(play.player?.name).toBe('A');
      expect(play.phase).toBe('roll');
      expect(play.turn.rollScore).toBe(100);
      expect(play.dice).toEqual(before.dice);
    };

    const again = TestBed.createComponent(PlayComponent);
    again.detectChanges();
    check(again.componentInstance);

    // a reload builds a new service from what was saved
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const reloaded = TestBed.createComponent(PlayComponent);
    reloaded.detectChanges();
    check(reloaded.componentInstance);
  });
});
