import { Routes } from '@angular/router';

import { HomeComponent } from './home/home.component';
import { NewgameComponent } from './newgame/newgame.component';
import { PlayComponent } from './play/play.component';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'newgame', component: NewgameComponent },
  { path: 'play', component: PlayComponent },
];
