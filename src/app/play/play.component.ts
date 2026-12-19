import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnDestroy,
  OnInit,
  inject,
} from '@angular/core';
import { NgClass } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import _ from 'underscore';
import { Die, GameService, Message, Player, Turn } from '../game.service';
import { DieComponent } from '../die/die.component';

// how long the dice tumble, during which the totals must not give the roll away
const TUMBLE_MS = 500;

@Component({
  selector: 'app-play',
  imports: [DieComponent, NgClass, RouterLink],
  templateUrl: './play.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class PlayComponent implements OnInit, OnDestroy {
  private gameService = inject(GameService);
  private router = inject(Router);
  private view = inject(ChangeDetectorRef);
  // the turn total from before the roll, while its dice are still tumbling
  private held: number | null = null;
  private heldTimer?: ReturnType<typeof setTimeout>;

  message: Message = { type: '' };
  dice: Die[] = [];
  turn!: Turn;
  player?: Player;
  phase = '';
  scoreSets: Record<string, number[]> = {};
  showTurns = false;

  ngOnInit() {
    // check for game
    if (!this.gameService.hasGame()) {
      this.router.navigate(['/newgame']);
      return;
    }
    // carry on with the turn in progress, or start the first one
    if (this.gameService.game.turn.table) {
      this.resume();
    } else {
      this.startTable();
      this.prep(true);
    }
  }

  ngOnDestroy (): void {
    clearTimeout(this.heldTimer);
  }

  private hold (): void {
    this.settle();
    this.held = this.turn.score;
    this.heldTimer = setTimeout(() => {
      this.held = null;
      this.view.markForCheck();
    }, TUMBLE_MS);
  }

  // stop holding the totals back
  private settle (): void {
    clearTimeout(this.heldTimer);
    this.held = null;
  }

  private startTable (): void {
    this.closeMessage();
    this.dice = [];
    this.scoreSets = {};
    for (let i = 1; i <= 6; i++) {
      this.dice.push({
        value: 0,
        status: 'open',
        scoreAs: ''
      });
    };
  }

  private resume (): void {
    this.turn = this.gameService.game.turn;
    this.player = this.gameService.getPlayer(this.turn.index);
    const { phase, dice, scoreSets, message } = this.turn.table!;
    Object.assign(this, { phase, dice, scoreSets, message });
  }

  // called after every change, so that leaving the screen loses nothing
  private save (): void {
    const { phase, dice, scoreSets, message } = this;
    this.turn.table = { phase, dice, scoreSets, message };
    this.gameService.updateTurn(this.turn);
  }

  private prep (newturn: boolean = false): void {
    if (!this.turn || newturn) {
      this.turn = this.gameService.getTurn();
      this.player = this.gameService.getPlayer(this.turn.index);
      this.phase = 'init';
    } else {
      this.phase = 'prep';
    }
    this.openMessage('roll');
    this.save();
  }

  inPhase (...args: string[]): boolean {
    return args.indexOf(this.phase) >= 0;
  }

  // players from the highest score down, for the final screen
  get standings (): Player[] {
    return _.sortBy(this.gameService.game.players, p => -p.score);
  }

  get result (): string {
    const { players, winners } = this.gameService.game;
    const names = winners.map(i => players[i].name);
    return names.length === 1 ? `${names[0]} wins!` : `Tie: ${names.join(' and ')}`;
  }

  // what this turn is worth so far, including dice kept but not yet accepted
  get turnPoints (): number {
    if (this.held !== null) { return this.held; }
    if (!this.turn || this.phase === 'farkle') { return 0; }
    return this.turn.score + this.turn.rollScore;
  }

  get turns () {
    const { players, history } = this.gameService.game;
    return history.map(t => ({ ...t, name: players[t.player].name }));
  }

  // the best of the other players' scores, once the last round has started
  get scoreToBeat (): number | undefined {
    const { players, finisher } = this.gameService.game;
    if (finisher === null) { return undefined; }
    return Math.max(...players.filter((p, i) => i !== this.turn.index).map(p => p.score));
  }

  // what this turn would leave the player with if they banked it now
  private get total (): number {
    return this.player!.score + this.turn.score;
  }

  // banking a losing score is pointless, so the last turn has to carry on
  get mustRoll (): boolean {
    return this.scoreToBeat !== undefined && this.total < this.scoreToBeat;
  }

  get againPrompt (): string {
    const target = this.scoreToBeat;
    if (target === undefined) { return 'ROLL AGAIN?'; }
    if (this.total === target) { return 'TIED!'; }
    if (this.total > target) { return 'ROLL AGAIN?'; }
    return `${target - this.total + 1} more to ${this.isLastTurn() ? 'win' : 'lead'}`;
  }

  get diceLeft (): string {
    const count = this.dice.filter(x => x.status === 'open').length;
    return `You have ${count} ${count === 1 ? 'die' : 'dice'} left`;
  }

  private isLastTurn (): boolean {
    const { players, finisher } = this.gameService.game;
    return (this.turn.index + 1) % players.length === finisher;
  }

  pass (farkle: boolean = false): void {
    if (!farkle && this.mustRoll) { return; }
    this.settle();
    this.phase = 'init';
    if (!farkle) this.player!.score += this.turn.score;
    if (this.gameService.endTurn(farkle)) {
      this.phase = 'over';
      this.closeMessage();
      this.save();
      return;
    }
    _.each(this.dice, x => {
      x.status = 'open';
    });
    this.prep(true);
  }

  // at least one scoring die has to be kept before a roll can be accepted
  canAccept (): boolean {
    return this.dice.some(x => x.status === 'held');
  }

  accept (): void {
    if (!this.canAccept()) { return; }
    this.settle();
    this.phase = 'prep';
    (this.turn.rolls ??= []).push({
      kept: this.dice.filter(x => x.status === 'held').map(x => x.value),
      points: this.turn.rollScore
    });
    this.turn.score += this.turn.rollScore;
    this.turn.rollScore = 0;
    _.each(this.dice, x => {
      if (x.status === 'held') { x.status = 'used'; }
    });
    // "hot dice": once all six have scored, they can all be rolled again
    if (this.dice.every(x => x.status === 'used')) {
      _.each(this.dice, x => x.status = 'open');
    }
    this.openMessage('again');
    // nobody is left to answer, so getting ahead on the last turn wins
    if (this.isLastTurn() && this.total > this.scoreToBeat!) {
      this.pass();
      return;
    }
    this.save();
  }

  roll (): void {
    this.hold();
    this.phase = 'roll';
    this.closeMessage();
    this.scoreSets = {};

    // roll the open dice
    _.chain(this.dice)
      .filter(x => x.status === 'open')
      .each(x => x.scoreAs = '')
      .each(this.setRollVal)
    ;
    this.turn.roll = this.dice.map(x => x.value);

    // analyze dice
    const faces = [1, 2, 3, 4, 5, 6];
    const counts = _.reduce(faces, (arr, face, i) => {
      const obj: Count = { face: face, qty: 0, indexes: [] };
      _.each(this.dice, (die, ii) => {
        if (die.status === 'open' && die.value === face) {
          obj.qty++;
          obj.indexes.push(ii);
        }
      });
      arr.push(obj);
      return arr;
    }, [] as Count[]);

    const rolled = this.dice.reduce((arr, x, i) => {
      if (x.status === 'open') { arr.push(_.extend({ index: i }, x)); }
      return arr;
    }, [] as (Die & { index: number })[]);
    const allRolled = rolled.map(x => x.index);

    const pairs = _.where(counts, {qty: 2});
    const triples = _.where(counts, {qty: 3});
    const quads = _.where(counts, {qty: 4});
    const pents = _.where(counts, {qty: 5});
    const fullset = _.where(counts, {qty: 6});

    // find combo patterns
    let autoScore = false as string | boolean;
    if (_.isEqual(rolled.map(x => x.value).sort(), faces)) {
      autoScore = 'straight';
      this.addToScoreSets('straight', allRolled);
    }
    if (pairs.length === 3) {
      autoScore = '3pair';
      this.addToScoreSets('3pair', allRolled);
    }
    if (triples.length === 2) {
      autoScore = '2triple';
      this.addToScoreSets('2triple', allRolled);
    }
    if (fullset.length === 1) {
      autoScore = '6set';
      this.addToScoreSets('6set', allRolled);
    }
    if (pents.length === 1) {
      if (rolled.length === 5) { autoScore = '5set'; }
      this.addToScoreSets('5set', _.findWhere(counts, {qty: 5})!.indexes);
    }
    if (quads.length === 1) {
      if (rolled.length === 4) { autoScore = '4set'; }
      this.addToScoreSets('4set', _.findWhere(counts, {qty: 4})!.indexes);
    }
    if (triples.length === 1 && !this.scoreSets['2triple']) {
      if (rolled.length === 3) { autoScore = 'triple'; }
      this.addToScoreSets('triple', _.findWhere(counts, {qty: 3})!.indexes);
    }

    // mark single scoring rolled
    if (counts[0].qty) { this.addToScoreSets('one', counts[0].indexes); }
    if (counts[4].qty) { this.addToScoreSets('five', counts[4].indexes); }

    // mark farkles :-(
    if (_.isEmpty(this.scoreSets)) { autoScore = 'farkle'; }

    if (!!autoScore) {
      this.scoreDice(autoScore);
    }
    this.save();
  }

  getScoreSetsByDie(i: number) {
    const arr: string[] = [];
    // TODO: why doesn't this validate?
    // _.each(this.scoreSets, (val, key) => {
    //   if (val.indexes.indexOf(i) >= 0) { arr.push(key); }
    // });
    for (const set in this.scoreSets) {
      if (this.scoreSets.hasOwnProperty(set)) {
        if (this.scoreSets[set].indexOf(i) >= 0) { arr.push(set); }
      }
    }
    return arr;
  }

  take (e: Event, i: number, set: string): void {
    e.stopPropagation();
    const die = this.dice[i];
    if (!this.inPhase('roll') || die.status === 'held') { return; }
    this.settle();

    const s = this.scoreSets[set];
    if (set === 'one' || set === 'five') {
      die.status = 'held';
      die.scoreAs = set;
    } else {
      // dice already kept as singles are given back first, so none counts twice
      _.each(s, ii => {
        if (this.dice[ii].status === 'held') { this.release(ii, this.dice[ii].scoreAs); }
      });
      _.each(this.dice, (x, ii) => {
        if (s.indexOf(ii) >= 0) { 
          x.status = 'held';
          x.scoreAs = set;
        }
      });
    }
    this.turn.rollScore += this.getSetObject(set, die).points;
    this.save();
  }

  release (i: number, set: string): void {
    const die = this.dice[i];
    if (!this.inPhase('roll') || die.status !== 'held') { return; };
    this.settle();

    const s = this.scoreSets[set];
    if (set === 'one' || set === 'five') {
      die.status = 'open';
      die.scoreAs = set;
    } else {
      _.each(this.dice, (x, ii) => {
        if (s.indexOf(ii) >= 0) {
          x.status = 'open';
          x.scoreAs = set;
        }
      });
    }
    this.turn.rollScore -= this.getSetObject(set, die).points;
    this.save();
  }

  private scoreDice (autoScore: string | boolean): void {
    this.phase = 'score';
    if (_.isString(autoScore)) {
      if (autoScore === 'farkle') {
        this.phase = 'farkle';
        this.openMessage('farkle');
      } else {
        this.phase = 'full';
        // every rolled die scores, so hold them all for the player to accept
        const indexes = this.scoreSets[autoScore];
        const set = this.getSetObject(autoScore, this.dice[indexes[0]]);
        _.each(indexes, i => {
          this.dice[i].status = 'held';
          this.dice[i].scoreAs = autoScore;
        });
        this.turn.rollScore = set.points;
        this.openMessage({
          type: 'full',
          data: _.extend({ set: autoScore }, set)
        });
      }
    }
  }

  private addToScoreSets(set: string, indexes: number[]): void {
    this.scoreSets[set] = indexes;
  }

  private getSetObject (set: string, die?: Die): { noun: string; points: number } {
    const sets: Record<string, { noun: string; points: number }> = {
      'straight': { noun: 'A Straight', points: 1000},
      '3pair': { noun: 'Three Pair', points: 1500},
      '2triple': { noun: 'Two Triples', points: 2500},
      '6set': { noun: 'A set of 6', points: 3000},
      '5set': { noun: 'A set of 5', points: 2000},
      '4set': { noun: 'A set of 4', points: 1000},
      'triple': { noun: 'A Triple', points: die?.value === 1 ? 300 : (die?.value ?? 0) * 100},
      'one': { noun: 'A Single', points: 100 },
      'five': { noun: 'A Single', points: 50 }
    };
    return sets[set];
  }

  private openMessage (msg: string | Message): void {
    if (_.isString(msg)) {
      this.message.type = msg;
    } else {
      this.message = msg;
    }
  }

  private closeMessage (): void {
    this.message = { type: '' };
  }

  private setRollVal (x: Die): void {
    x.value = Math.floor(Math.random() * 6) + 1;
    x.spin = (x.spin ?? 0) + 1;
  }
}

interface Count {
  face: number;
  qty: number;
  indexes: number[];
}
