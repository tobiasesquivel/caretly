import { Directive, Input, OnChanges, SimpleChanges, HostBinding, ElementRef, Renderer2 } from '@angular/core';

@Directive({
  selector: '[appDisableIfEmpty]',
  standalone: true
})
export class DisableIfEmptyDirective implements OnChanges {
  @Input() appDisableIfEmpty: string | null | undefined = '';
  @Input() checkTrim: boolean = true;

  @HostBinding('disabled') isDisabled: boolean = false;

  constructor(
    private elementRef: ElementRef,
    private renderer: Renderer2
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['appDisableIfEmpty']) {
      this.updateDisabledState();
    }
  }

  private updateDisabledState(): void {
    if (this.checkTrim) {
      this.isDisabled = !this.appDisableIfEmpty || this.appDisableIfEmpty.trim() === '';
    } else {
      this.isDisabled = !this.appDisableIfEmpty;
    }

    // Aplicar clases CSS para el estado disabled
    const element = this.elementRef.nativeElement;
    if (this.isDisabled) {
      this.renderer.addClass(element, 'opacity-50');
      this.renderer.addClass(element, 'cursor-not-allowed');
    } else {
      this.renderer.removeClass(element, 'opacity-50');
      this.renderer.removeClass(element, 'cursor-not-allowed');
    }
  }
}

