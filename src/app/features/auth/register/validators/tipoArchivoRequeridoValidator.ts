import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export function tipoArchivoRequeridoValidator(
  extensionesPermitidas: string[]
): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const archivo: File | null = control.value;

    if(archivo){
      const nombreArchivo:string = archivo.name;
      const extension = nombreArchivo.split(".")[1].toLocaleLowerCase();
      
      if(!extensionesPermitidas.includes(extension)) return { descripcion: `La extension del archivo es: ${extension}, requiere: ${extensionesPermitidas.join(" o ")}`}
    }
    
    return null;
  };
}
