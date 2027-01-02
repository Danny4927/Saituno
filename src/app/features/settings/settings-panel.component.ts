import { Component, computed, inject, signal } from '@angular/core';
import { I18nService } from '../../core/i18n/i18n.service';
import {
  DEFAULT_REFERENCE_FREQUENCY,
  MAX_REFERENCE_FREQUENCY,
  MIN_REFERENCE_FREQUENCY,
  normalizeReferenceFrequency,
  SettingsService,
  type AppSettings
} from '../../core/settings/settings.service';
import { LegalLinksComponent } from '../legal/legal-links.component';

/** Reference pitch, appearance, language, note names, legal links and licenses; used by website and app. */
@Component({
  selector: 'app-settings-panel',
  standalone: true,
  imports: [LegalLinksComponent],
  templateUrl: './settings-panel.component.html',
  styleUrl: './settings-panel.component.scss'
})
export class SettingsPanelComponent {
  private readonly settingsService = inject(SettingsService);
  readonly t = inject(I18nService).messages;
  readonly settings = this.settingsService.settings;
  readonly minReference = MIN_REFERENCE_FREQUENCY;
  readonly maxReference = MAX_REFERENCE_FREQUENCY;
  readonly isDefaultReference = computed(
    () => this.settings().referenceFrequency === DEFAULT_REFERENCE_FREQUENCY
  );
  readonly licenses = signal<string | 'loading' | 'failed' | null>(null);

  changeReference(difference: number): void {
    this.setReference(this.settings().referenceFrequency + difference);
  }

  resetReference(): void {
    this.setReference(DEFAULT_REFERENCE_FREQUENCY);
  }

  commitReference(event: Event): void {
    const input = event.target as HTMLInputElement;
    // An emptied field keeps the current value instead of jumping to 440 Hz.
    if (Number.isFinite(input.valueAsNumber)) this.setReference(input.valueAsNumber);
    // Show the corrected value even when the stored setting did not change.
    input.value = String(this.settings().referenceFrequency);
  }

  selectTheme(event: Event): void {
    const theme = (event.target as HTMLSelectElement).value as AppSettings['theme'];
    void this.settingsService.update({ theme });
  }

  selectLanguage(event: Event): void {
    const language = (event.target as HTMLSelectElement).value as AppSettings['language'];
    void this.settingsService.update({ language });
  }

  selectNoteNames(event: Event): void {
    const noteNames = (event.target as HTMLSelectElement).value as AppSettings['noteNames'];
    void this.settingsService.update({ noteNames });
  }

  async loadLicenses(event: Event): Promise<void> {
    const isOpen = (event.target as HTMLDetailsElement).open;
    const current = this.licenses();
    if (!isOpen || (current !== null && current !== 'failed')) return;
    this.licenses.set('loading');
    try {
      const response = await fetch(new URL('third-party-licenses.txt', document.baseURI));
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      this.licenses.set(await response.text());
    } catch {
      this.licenses.set('failed');
    }
  }

  private setReference(value: number): void {
    const referenceFrequency = normalizeReferenceFrequency(value);
    void this.settingsService.update({ referenceFrequency });
  }
}
