import { Directive, ElementRef, EventEmitter, HostListener, Output } from '@angular/core';

@Directive({
  selector: '[appClickOutside]',
  standalone: true
})
export class ClickOutsideDirective {
  @Output() clickOutside = new EventEmitter<void>();

  constructor(private elementRef: ElementRef) {}

  @HostListener('click', ['$event'])
  public onClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    const clickedElement = this.elementRef.nativeElement;
    
    // Verificar si el click fue en el overlay mismo (no en el contenido del modal)
    // Buscar el contenido del modal dentro del overlay
    const modalContent = clickedElement.querySelector('.bg-white, [class*="rounded-lg"]');
    
    // Si el click fue en el overlay pero NO en el contenido del modal, emitir
    if (clickedElement.contains(target)) {
      if (!modalContent || !modalContent.contains(target)) {
        this.clickOutside.emit();
      }
    }
  }
}

