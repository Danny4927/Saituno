import { Component, signal } from '@angular/core';
import {
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonModal,
  IonRadio,
  IonRadioGroup,
  IonSegment,
  IonSegmentButton,
  IonToolbar
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { chevronDown, lockClosed, mic, stop } from 'ionicons/icons';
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
    IonList,
    IonModal,
    IonRadio,
    IonRadioGroup,
    IonSegment,
    IonSegmentButton,
    IonToolbar
  ],
  templateUrl: './tuner-app.page.html',
  styleUrl: './tuner-app.page.scss'
})
export class TunerAppPage extends TunerPageBase {
  readonly isSheetOpen = signal(false);
  readonly gaugeTicks = this.meterTicks.map((cents) => ({
    cents,
    major: cents % 25 === 0,
    transform: this.rotation(cents)
  }));

  constructor() {
    super();
    addIcons({ chevronDown, lockClosed, mic, stop });
  }

  /** Translates the base class' 0–100 % needle position to a gauge angle. */
  markerTransform(): string {
    return `rotate(${(this.needlePosition() - 50) * DEGREES_PER_CENT}deg)`;
  }

  private rotation(cents: number): string {
    return `rotate(${cents * DEGREES_PER_CENT} 160 160)`;
  }
}
