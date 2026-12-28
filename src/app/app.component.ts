import { Component, inject } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular';
import { I18nService } from './core/i18n/i18n.service';
import { ThemeService } from './core/theme/theme.service';
import { DisplayModeService } from './core/platform/display-mode.service';
import { ScreenWakeService } from './core/platform/screen-wake.service';
import { TunerAppPage } from './features/tuner-app/tuner-app.page';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [IonApp, IonRouterOutlet, TunerAppPage],
  templateUrl: './app.component.html'
})
export class AppComponent {
  readonly isApp = inject(DisplayModeService).isApp;

  constructor() {
    // These services only react to state; nothing else instantiates theme and screen wake.
    inject(ThemeService);
    inject(I18nService);
    inject(ScreenWakeService);
  }
}
