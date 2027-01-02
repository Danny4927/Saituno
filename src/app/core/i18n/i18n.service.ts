import { computed, effect, inject, Injectable } from '@angular/core';
import type { NoteNames } from '../../domain/tuner/note-names';
import { SettingsService } from '../settings/settings.service';
import { MESSAGES, resolveLanguage } from './messages';

@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly settings = inject(SettingsService);

  readonly language = computed(() =>
    resolveLanguage(this.settings.settings().language, navigator.language)
  );
  readonly messages = computed(() => MESSAGES[this.language()]);

  readonly noteNames = computed<NoteNames>(() => {
    const { noteNames } = this.settings.settings();
    if (noteNames !== 'system') return noteNames;
    return this.language() === 'de' ? 'german' : 'international';
  });

  constructor() {
    effect(() => {
      document.documentElement.lang = this.language();
    });
  }
}
