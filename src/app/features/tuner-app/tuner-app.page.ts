import { Component, computed, signal } from '@angular/core';
import {
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonModal,
  IonRadio,
  IonRadioGroup,
  IonSegment,
  IonSegmentButton,
  IonToolbar
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { chevronDown, lockClosed, mic, settingsOutline, stop } from 'ionicons/icons';
import { SettingsPanelComponent } from '../settings/settings-panel.component';
import { TunerPageBase } from '../tuner/tuner-page.base';

/** Degrees the gauge marker travels per cent of deviation (±50 cents = ±60°). */
const DEGREES_PER_CENT = 1.2;

@Component({
  selector: 'app-tuner-app',
  standalone: true,
  imports: [
    IonContent,
    IonHeader,
    IonIcon,
    IonItem,
    IonLabel,
    IonModal,
    IonRadio,
    IonRadioGroup,
    IonSegment,
    IonSegmentButton,
    IonToolbar,
    SettingsPanelComponent
  ],
  templateUrl: './tuner-app.page.html',
  styleUrl: './tuner-app.page.scss'
})
export class TunerAppPage extends TunerPageBase {
  readonly isSheetOpen = signal(false);
  readonly isSettingsOpen = signal(false);
  readonly gaugeTicks = this.meterTicks.map((cents) => ({
    cents,
    major: cents % 25 === 0,
    transform: this.rotation(cents)
  }));

  readonly hasLongNames = computed(() => this.strings().some(({ note }) => note.length > 1));

  constructor() {
    super();
    addIcons({ chevronDown, lockClosed, mic, settingsOutline, stop });
  }

  /** Translates the base class' 0–100 % needle position to a gauge angle. */
  markerTransform(): string {
    return `rotate(${(this.needlePosition() - 50) * DEGREES_PER_CENT}deg)`;
  }

  /**
   * ion-modal copies aria-label to its dialog element only once, before Angular
   * has set a translated value, so the name is set each time the sheet opens.
   */
  nameDialog(event: Event, name: string): void {
    const modal = event.target as HTMLElement;
    modal.shadowRoot?.querySelector('[role="dialog"]')?.setAttribute('aria-label', name);
  }

  private rotation(cents: number): string {
    return `rotate(${cents * DEGREES_PER_CENT} 160 160)`;
  }
}
