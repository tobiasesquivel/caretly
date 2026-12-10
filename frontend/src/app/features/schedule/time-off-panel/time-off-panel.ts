import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { LocalDatePipe } from '../../../core/format/local-date-pipe';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Button } from '../../../ui/button/button';
import { Icon } from '../../../ui/icon/icon';
import { TimeOff } from '../schedule-api';
import { ScheduleDraft } from '../schedule-draft/schedule-draft';

@Component({
  selector: 'app-time-off-panel',
  templateUrl: './time-off-panel.html',
  imports: [Button, Icon, LocalDatePipe, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TimeOffPanel {
  protected readonly draft = inject(ScheduleDraft);
  protected readonly newOff = signal<TimeOff>({ from: '', to: '', note: '' });

  protected add(): void {
    const off = this.newOff();
    if (!off.from) {
      return;
    }
    this.draft.addTimeOff(off);
    this.newOff.set({ from: '', to: '', note: '' });
  }
}
