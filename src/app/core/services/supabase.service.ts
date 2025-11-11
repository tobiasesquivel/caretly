import { Injectable } from '@angular/core';
import {
  AuthSession,
  createClient,
  SupabaseClient,
  User,
} from '@supabase/supabase-js';
import { environment } from '../../../environments/environment.development';
import { AuthService } from './auth.service';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class SupabaseService {
  private supabase: SupabaseClient;
  private sesionSubject = new BehaviorSubject<AuthSession | null>(null);
  sesion$ = this.sesionSubject.asObservable();
  private nombreBucket: string = 'imagenes';
  private rol: string = '';
  constructor(private authService: AuthService) {
    this.supabase = createClient(
      environment.supabaseUrl,
      environment.supabaseKey
    );
    this.initAuthListener();
  }


  private async initAuthListener() {
    // Restaurar sesión inicial
    const { data } = await this.supabase.auth.getSession();
    this.sesionSubject.next(data.session);

    // Escuchar cambios en tiempo real (login / logout)
    this.supabase.auth.onAuthStateChange((_event, session) => {
      this.sesionSubject.next(session);
    });
  }

  public getClient(): SupabaseClient {
    return this.supabase;
  }

  public get session(): AuthSession | null {
    return this.sesionSubject.value;
  }

  // 🔹 Iniciar sesión
  public async logIn(email: string, password: string): Promise<User> {
    const { data, error } = await this.supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
    this.sesionSubject.next(data.session);
    return data.user;
  }

  
  public getSesion(): AuthSession | null {
    return this.sesionSubject.value;
  }

  public async subirImagenes(
    imagenes: File[],
    pathCarpeta: string
  ): Promise<({ id: string; path: string; fullPath: string } | null)[]> {
    const dataArray: ({ id: string; path: string; fullPath: string } | null)[] =
      [];
    for (const imagen of imagenes) {
      const data = await this.subirImagen(imagen, pathCarpeta);
      dataArray.push(data);
    }

    return dataArray;
  }

  public async subirImagen(
    imagen: File,
    pathCarpeta: string
  ): Promise<{ id: string; path: string; fullPath: string } | null> {
    const extension = imagen.name.split('.')[1].toLocaleLowerCase();
    const timestamp = Date.now().toString(36);
    const randomNumber = Math.random().toString(36).slice(2, 6);

    const nombreImagen: string = `${timestamp}${randomNumber}.${extension}`;

    const { data, error } = await this.supabase.storage
      .from(this.nombreBucket)
      .upload(`${pathCarpeta}/${nombreImagen}`, imagen);

    if (error) throw new Error(error.message);

    return data;
  }
  generateRandomName = (extension = '') => { };

  public async logOut() {
    await this.supabase.auth.signOut();
    this.sesionSubject.next(null);
  }

  public async obtenerImagen(fullPath: string): Promise<File | null> {
    try {
      const cliente: SupabaseClient = this.getClient();
      const { data, error } = await cliente.storage.from("imagenes").download(fullPath);
      if (error) throw new Error(error.message);
      return new File([data], fullPath, { type: 'image/jpeg' });
    } catch (e) {
      console.error("Error obteniendo imagen por path:", e);
      return null;
    }
  }

  public obtenerUrlPublicaImagen(fullPath: string): string {
    const cliente: SupabaseClient = this.getClient();
    const { data } = cliente.storage.from(this.nombreBucket).getPublicUrl(fullPath);
    return data.publicUrl;
  }
}
