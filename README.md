# Sistema de Gestión de Clínica

Sistema web desarrollado en Angular para la gestión integral de una clínica médica, permitiendo la administración de usuarios, turnos, historias clínicas y generación de informes estadísticos.

## 📋 Descripción de la Clínica

Este sistema permite gestionar una clínica médica con tres tipos de usuarios principales:

- **Pacientes**: Pueden solicitar turnos, ver sus turnos asignados y gestionar su perfil.
- **Especialistas**: Pueden gestionar sus horarios, ver sus turnos, atender pacientes y gestionar historias clínicas.
- **Administradores**: Tienen acceso completo al sistema, pueden gestionar usuarios, ver todos los turnos, generar informes y solicitar turnos en nombre de pacientes.

## 🚀 Acceso al Sistema

### Pantalla de Inicio

Al acceder a la aplicación, se redirige automáticamente a la sección de autenticación (`/auth`).

### Autenticación

La aplicación cuenta con dos pantallas principales de autenticación:

1. **Login** (`/auth/login`):
   - Permite iniciar sesión con email y contraseña
   - Incluye usuarios de acceso rápido para facilitar las pruebas
   - Valida que el email esté confirmado antes de permitir el acceso

2. **Registro** (`/auth/register`):
   - Permite registrarse como **Paciente** o **Especialista**
   - Los pacientes deben proporcionar: datos personales, obra social y 2 imágenes de perfil
   - Los especialistas deben proporcionar: datos personales, especialidades (pueden seleccionar múltiples) y 1 imagen de perfil
   - Incluye validación de reCAPTCHA

### Acceso al Sistema Principal

Una vez autenticado, el usuario es redirigido a `/home`, donde se muestra la pantalla principal con el menú de navegación según su rol.

## 🏠 Pantalla Principal (Home)

La pantalla principal (`/home`) muestra un mensaje de bienvenida y contiene el menú de navegación superior que varía según el tipo de usuario.

### Navegación por Roles

El menú de navegación se adapta automáticamente según el rol del usuario:

#### 🔵 Administrador
- **Usuarios**: Gestión de usuarios del sistema
- **Turnos**: Visualización y gestión de todos los turnos
- **Informes**: Generación de informes estadísticos
- **Solicitar turno**: Solicitar turnos en nombre de pacientes
- **Mi perfil**: Gestión del perfil personal

#### 🟢 Paciente
- **Mis turnos**: Visualización de turnos asignados
- **Solicitar turno**: Solicitar nuevos turnos médicos
- **Mi perfil**: Gestión del perfil personal

#### 🟡 Especialista
- **Mis turnos**: Visualización de turnos asignados
- **Pacientes**: Gestión de pacientes y sus historias clínicas
- **Mis horarios**: Configuración de disponibilidad horaria
- **Mi perfil**: Gestión del perfil personal

## 📱 Secciones del Sistema

### 1. Usuarios (`/home/usuarios`)
**Acceso**: Solo Administradores

Esta sección permite:
- **Lista de usuarios**: Visualizar todos los usuarios registrados (pacientes, especialistas y administradores)
- **Crear usuarios**: 
  - Crear nuevos administradores
  - Crear nuevos pacientes o especialistas
- **Gestionar usuarios**: Ver detalles, habilitar/deshabilitar especialistas

**Contenido**:
- Tabla con todos los usuarios del sistema
- Filtros por tipo de usuario
- Formularios para crear nuevos usuarios
- Acciones para gestionar cada usuario

### 2. Solicitar Turno (`/home/solicitar-turno`)
**Acceso**: Pacientes y Administradores

Proceso paso a paso para solicitar un turno médico:

1. **Selección de Paciente** (solo para administradores):
   - Los administradores pueden seleccionar cualquier paciente
   - Los pacientes ven directamente su perfil

2. **Selección de Especialista**:
   - Lista de especialistas habilitados
   - Visualización de información del especialista

3. **Selección de Especialidad**:
   - Especialidades disponibles del especialista seleccionado
   - Información sobre cada especialidad

4. **Selección de Fecha y Hora**:
   - Calendario con días disponibles
   - Horarios disponibles según la configuración del especialista
   - Visualización de turnos ya ocupados

5. **Confirmación**:
   - Resumen del turno
   - Confirmación y creación del turno

**Contenido**:
- Componentes interactivos para cada paso
- Validaciones en tiempo real
- Confirmación visual del turno creado

### 3. Mis Turnos - Paciente (`/home/mis-turnos-paciente`)
**Acceso**: Solo Pacientes

Permite a los pacientes:
- Ver todos sus turnos (pendientes, aceptados, cancelados, finalizados)
- Ver detalles de cada turno (especialista, especialidad, fecha, hora)
- Cancelar turnos pendientes
- Ver historial de turnos

**Contenido**:
- Lista de turnos con filtros por estado
- Información detallada de cada turno
- Acciones disponibles según el estado del turno

### 4. Mis Turnos - Especialista (`/home/mis-turnos-especialista`)
**Acceso**: Solo Especialistas

Permite a los especialistas:
- Ver todos sus turnos asignados
- Aceptar o rechazar turnos pendientes
- Ver información del paciente
- Finalizar turnos y cargar historia clínica
- Ver historial de turnos

**Contenido**:
- Lista de turnos con filtros
- Información del paciente para cada turno
- Formulario para cargar historia clínica al finalizar
- Acciones de gestión de turnos

### 5. Turnos - Administrador (`/home/turnos-admin`)
**Acceso**: Solo Administradores

Permite a los administradores:
- Ver todos los turnos del sistema
- Filtrar por estado, especialista, paciente, fecha
- Ver detalles completos de cada turno
- Gestionar turnos del sistema

**Contenido**:
- Tabla completa de turnos
- Filtros avanzados
- Información detallada de cada turno
- Estadísticas generales

### 6. Mi Perfil (`/home/mi-perfil`)
**Acceso**: Todos los usuarios autenticados

Permite a cualquier usuario:
- Ver su información personal
- Ver su información específica según su rol:
  - **Pacientes**: Obra social, imágenes de perfil
  - **Especialistas**: Especialidades, estado de habilitación, imagen de perfil
  - **Administradores**: Imagen de perfil
- Actualizar información personal (si está implementado)

**Contenido**:
- Información del usuario
- Información específica del rol
- Imágenes de perfil

### 7. Informes (`/home/informes`)
**Acceso**: Solo Administradores

Sistema de informes estadísticos con los siguientes tipos:

1. **Log de Ingresos**:
   - Registro de todos los ingresos al sistema
   - Información por usuario, día y horario
   - Tabla detallada con IP y timestamps

2. **Turnos por Especialidad**:
   - Gráfico de barras con cantidad de turnos por especialidad
   - Estadísticas visuales

3. **Turnos por Día**:
   - Gráfico de líneas con cantidad de turnos por día
   - Tendencias temporales

4. **Turnos Solicitados por Médico**:
   - Gráfico con cantidad de turnos solicitados por médico
   - Rango de fechas configurable

5. **Turnos Finalizados por Médico**:
   - Gráfico con cantidad de turnos finalizados por médico
   - Rango de fechas configurable

**Contenido**:
- Selector de tipo de informe
- Controles de fecha para informes con rango temporal
- Gráficos interactivos (Chart.js)
- Tablas de datos
- Opción de exportar datos

### 8. Mis Horarios (`/home/mis-horarios`)
**Acceso**: Solo Especialistas

Permite a los especialistas:
- Configurar sus horarios de disponibilidad
- Establecer horarios por día de la semana
- Configurar duración de turnos por especialidad
- Gestionar días no disponibles

**Contenido**:
- Calendario semanal
- Configuración de horarios
- Gestión de disponibilidad
- Configuración de duración de turnos

### 9. Pacientes (`/home/pacientes`)
**Acceso**: Solo Especialistas

Permite a los especialistas:
- Ver lista de pacientes
- Ver historias clínicas de pacientes
- Gestionar información de pacientes
- Ver turnos relacionados con cada paciente

**Contenido**:
- Lista de pacientes
- Visualización de historias clínicas
- Información detallada de cada paciente
- Relación con turnos

## 🔐 Sistema de Autenticación y Seguridad

- **Autenticación**: Implementada con Supabase Auth
- **Confirmación de Email**: Requerida para acceder al sistema
- **Guards de Rutas**: Protección de rutas según el rol del usuario
- **Sesiones**: Gestión automática de sesiones de usuario
- **reCAPTCHA**: Validación en formularios de registro

## 🗂️ Estructura de Datos

### Usuarios
- **Pacientes**: Información personal, obra social, imágenes de perfil
- **Especialistas**: Información personal, especialidades, estado de habilitación, imagen de perfil
- **Administradores**: Información personal, imagen de perfil

### Turnos
- Información del paciente
- Información del especialista
- Especialidad
- Fecha y hora
- Estado (pendiente, aceptado, rechazado, cancelado, finalizado)
- Historia clínica (cuando está finalizado)

### Especialidades
- Nombre de la especialidad
- Relación con especialistas
- Duración de turnos

## 🎨 Características de la Interfaz

- **Diseño Moderno**: Interfaz con gradientes y efectos visuales
- **Responsive**: Adaptable a diferentes tamaños de pantalla
- **Animaciones**: Transiciones suaves entre pantallas
- **Feedback Visual**: Mensajes de confirmación y error
- **Navegación Intuitiva**: Menú contextual según el rol

## 📦 Tecnologías Utilizadas

- **Angular 19**: Framework principal
- **Supabase**: Backend y autenticación
- **Chart.js**: Gráficos para informes
- **Tailwind CSS**: Estilos y diseño
- **TypeScript**: Lenguaje de programación

## 🚦 Flujo de Uso Típico

### Para un Paciente:
1. Registrarse o iniciar sesión
2. Solicitar un turno (seleccionar especialista, especialidad, fecha y hora)
3. Ver sus turnos asignados
4. Asistir al turno
5. Ver historial de turnos

### Para un Especialista:
1. Registrarse (requiere aprobación de administrador)
2. Configurar horarios de disponibilidad
3. Ver turnos asignados
4. Aceptar o rechazar turnos
5. Atender pacientes y cargar historias clínicas
6. Ver pacientes y sus historias clínicas

### Para un Administrador:
1. Iniciar sesión
2. Gestionar usuarios (crear, habilitar especialistas)
3. Ver todos los turnos del sistema
4. Generar informes estadísticos
5. Solicitar turnos en nombre de pacientes

## 📝 Notas Importantes

- Los especialistas recién registrados deben ser **habilitados por un administrador** antes de poder recibir turnos
- Los pacientes deben tener su **email confirmado** antes de poder iniciar sesión
- Los turnos pueden ser cancelados por pacientes o rechazados por especialistas
- Las historias clínicas solo pueden ser cargadas cuando un turno está finalizado
- Los informes requieren configuración específica en Supabase (ver documentación técnica)

---

**Desarrollado con Angular y Supabase**
