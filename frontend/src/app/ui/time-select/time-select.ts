import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';

@Component({
  selector: 'app-time-select',
  template: `
    <select
      class="input tabular h-10 w-[5.75rem] bg-surface pr-8"
      [value]="value()"
      [disabled]="disabled()"
      [attr.aria-label]="label() || null"
      (change)="value.set($any($event.target).value)"
    >
      @for (time of options(); track time) {
        <option [value]="time" [selected]="time === value()">{{ time }}</option>
      }
    </select>
  `,
  host: { class: 'inline-flex' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TimeSelect {
  readonly value = model('09:00');
  readonly min = input('00:00');
  readonly max = input('23:45');
  readonly step = input(15);
  readonly disabled = input(false);
  readonly label = input('');

  protected readonly options = computed(() => {
    const toMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
    const list: string[] = [];
    for (
      let m = toMinutes(this.min());
      m <= Math.min(toMinutes(this.max()), 23 * 60 + 59);
      m += this.step()
    ) {
      list.push(
        `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`,
      );
    }
    if (!list.includes(this.value())) {
      list.push(this.value());
      list.sort();
    }
    return list;
  });
}
