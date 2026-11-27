# ARCHITECTURE.md

**Proyecto:** RutaControl  
**Versión:** 1.1  
**Estado:** Arquitectura inicial aprobada para el MVP

## 1. Objetivo

Definir la arquitectura técnica de RutaControl para construir una aplicación móvil mantenible, organizada y preparada para futuras mejoras.

La aplicación utilizará Expo, React Native y TypeScript. Será una aplicación offline-first que almacenará sus datos localmente mediante SQLite.

La arquitectura debe separar navegación, interfaz, lógica de aplicación, reglas de negocio y persistencia de datos.

## 2. Stack tecnológico

| Tecnología | Responsabilidad |
|---|---|
| React Native | Interfaz móvil multiplataforma |
| Expo | Entorno de desarrollo y herramientas |
| TypeScript | Tipado estático |
| Expo Router | Navegación basada en archivos |
| expo-sqlite | Base de datos local |
| React Hook Form | Administración de formularios |
| Zod | Validación de datos |
| Zustand | Estado global, únicamente si es necesario |
| React Native Share API | Compartir información mediante el menú nativo |

Se deben utilizar versiones compatibles con el SDK de Expo instalado. Antes de agregar dependencias, verificar si Expo ofrece una alternativa oficial.

## 3. Principios arquitectónicos

1. **Offline-first:** la aplicación debe funcionar sin conexión a Internet.
2. **Persistencia local:** SQLite será la fuente de verdad de los datos.
3. **Separación de responsabilidades:** cada capa tendrá una función definida.
4. **Navegación desacoplada:** las rutas no contendrán reglas de negocio ni consultas SQL.
5. **Reglas centralizadas:** las validaciones de negocio estarán en la capa de dominio o aplicación.
6. **Integridad de datos:** las operaciones críticas se ejecutarán mediante transacciones SQLite.
7. **Simplicidad:** no incorporar infraestructura o dependencias que no sean necesarias para el MVP.
8. **Compatibilidad Expo:** seguir la documentación correspondiente a la versión instalada.

## 4. Estructura de carpetas

La navegación utiliza Expo Router. Por tanto, todos los archivos que representen rutas o pantallas deben estar dentro de `src/app/`.

```text
RutaControl/
│
├── src/
│   │
│   ├── app/                         # Rutas y navegación Expo Router
│   │   ├── _layout.tsx              # Layout raíz
│   │   ├── index.tsx                # Pantalla inicial
│   │   │
│   │   ├── trips/
│   │   │   ├── _layout.tsx
│   │   │   ├── index.tsx            # Lista de viajes
│   │   │   ├── create.tsx           # Crear viaje
│   │   │   ├── [id].tsx             # Detalle del viaje
│   │   │   └── edit/
│   │   │       └── [id].tsx         # Editar viaje
│   │   │
│   │   ├── reservations/
│   │   │   ├── create.tsx           # Crear reservación
│   │   │   ├── [id].tsx             # Detalle de reservación
│   │   │   └── edit/
│   │   │       └── [id].tsx         # Editar reservación
│   │   │
│   │   ├── history/
│   │   │   └── index.tsx            # Historial de viajes
│   │   │
│   │   └── settings/
│   │       └── index.tsx            # Configuración
│   │
│   ├── components/
│   │   ├── ui/                      # Componentes reutilizables
│   │   ├── layout/                  # Componentes estructurales
│   │   └── feedback/                # Alertas, mensajes y estados
│   │
│   ├── features/
│   │   ├── trips/
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   └── validators/
│   │   │
│   │   ├── reservations/
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   └── validators/
│   │   │
│   │   ├── history/
│   │   │   ├── components/
│   │   │   └── hooks/
│   │   │
│   │   ├── settings/
│   │   │   ├── components/
│   │   │   └── hooks/
│   │   │
│   │   └── sharing/
│   │       └── services/
│   │
│   ├── domain/
│   │   ├── entities/                # Entidades del negocio
│   │   ├── enums/                   # Estados y tipos
│   │   ├── errors/                  # Errores de dominio
│   │   └── services/                # Reglas y cálculos de negocio
│   │
│   ├── application/
│   │   └── use-cases/
│   │       ├── trips/
│   │       ├── reservations/
│   │       ├── history/
│   │       └── settings/
│   │
│   ├── infrastructure/
│   │   └── database/
│   │       ├── connection.ts
│   │       ├── migrations/
│   │       ├── repositories/
│   │       ├── mappers/
│   │       └── maintenance/
│   │
│   ├── hooks/                       # Hooks compartidos
│   ├── store/                       # Estado global, si se requiere
│   ├── theme/                       # Colores, tipografía y estilos
│   ├── utils/                       # Funciones auxiliares
│   └── types/                       # Tipos compartidos
│
├── assets/                          # Imágenes, fuentes e iconos
├── docs/
│   ├── PROJECT_SPEC.md
│   ├── BUSINESS_RULES.md
│   ├── DATABASE_SCHEMA.md
│   └── ARCHITECTURE.md
│
├── AGENTS.md
├── app.json
├── package.json
├── tsconfig.json
└── README.md
```

**Reglas de organización:**

- `src/app/` contiene exclusivamente archivos de rutas, layouts y pantallas de Expo Router.
- No colocar componentes reutilizables, hooks, servicios, consultas SQL ni reglas de negocio dentro de `src/app/`.
- Los componentes específicos de una funcionalidad estarán dentro de `src/features/`.
- Los componentes compartidos estarán en `src/components/`.
- La estructura puede ampliarse cuando exista una necesidad real, sin crear carpetas innecesarias.

## 5. Responsabilidades por capa

### 5.1. Presentación

Ubicación:
- `src/app/`
- `src/components/`
- `src/features/`

Responsabilidades:
- Mostrar pantallas y componentes.
- Capturar información del usuario.
- Administrar formularios y validaciones visuales.
- Invocar casos de uso.
- Presentar resultados y errores.

Las pantallas no deben ejecutar consultas SQL directamente ni implementar reglas críticas de negocio.

### 5.2. Aplicación

Ubicación: `src/application/use-cases/`

Contiene los casos de uso que coordinan las operaciones del sistema.

Casos de uso previstos:

**Viajes**
- CreateTrip
- GetTrips
- GetTripById
- UpdateTrip
- CompleteTrip
- CancelTrip
- UpdateTripCapacity
- ManageRoutePoints

**Reservaciones**
- CreateReservation
- GetReservationsByTrip
- GetReservationById
- UpdateReservation
- CancelReservation
- DeleteReservation

**Historial**
- GetTripHistory
- GetTripHistorySummary

**Configuración**
- GetSettings
- UpdateSettings

Cada caso de uso coordina las validaciones necesarias y utiliza los repositorios correspondientes.

### 5.3. Dominio

Ubicación: `src/domain/`

Contiene las reglas de negocio independientes de React Native, Expo y SQLite.

Entidades principales:
- Trip
- RoutePoint
- Reservation
- Setting

Estados:

- Viaje: SCHEDULED, COMPLETED, CANCELLED.
- Reservación: CONFIRMED, CANCELLED.

Responsabilidades:
- Calcular disponibilidad.
- Validar capacidad.
- Validar ascenso y descenso.
- Validar modificaciones permitidas.
- Calcular importes y resúmenes.
- Aplicar reglas de cancelación y conservación.

La disponibilidad no debe almacenarse como un dato independiente. Se calcula a partir de la capacidad y los asientos de reservaciones confirmadas.

### 5.4. Infraestructura

Ubicación: `src/infrastructure/`

Responsabilidades:
- Abrir y administrar la conexión SQLite.
- Ejecutar migraciones.
- Configurar claves foráneas.
- Implementar repositorios.
- Convertir registros de SQLite a entidades y viceversa.
- Ejecutar mantenimiento y purga de datos antiguos.

La capa de infraestructura implementará los repositorios utilizados por la aplicación.

## 6. Persistencia y base de datos

La base de datos local se implementará mediante `expo-sqlite`.

Archivos principales:

```text
src/infrastructure/database/
├── connection.ts
├── migrations/
│   └── 001_initial_schema.ts
├── repositories/
│   ├── trip.repository.ts
│   ├── route-point.repository.ts
│   ├── reservation.repository.ts
│   └── settings.repository.ts
├── mappers/
└── maintenance/
    └── data-retention.ts
```

Reglas técnicas:

- Activar `PRAGMA foreign_keys = ON`.
- Utilizar `PRAGMA user_version` para controlar migraciones.
- No ejecutar SQL desde pantallas o componentes.
- Utilizar transacciones para operaciones críticas.
- Mantener el esquema definido en `DATABASE_SCHEMA.md`.
- No duplicar datos que puedan calcularse.
- No modificar el esquema sin actualizar primero la documentación y obtener aprobación.

## 7. Repositorios

Los repositorios separan los casos de uso de la implementación de SQLite.

Interfaces previstas:

- TripRepository
- RoutePointRepository
- ReservationRepository
- SettingsRepository

Las interfaces o contratos deben estar disponibles para la capa de aplicación y sus implementaciones concretas deben permanecer en infraestructura.

## 8. Navegación

La navegación se implementará exclusivamente mediante Expo Router.

Reglas:

- Las rutas estarán dentro de `src/app/`.
- Los archivos `_layout.tsx` definirán la estructura de navegación.
- Utilizar rutas dinámicas para identificar viajes y reservaciones.
- Utilizar `Link`, `router` y `useLocalSearchParams` desde `expo-router`.
- Pasar identificadores entre pantallas, no objetos completos de entidades.
- Recuperar los datos mediante los casos de uso correspondientes.

## 9. Compartir información

Se utilizará la API nativa `Share` de React Native.

Funciones previstas:

- Compartir una reservación individual.
- Compartir la lista de reservaciones confirmadas de un viaje.

La aplicación generará el texto y abrirá el menú nativo de compartir. No se integrará la API de WhatsApp ni servicios externos de mensajería.

## 10. Estado de la aplicación

Se priorizará el estado local de React y los mecanismos de Expo Router.

Zustand podrá utilizarse cuando exista una necesidad real de compartir estado entre múltiples pantallas o funcionalidades.

No mantener en el estado global información que pueda consultarse fácilmente desde SQLite.

SQLite será la fuente de verdad de los datos persistentes.

## 11. Validaciones y formularios

- React Hook Form administrará los formularios.
- Zod validará los datos de entrada.
- Las validaciones visuales pueden ejecutarse en formularios.
- Las reglas de negocio deben volver a validarse en los casos de uso o dominio.
- Ninguna validación visual sustituye las restricciones de integridad de SQLite.

## 12. Conservación y mantenimiento de datos

La aplicación conservará un resumen histórico de los viajes.

La purga de información antigua seguirá las reglas de `BUSINESS_RULES.md`:

- Ejecutarse al abrir la aplicación.
- Eliminar información personal de reservaciones después del periodo de retención establecido.
- Conservar el resumen histórico del viaje.
- Ejecutar actualización y eliminación mediante una transacción.
- No eliminar automáticamente los viajes históricos.

La implementación debe ser segura ante ejecuciones repetidas.

## 13. Pruebas

Se priorizarán pruebas para:

**Dominio**
- Disponibilidad.
- Capacidad.
- Ascenso y descenso.
- Estados de viajes y reservaciones.
- Restricciones de edición y cancelación.

**Aplicación**
- Creación de viajes.
- Modificación de viajes.
- Creación y cancelación de reservaciones.
- Eliminación de reservaciones canceladas.
- Generación de historial.

**Persistencia**
- Inicialización de SQLite.
- Migraciones.
- Integridad referencial.
- Transacciones.
- Purga y conservación histórica.

**Interfaz**
- Navegación.
- Formularios.
- Estados vacíos.
- Mensajes de error y confirmación.

## 14. Restricciones del MVP

No implementar sin aprobación:

- Backend o API propia.
- Firebase o servicios remotos.
- Autenticación o cuentas de usuario.
- Sincronización en la nube.
- Aplicación para pasajeros.
- Pagos.
- Asignación de asientos numerados.
- Integración con WhatsApp Business.
- Integración directa con BlaBlaCar.
- Funcionalidades de IA para promoción o generación de imágenes.

## 15. Criterios de implementación

Antes de desarrollar una funcionalidad:

1. Consultar `PROJECT_SPEC.md`.
2. Consultar `BUSINESS_RULES.md`.
3. Consultar `DATABASE_SCHEMA.md` cuando implique datos.
4. Consultar este documento para respetar la arquitectura.
5. Verificar la documentación oficial de Expo correspondiente a la versión instalada.

Al terminar una tarea:

1. Revisar los cambios realizados.
2. Ejecutar lint.
3. Ejecutar comprobación de TypeScript.
4. Ejecutar las pruebas disponibles relacionadas con el cambio.
5. Informar archivos modificados, decisiones tomadas y resultados de validación.

Si existe una contradicción entre documentos, detenerse y solicitar aprobación antes de modificar reglas, esquema o arquitectura.