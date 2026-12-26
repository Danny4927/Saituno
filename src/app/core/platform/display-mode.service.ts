import { Injectable, signal } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { APP_WINDOW_QUERY, isInstalledApp } from './display-mode';

@Injectable({ providedIn: 'root' })
export class DisplayModeService {
  private readonly _isApp = signal(false);
  readonly isApp = this._isApp.asReadonly();

  constructor() {
    const appWindow = window.matchMedia(APP_WINDOW_QUERY);
    this.update(appWindow.matches);
    // Desktop browsers move the open tab into the app window on install.
    appWindow.addEventListener('change', (event) => this.update(event.matches));
  }

  private update(matchesAppWindow: boolean): void {
    const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
    const isApp = isInstalledApp({
      isNativePlatform: Capacitor.isNativePlatform(),
      matchesAppWindow,
      iosStandalone
    });
    // Never switch back: an app window put into fullscreen no longer reports "standalone".
    if (!isApp) return;
    this._isApp.set(true);
    document.documentElement.classList.add('app-mode');
    document.documentElement.classList.toggle('ios-standalone', iosStandalone);
  }
}
