import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastHost } from './ui/toast-host/toast-host';

@Component({
  selector: 'app-root',
  template: `<router-outlet /><app-toast-host />`,
  imports: [RouterOutlet, ToastHost],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {}
