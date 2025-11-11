import { Component, Input, ViewChild } from '@angular/core';
import { ControlContainer, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgClass } from '@angular/common';

@Component({
  selector: 'app-input-form',
  imports: [ReactiveFormsModule, NgClass],
  templateUrl: './input-form.component.html',
  styleUrl: './input-form.component.css'
})
export class InputFormComponent {

  @Input() textoLabel: string = "";
  @Input() name: string = "";
  @Input() placeholder: string = "";
  @Input() valorInput: string = "";
  @Input() type: string = "text";
  @Input() required: boolean = false;
  @Input() clases: string = "";

  public constructor(public controlContainer: ControlContainer) {
  }

  public get mostrarErrores(): boolean {
    const control = this.control;
    return control.invalid && (control.touched || control.dirty);

  }

  public tieneError(error: string) {
    return this.control.hasError(error);
  }

  public get control() {
    const c = this.parentForm.get(this.name);
    if (!c) {
      throw new Error(`No se encontro el control con nombre "${this.name}"`);
    }
    return c;
  }

  public get parentForm(): FormGroup {
    return this.controlContainer.control as FormGroup;
  }


  public get esRequired() {
    const formPadre: FormGroup = this.parentForm;
    return formPadre.get(this.name)!.hasValidator(Validators.required);
  }

}
