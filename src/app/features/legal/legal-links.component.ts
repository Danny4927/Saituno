import { Component, inject } from '@angular/core';
import { I18nService } from '../../core/i18n/i18n.service';

/** Legal notice and privacy policy; used by the website footer and the settings. */
@Component({
  selector: 'app-legal-links',
  standalone: true,
  templateUrl: './legal-links.component.html',
  styleUrl: './legal-links.component.scss'
})
export class LegalLinksComponent {
  private readonly i18n = inject(I18nService);
  readonly t = this.i18n.messages;
  readonly language = this.i18n.language;
  /** Public pages, so the app opens them in the browser and the stores can link to them. */
  readonly baseUrl = 'https://danny4927.github.io/Saituno';
}
