import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  OnInit,
  inject,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { GameService, Player } from '../game.service';
import _ from 'underscore';

@Component({
  selector: 'app-setup',
  imports: [FormsModule],
  templateUrl: './newgame.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class NewgameComponent implements OnInit {
  private gameService = inject(GameService);
  private router = inject(Router);
  private view = inject(ChangeDetectorRef);
  private element: ElementRef<HTMLElement> = inject(ElementRef);

  players: Player[] = [];
  goal = 1000;

  ngOnInit() {
    // start from whoever played last, with their scores cleared
    this.players = this.gameService.game.players.map(p => ({ name: p.name, score: 0 }));
    if (!this.players.length) { this.addPlayer(); }
    this.goal = 1000;
  }

  addPlayer(): void {
    this.players.push({ name: '', score: 0 });
  }

  // Enter moves on to the next name, adding a row for it if need be. After the
  // last possible player it moves on to the target score.
  nextPlayer (index: number): void {
    if (index === this.players.length - 1 && this.players.length < 6) {
      this.addPlayer();
      // render the new field now, so a phone keeps its keyboard open
      this.view.detectChanges();
    }
    this.element.nativeElement.querySelectorAll('input')[index + 1]?.focus();
  }

  hasPlayers (): boolean {
    return !!this.namedPlayers().length;
  }

  // rows left blank are not players
  private namedPlayers (): Player[] {
    return _.filter(this.players, (x: Player) => x.name.trim() !== '');
  }

  startGame (): void {
    // an emptied or zero target would end the game at once
    this.gameService.newGame(this.namedPlayers(), this.goal > 0 ? this.goal : 1000);
    this.router.navigate(['play']);
  }
}
