import { computed, effect, inject, Injectable } from '@angular/core';
import { SettingsService } from '../settings/settings.service';
import { MESSAGES, resolveLanguage } from './messages';

@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly settings = inject(SettingsService);

  readonly language = computed(() =>
    resolveLanguage(this.settings.settings().language, navigator.language)
  );
  readonly messages = computed(() => MESSAGES[this.language()]);

  constructor() {
    effect(() => {
      document.documentElement.lang = this.language();
    });
  }
}
