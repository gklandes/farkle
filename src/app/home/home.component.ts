import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { DieComponent } from '../die/die.component';
import { GameService } from '../game.service';

@Component({
  selector: 'app-home',
  imports: [DieComponent, RouterLink],
  templateUrl: './home.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
})
export class HomeComponent implements OnInit {
  private gameService = inject(GameService);

  hasGame = false;

  ngOnInit() {
    this.hasGame = this.gameService.hasGame();
  }
}
