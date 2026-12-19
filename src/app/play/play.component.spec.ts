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

  // Plays one turn in which the current player banks the given score.
  function bank(fixture: ComponentFixture<PlayComponent>, score: number) {
    fixture.componentInstance.turn.score = score;
    fixture.componentInstance.pass();
  }

  function start(names: string[]) {
    TestBed.inject(GameService).newGame(names.map((name) => ({ name, score: 0 })), 1000);
    const fixture = TestBed.createComponent(PlayComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('gives everyone else one more turn once the goal is reached', () => {
    const fixture = start(['A', 'B', 'C']);
    const play = fixture.componentInstance;
    bank(fixture, 100);
    bank(fixture, 1000); // B reaches the goal
    expect(play.phase).toBe('init');
    expect(play.player?.name).toBe('C');
    bank(fixture, 1200);
    expect(play.player?.name).toBe('A');
    play.pass(true); // A farkles
    expect(play.phase).toBe('over');
    expect(play.result).toBe('C wins!');
    expect(play.standings.map((p) => p.name)).toEqual(['C', 'B', 'A']);
  });

  it('reports a tie, and keeps the result after a reload', () => {
    const fixture = start(['A', 'B']);
    bank(fixture, 1000);
    bank(fixture, 1000);

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const reloaded = TestBed.createComponent(PlayComponent);
    reloaded.detectChanges();
    expect(reloaded.componentInstance.phase).toBe('over');
    expect(reloaded.nativeElement.querySelector('.result').textContent).toBe('Tie: A and B');
  });

  it('ends a one-player game as soon as the goal is reached', () => {
    const fixture = start(['A']);
    bank(fixture, 950);
    expect(fixture.componentInstance.phase).toBe('init');
    bank(fixture, 50);
    expect(fixture.componentInstance.phase).toBe('over');
  });

  // Keeps a single 1 for 100 points on top of the given turn score.
  function acceptOne(fixture: ComponentFixture<PlayComponent>, turnScore: number) {
    fixture.componentInstance.turn.score = turnScore;
    let n = 0;
    vi.spyOn(Math, 'random').mockImplementation(() => [0, 0.2, 0.2, 0.4, 0.6, 0.9][n++]);
    click(fixture, '.btn-success');
    vi.restoreAllMocks();
    click(fixture, '.die-tray .set');
    click(fixture, '.btn-warning');
  }

  const prompt = (fixture: ComponentFixture<PlayComponent>) =>
    fixture.nativeElement.querySelector('.message').firstChild.textContent;

  it('offers no pass on the last turn until the leader is matched', () => {
    const fixture = start(['A', 'B']);
    bank(fixture, 1000);
    acceptOne(fixture, 450);
    expect(prompt(fixture)).toBe('451 more to win');
    expect(fixture.nativeElement.querySelector('.btn-danger')).toBeNull();
    fixture.componentInstance.pass();
    expect(fixture.componentInstance.player?.name).toBe('B');
    expect(fixture.componentInstance.phase).toBe('prep');
  });

  it('lets the last player take a tie or roll on', () => {
    const fixture = start(['A', 'B']);
    bank(fixture, 1000);
    acceptOne(fixture, 900);
    expect(prompt(fixture)).toBe('TIED!');
    click(fixture, '.btn-danger');
    expect(fixture.componentInstance.result).toBe('Tie: A and B');
  });

  it('declares the win as soon as the last player gets ahead', () => {
    const fixture = start(['A', 'B']);
    bank(fixture, 1000);
    acceptOne(fixture, 950);
    expect(fixture.componentInstance.phase).toBe('over');
    expect(fixture.componentInstance.result).toBe('B wins!');
    expect(fixture.componentInstance.standings[0].score).toBe(1050);
  });

  it('keeps the turn going for a new leader when others still have to play', () => {
    const fixture = start(['A', 'B', 'C']);
    bank(fixture, 1000);
    acceptOne(fixture, 950);
    expect(fixture.componentInstance.phase).toBe('prep');
    expect(fixture.nativeElement.querySelector('.btn-danger')).toBeTruthy();
  });

  // Ends the turn as a farkle, without having to roll one.
  function farkle(fixture: ComponentFixture<PlayComponent>) {
    fixture.componentInstance.pass(true);
    fixture.changeDetectorRef.markForCheck();
    fixture.detectChanges();
  }

  it('lists each turn and what was kept once the game is over', () => {
    const fixture = start(['A', 'B']);
    acceptOne(fixture, 0);
    click(fixture, '.btn-danger'); // A banks 100
    farkle(fixture); // B
    acceptOne(fixture, 900);
    click(fixture, '.btn-danger'); // A banks 1000, on top of 100
    farkle(fixture);

    expect(fixture.nativeElement.querySelector('.turn-log')).toBeNull();
    click(fixture, '.show-turns');
    const rows = [...fixture.nativeElement.querySelectorAll('.turn-log tr')] as HTMLElement[];
    expect(rows.map((r) => r.querySelector('th')!.textContent)).toEqual(['A100', 'B0', 'A1000', 'B0']);
    expect(rows[0].querySelectorAll('img').length).toBe(1);
    expect(rows[1].textContent).toContain('Farkle');
  });

  it('keeps a running total of the turn as dice are kept', () => {
    const fixture = rollFaces([1, 5, 2, 3, 4, 4]);
    const total = () =>
      fixture.nativeElement.querySelector('.turn-total .pull-right').textContent;
    const trays = () => fixture.nativeElement.querySelectorAll('.die-tray');
    expect(total()).toBe('0');

    trays()[0].querySelector('.set').click();
    fixture.detectChanges();
    expect(total()).toBe('100');
    trays()[1].querySelector('.set').click();
    fixture.detectChanges();
    expect(total()).toBe('150');

    click(fixture, '.btn-warning');
    expect(total()).toBe('150');
  });

  it('shows what the score would become by banking the turn', () => {
    const fixture = rollFaces([1, 5, 2, 3, 4, 4]);
    const find = (q: string) => fixture.nativeElement.querySelector(q);
    fixture.componentInstance.player!.score = 100;
    expect(find('.potential').classList).not.toContain('shown');

    find('.die-tray .set').click();
    fixture.detectChanges();
    expect(find('.score').textContent).toBe('100');
    expect(find('.potential').textContent).toContain('200');
    expect(find('.potential').classList).toContain('shown');
  });

  it('says how many dice are left to roll again', () => {
    const fixture = rollFaces([1, 5, 2, 3, 4, 4]);
    fixture.nativeElement.querySelector('.die-tray .set').click();
    fixture.detectChanges();
    click(fixture, '.btn-warning');
    expect(fixture.nativeElement.querySelector('.dice-left').textContent)
      .toBe('You have 5 dice left');
  });

  it('holds the turn total until the dice stop, so a farkle stays a surprise', () => {
    vi.useFakeTimers();
    const fixture = rollFaces([1, 5, 2, 3, 4, 4]);
    const total = () =>
      fixture.nativeElement.querySelector('.turn-total .pull-right').textContent;
    fixture.nativeElement.querySelector('.die-tray .set').click();
    fixture.detectChanges();
    click(fixture, '.btn-warning');

    const random = vi.spyOn(Math, 'random');
    for (const face of [2, 2, 3, 4, 6]) {
      random.mockReturnValueOnce((face - 0.5) / 6);
    }
    click(fixture, '.btn-success');
    random.mockRestore();
    expect(total()).toBe('100');

    vi.advanceTimersByTime(600);
    fixture.detectChanges();
    expect(total()).toBe('0');
    vi.useRealTimers();
  });
});
