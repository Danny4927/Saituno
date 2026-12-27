import { Component } from '@angular/core';
import { IonContent } from '@ionic/angular';
import { LegalLinksComponent } from '../legal/legal-links.component';
import { SettingsPanelComponent } from '../settings/settings-panel.component';
import { TunerPageBase } from '../tuner/tuner-page.base';

@Component({
  selector: 'app-home-page',
  standalone: true,
  imports: [IonContent, LegalLinksComponent, SettingsPanelComponent],
  templateUrl: './home.page.html',
  styleUrl: './home.page.scss'
})
export class HomePage extends TunerPageBase {
  readonly currentYear = new Date().getFullYear();

  selectInstrument(event: Event): void {
    this.chooseInstrument((event.target as HTMLSelectElement).value);
  }

  selectTuning(event: Event): void {
    this.chooseTuning((event.target as HTMLSelectElement).value);
  }
}
