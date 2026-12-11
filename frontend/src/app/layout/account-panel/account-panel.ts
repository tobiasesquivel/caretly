import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Haptics } from '../../core/haptics/haptics';
import { I18n } from '../../core/i18n/i18n';
import { LANGUAGES, Language } from '../../core/i18n/language';
import { TranslatePipe } from '../../core/i18n/translate-pipe';
import { Session } from '../../core/session/session';
import { Theme, ThemeMode } from '../../core/theme/theme';
import { Avatar } from '../../ui/avatar/avatar';
import { Icon } from '../../ui/icon/icon';
import { SegmentOption } from '../../ui/segmented/segment-option';
import { Segmented } from '../../ui/segmented/segmented';
import { Switch } from '../../ui/switch/switch';

@Component({
  selector: 'app-account-panel',
  templateUrl: './account-panel.html',
  imports: [Avatar, Icon, RouterLink, Segmented, Switch, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountPanel {
  readonly #http = inject(HttpClient);
  protected readonly session = inject(Session);
  protected readonly theme = inject(Theme);
  protected readonly i18n = inject(I18n);
  protected readonly haptics = inject(Haptics);
  readonly navigated = output<void>();
  readonly preferencesOnly = input(false);

  protected readonly themes = computed<SegmentOption<ThemeMode>[]>(() => [
    { value: 'light', label: this.i18n.t('theme.light'), icon: 'sun' },
    { value: 'dark', label: this.i18n.t('theme.dark'), icon: 'moon' },
    { value: 'system', label: this.i18n.t('theme.system'), icon: 'monitor' },
  ]);
  protected readonly languages: SegmentOption<Language>[] = LANGUAGES.map((l) => ({
    value: l.code,
    label: l.code.toUpperCase(),
  }));

  protected setLanguage(language: Language): void {
    this.i18n.use(language);
    this.session.update({ language });
    this.#http.put('/api/v1/auth/me/language', { language }).subscribe({ error: () => undefined });
  }

  protected signOut(): void {
    this.navigated.emit();
    void this.session.signOut();
  }
}
