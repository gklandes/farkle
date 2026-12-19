import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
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

  players: Player[] = [];
  goal = 1000;

  ngOnInit() {
    this.players = [];
    this.addPlayer();
    this.goal = 1000;
  }

  addPlayer(): void {
    this.players.push({ name: '', score: 0 });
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
