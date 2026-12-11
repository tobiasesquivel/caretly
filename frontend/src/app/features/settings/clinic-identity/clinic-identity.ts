import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { TranslatePipe } from '../../../core/i18n/translate-pipe';
import { BrandMark } from '../../../ui/brand-mark/brand-mark';
import { Button } from '../../../ui/button/button';
import { Field } from '../../../ui/field/field';
import { Icon } from '../../../ui/icon/icon';
import { ClinicDraft } from '../clinic-draft/clinic-draft';

const SWATCHES = [
  '#0A6CF1',
  '#0EA5E9',
  '#0F766E',
  '#12A150',
  '#7C3AED',
  '#DB2777',
  '#EA580C',
  '#1E293B',
];

@Component({
  selector: 'app-clinic-identity',
  templateUrl: './clinic-identity.html',
  imports: [BrandMark, Button, Field, FormField, Icon, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClinicIdentity {
  protected readonly draft = inject(ClinicDraft);
  protected readonly swatches = SWATCHES;

  protected setColor(color: string): void {
    this.draft.patch({ brandColor: color.toUpperCase() });
  }

  protected async uploadLogo(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (file) await this.draft.uploadLogo(file);
  }
}
