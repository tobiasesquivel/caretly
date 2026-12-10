import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { Icon } from '../../../ui/icon/icon';
import { ScheduleDraft } from '../schedule-draft/schedule-draft';

@Component({
  selector: 'app-offerings-panel',
  templateUrl: './offerings-panel.html',
  imports: [Icon, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OfferingsPanel {
  protected readonly draft = inject(ScheduleDraft);
}
