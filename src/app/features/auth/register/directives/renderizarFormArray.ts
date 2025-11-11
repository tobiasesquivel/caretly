import { formatCurrency } from '@angular/common';
import { Directive, Input, TemplateRef, ViewContainerRef } from '@angular/core';
import { FormArray } from '@angular/forms';

interface RenderizarFormArrayContext<T = any> {
  $implicit: any;
  index: number;
}

@Directive({
  selector: '[renderizarFormArray]',
  standalone: true,
})
export class RenderizarFormArray {
  constructor(
    private template: TemplateRef<RenderizarFormArrayContext>,
    private viewContainer: ViewContainerRef
  ) {}
  @Input() set renderizarFormArray(formArray: FormArray) {
    this.viewContainer.clear();
    this.render(formArray);
    formArray.valueChanges.subscribe(() => {
      this.viewContainer.clear();
      this.render(formArray);
    });
  }

  private render(formArray: FormArray) {
    for (let i = 0; i < formArray.length; i++) {
      let valorControl = formArray.at(i).value as String;
      valorControl =
        valorControl.charAt(0).toUpperCase() + valorControl.slice(1);
      this.viewContainer.createEmbeddedView(this.template, {
        $implicit: valorControl,
        index: i,
      });
    }
  }
}
