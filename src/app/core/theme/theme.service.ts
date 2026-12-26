import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { SettingsService } from '../settings/settings.service';

/** Page background per theme; keep in sync with --surface in styles.scss and index.html. */
const THEME_COLORS = { dark: '#0d1118', light: '#f3f5f8' } as const;

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly settings = inject(SettingsService);
  private readonly systemQuery = window.matchMedia('(prefers-color-scheme: light)');
  private readonly systemPrefersLight = signal(this.systemQuery.matches);

  readonly theme = computed<'dark' | 'light'>(() => {
    const preference = this.settings.settings().theme;
    if (preference !== 'system') return preference;
    return this.systemPrefersLight() ? 'light' : 'dark';
  });

  constructor() {
    this.systemQuery.addEventListener('change', (event) =>
      this.systemPrefersLight.set(event.matches)
    );
    effect(() => this.apply(this.theme()));
  }

  private apply(theme: 'dark' | 'light'): void {
    document.documentElement.dataset['theme'] = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', THEME_COLORS[theme]);
    if (Capacitor.isNativePlatform()) {
      const style = theme === 'light' ? SystemBarsStyle.Light : SystemBarsStyle.Dark;
      void SystemBars.setStyle({ style }).catch(() => undefined);
    }
  }
}
