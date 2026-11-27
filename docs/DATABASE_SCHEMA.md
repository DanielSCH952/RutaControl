

# RutaControl
## DATABASE_SCHEMA.md — Diseño de base de datos

**Versión:** 1.0  
**Estado:** Primera versión aprobada para implementación  
**Motor:** SQLite  
**Fecha:** 27 de noviembre de 2026

---

## 1. Propósito

Este documento define la estructura de la base de datos local de RutaControl.

El diseño está orientado al MVP y busca garantizar:

- Persistencia local.
- Funcionamiento sin conexión.
- Integridad referencial.
- Control correcto de disponibilidad.
- Conservación del historial resumido.
- Eliminación segura de reservaciones antiguas.

La base de datos se implementará mediante `expo-sqlite`.

## 2. Modelo de datos

### 2.1 Entidades principales

| Tabla | Responsabilidad |
|---|---|
| `trips` | Almacenar viajes y su resumen histórico. |
| `route_points` | Almacenar los puntos ordenados de cada ruta. |
| `reservations` | Almacenar reservaciones de pasajeros. |
| `settings` | Almacenar configuraciones generales. |

### 2.2 Relaciones

- Un viaje puede tener muchos puntos de ruta.
- Un viaje puede tener muchas reservaciones.
- Una reservación pertenece a un solo viaje.
- Un punto de ruta pertenece a un solo viaje.
- La configuración general no depende de ningún viaje.

Relaciones:

```text
TRIPS
  |
  |----< ROUTE_POINTS
  |
  |----< RESERVATIONS

SETTINGS
  (Configuración independiente)
```

## 3. Convenciones

### 3.1 Identificadores

Todas las tablas utilizarán identificadores enteros autoincrementales (`INTEGER PRIMARY KEY AUTOINCREMENT`), salvo `settings`, que utilizará una clave de texto.

### 3.2 Fechas

Las fechas se almacenarán como texto en formato:

`YYYY-MM-DD`

Ejemplo:

`2026-11-26`

### 3.3 Horas

Las horas se almacenarán en formato de 24 horas:

`HH:mm`

Ejemplo:

`06:40`

### 3.4 Fechas de registro

Las marcas de tiempo se almacenarán como texto ISO 8601.

Ejemplo:

`2026-11-27T12:30:00.000Z`

### 3.5 Moneda

Los importes monetarios se almacenarán como enteros en centavos para evitar errores de precisión decimal.

Ejemplos:

| Precio | Valor almacenado |
|---|---:|
| $200.00 | 20000 |
| $150.50 | 15050 |
| $75.00 | 7500 |

La interfaz mostrará los importes en pesos mexicanos.

### 3.6 Estados

Los estados se almacenarán como texto utilizando valores definidos y constantes en la aplicación.

---

## 4. Tabla TRIPS

Almacena los datos generales de cada viaje y el resumen que permanecerá disponible después de eliminar las reservaciones antiguas.

### 4.1 Campos

| Campo | Tipo | Restricción | Descripción |
|---|---|---|---|
| `id` | INTEGER | PK, AUTOINCREMENT | Identificador del viaje. |
| `origin` | TEXT | NOT NULL | Origen del viaje. |
| `destination` | TEXT | NOT NULL | Destino del viaje. |
| `travel_date` | TEXT | NOT NULL | Fecha del viaje. |
| `departure_time` | TEXT | NOT NULL | Hora general de salida. |
| `price_per_person` | INTEGER | NOT NULL | Precio por persona en centavos. |
| `capacity` | INTEGER | NOT NULL | Capacidad de pasajeros. |
| `contact_phone_1` | TEXT | NULL | Primer teléfono de contacto. |
| `contact_phone_2` | TEXT | NULL | Segundo teléfono de contacto. |
| `notes` | TEXT | NULL | Observaciones generales. |
| `status` | TEXT | NOT NULL | Estado del viaje. |
| `history_reservation_count` | INTEGER | NOT NULL DEFAULT 0 | Total histórico de reservaciones confirmadas. |
| `history_seat_count` | INTEGER | NOT NULL DEFAULT 0 | Total histórico de asientos confirmados. |
| `history_snapshot_at` | TEXT | NULL | Fecha de creación del resumen histórico. |
| `created_at` | TEXT | NOT NULL | Fecha de creación. |
| `updated_at` | TEXT | NOT NULL | Fecha de última modificación. |

### 4.2 Restricciones

- `capacity` deberá ser mayor que cero.
- `price_per_person` deberá ser mayor o igual a cero.
- `history_reservation_count` deberá ser mayor o igual a cero.
- `history_seat_count` deberá ser mayor o igual a cero.
- `status` solamente aceptará `SCHEDULED`, `COMPLETED` o `CANCELLED`.

### 4.3 SQL

```sql
CREATE TABLE IF NOT EXISTS trips (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    origin TEXT NOT NULL,
    destination TEXT NOT NULL,

    travel_date TEXT NOT NULL,
    departure_time TEXT NOT NULL,

    price_per_person INTEGER NOT NULL
        CHECK (price_per_person >= 0),

    capacity INTEGER NOT NULL
        CHECK (capacity > 0),

    contact_phone_1 TEXT,
    contact_phone_2 TEXT,
    notes TEXT,

    status TEXT NOT NULL DEFAULT 'SCHEDULED'
        CHECK (
            status IN (
                'SCHEDULED',
                'COMPLETED',
                'CANCELLED'
            )
        ),

    history_reservation_count INTEGER NOT NULL DEFAULT 0
        CHECK (history_reservation_count >= 0),

    history_seat_count INTEGER NOT NULL DEFAULT 0
        CHECK (history_seat_count >= 0),

    history_snapshot_at TEXT,

    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);
```

---

## 5. Tabla ROUTE_POINTS

Almacena los puntos que conforman el recorrido de cada viaje.

### 5.1 Campos

| Campo | Tipo | Restricción | Descripción |
|---|---|---|---|
| `id` | INTEGER | PK, AUTOINCREMENT | Identificador del punto. |
| `trip_id` | INTEGER | FK, NOT NULL | Viaje al que pertenece. |
| `name` | TEXT | NOT NULL | Nombre del punto. |
| `reference` | TEXT | NOT NULL | Dirección o referencia. |
| `estimated_time` | TEXT | NOT NULL | Hora estimada de paso. |
| `position` | INTEGER | NOT NULL | Orden dentro de la ruta. |
| `point_type` | TEXT | NOT NULL | ORIGIN, INTERMEDIATE o DESTINATION. |
| `created_at` | TEXT | NOT NULL | Fecha de creación. |

### 5.2 Restricciones

- Cada punto deberá pertenecer a un viaje existente.
- El orden de los puntos deberá ser único dentro de cada viaje.
- Cada viaje tendrá un punto de origen y uno de destino.
- El primer punto deberá ser de tipo `ORIGIN`.
- El último punto deberá ser de tipo `DESTINATION`.
- Los puntos intermedios deberán tener tipo `INTERMEDIATE`.

La validación de que exista exactamente un origen y un destino, y que ocupen las posiciones correctas, se realizará desde la lógica de negocio al guardar la ruta.

### 5.3 SQL

```sql
CREATE TABLE IF NOT EXISTS route_points (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    trip_id INTEGER NOT NULL,

    name TEXT NOT NULL,
    reference TEXT NOT NULL,

    estimated_time TEXT NOT NULL,

    position INTEGER NOT NULL,

    point_type TEXT NOT NULL
        CHECK (
            point_type IN (
                'ORIGIN',
                'INTERMEDIATE',
                'DESTINATION'
            )
        ),

    created_at TEXT NOT NULL,

    FOREIGN KEY (trip_id)
        REFERENCES trips(id)
        ON DELETE CASCADE,

    UNIQUE (trip_id, position)
);
```

---

## 6. Tabla RESERVATIONS

Almacena las reservaciones asociadas a cada viaje.

Los pasajeros no tendrán una tabla independiente porque no se requiere administrar perfiles reutilizables.

### 6.1 Campos

| Campo | Tipo | Restricción | Descripción |
|---|---|---|---|
| `id` | INTEGER | PK, AUTOINCREMENT | Identificador de la reservación. |
| `trip_id` | INTEGER | FK, NOT NULL | Viaje asociado. |
| `passenger_name` | TEXT | NOT NULL | Nombre del pasajero. |
| `passenger_phone` | TEXT | NULL | Teléfono del pasajero. |
| `boarding_point_id` | INTEGER | FK, NULL | Punto oficial de ascenso, si aplica. |
| `boarding_custom` | TEXT | NULL | Ubicación personalizada de ascenso. |
| `dropoff_point_id` | INTEGER | FK, NULL | Punto oficial de descenso, si aplica. |
| `dropoff_custom` | TEXT | NULL | Ubicación personalizada de descenso. |
| `boarding_time` | TEXT | NOT NULL | Hora de abordaje. |
| `seat_count` | INTEGER | NOT NULL | Cantidad de asientos. |
| `price_per_person` | INTEGER | NOT NULL | Precio acordado por persona en centavos. |
| `status` | TEXT | NOT NULL | Estado de reservación. |
| `notes` | TEXT | NULL | Observaciones. |
| `created_at` | TEXT | NOT NULL | Fecha de creación. |
| `updated_at` | TEXT | NOT NULL | Fecha de modificación. |

### 6.2 Ubicaciones oficiales y personalizadas

Para representar los lugares de ascenso y descenso se utilizarán dos campos por cada ubicación.

Ascenso:
- `boarding_point_id`: identificador de un punto oficial.
- `boarding_custom`: texto de una ubicación personalizada.

Descenso:
- `dropoff_point_id`: identificador de un punto oficial.
- `dropoff_custom`: texto de una ubicación personalizada.

Para cada ubicación deberá existir exactamente una alternativa válida: punto oficial o texto personalizado.

No deberán estar ambos campos vacíos ni ambos llenos.

Los puntos oficiales deberán pertenecer al mismo viaje de la reservación.

La hora de abordaje se almacenará directamente en la reservación para poder compartirla fácilmente y conservar el dato acordado.

### 6.3 Restricciones

- `seat_count` deberá ser mayor que cero.
- `price_per_person` deberá ser mayor o igual a cero.
- `status` solamente aceptará `CONFIRMED` o `CANCELLED`.
- El viaje asociado deberá existir.
- Las referencias a puntos oficiales deberán corresponder al mismo viaje.
- La lógica de negocio deberá validar que el ascenso ocurra antes del descenso cuando ambos sean puntos oficiales.

### 6.4 SQL

```sql
CREATE TABLE IF NOT EXISTS reservations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    trip_id INTEGER NOT NULL,

    passenger_name TEXT NOT NULL,
    passenger_phone TEXT,

    boarding_point_id INTEGER,
    boarding_custom TEXT,

    dropoff_point_id INTEGER,
    dropoff_custom TEXT,

    boarding_time TEXT NOT NULL,

    seat_count INTEGER NOT NULL
        CHECK (seat_count > 0),

    price_per_person INTEGER NOT NULL
        CHECK (price_per_person >= 0),

    status TEXT NOT NULL DEFAULT 'CONFIRMED'
        CHECK (
            status IN (
                'CONFIRMED',
                'CANCELLED'
            )
        ),

    notes TEXT,

    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,

    FOREIGN KEY (trip_id)
        REFERENCES trips(id)
        ON DELETE CASCADE,

    FOREIGN KEY (boarding_point_id)
        REFERENCES route_points(id)
        ON DELETE RESTRICT,

    FOREIGN KEY (dropoff_point_id)
        REFERENCES route_points(id)
        ON DELETE RESTRICT,

    CHECK (
        (boarding_point_id IS NOT NULL AND boarding_custom IS NULL)
        OR
        (boarding_point_id IS NULL AND boarding_custom IS NOT NULL
            AND length(trim(boarding_custom)) > 0)
    ),

    CHECK (
        (dropoff_point_id IS NOT NULL AND dropoff_custom IS NULL)
        OR
        (dropoff_point_id IS NULL AND dropoff_custom IS NOT NULL
            AND length(trim(dropoff_custom)) > 0)
    )
);
```

La pertenencia de los puntos oficiales al mismo viaje deberá validarse en la lógica de negocio antes de insertar o modificar una reservación.

---

## 7. Tabla SETTINGS

Almacena la configuración general de la aplicación.

Se utilizará una estructura clave-valor para permitir agregar nuevas opciones sin modificar constantemente el esquema.

### 7.1 Campos

| Campo | Tipo | Restricción | Descripción |
|---|---|---|---|
| `key` | TEXT | PK | Nombre de la configuración. |
| `value` | TEXT | NOT NULL | Valor almacenado. |
| `updated_at` | TEXT | NOT NULL | Fecha de modificación. |

### 7.2 Configuraciones iniciales

| Clave | Valor inicial | Descripción |
|---|---|---|
| `default_capacity` | `15` | Capacidad predeterminada. |
| `default_contact_phone_1` | `2311464675` | Primer teléfono predeterminado. |
| `default_contact_phone_2` | `2311464234` | Segundo teléfono predeterminado. |

Los teléfonos anteriores son valores iniciales de referencia para la configuración. La administradora podrá modificarlos desde la aplicación.

### 7.3 SQL

```sql
CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL
);
```

---

## 8. Índices

Se crearán índices para mejorar las consultas frecuentes.

```sql
CREATE INDEX IF NOT EXISTS idx_trips_travel_date
ON trips(travel_date);

CREATE INDEX IF NOT EXISTS idx_trips_status
ON trips(status);

CREATE INDEX IF NOT EXISTS idx_route_points_trip_position
ON route_points(trip_id, position);

CREATE INDEX IF NOT EXISTS idx_reservations_trip_status
ON reservations(trip_id, status);

CREATE INDEX IF NOT EXISTS idx_reservations_trip_id
ON reservations(trip_id);
```

---

## 9. Consultas principales

### 9.1 Obtener asientos confirmados de un viaje

```sql
SELECT COALESCE(SUM(seat_count), 0) AS occupied_seats
FROM reservations
WHERE trip_id = ?
  AND status = 'CONFIRMED';
```

### 9.2 Obtener disponibilidad

La disponibilidad se calculará utilizando la capacidad del viaje y los asientos confirmados.

```sql
SELECT
    t.capacity,
    COALESCE(
        SUM(
            CASE
                WHEN r.status = 'CONFIRMED'
                THEN r.seat_count
                ELSE 0
            END
        ),
        0
    ) AS occupied_seats,

    t.capacity - COALESCE(
        SUM(
            CASE
                WHEN r.status = 'CONFIRMED'
                THEN r.seat_count
                ELSE 0
            END
        ),
        0
    ) AS available_seats

FROM trips t

LEFT JOIN reservations r
    ON r.trip_id = t.id

WHERE t.id = ?

GROUP BY t.id;
```

### 9.3 Obtener reservaciones activas

```sql
SELECT *
FROM reservations
WHERE trip_id = ?
  AND status = 'CONFIRMED'
ORDER BY boarding_time ASC, id ASC;
```

### 9.4 Obtener puntos de ruta ordenados

```sql
SELECT *
FROM route_points
WHERE trip_id = ?
ORDER BY position ASC;
```

### 9.5 Obtener próximos viajes

```sql
SELECT *
FROM trips
WHERE status = 'SCHEDULED'
  AND travel_date >= ?
ORDER BY travel_date ASC, departure_time ASC;
```

### 9.6 Obtener historial

```sql
SELECT *
FROM trips
WHERE status IN ('COMPLETED', 'CANCELLED')
ORDER BY travel_date DESC;
```

---

## 10. Operaciones transaccionales obligatorias

Las siguientes operaciones deberán ejecutarse dentro de transacciones SQLite.

### 10.1 Crear reservación

1. Iniciar transacción.
2. Consultar la capacidad del viaje.
3. Calcular los asientos confirmados actuales.
4. Validar la disponibilidad.
5. Validar los puntos de ascenso y descenso.
6. Insertar la reservación como `CONFIRMED`.
7. Confirmar la transacción.

Si alguna validación falla, se deberá revertir la transacción.

### 10.2 Modificar reservación

1. Iniciar transacción.
2. Consultar la reservación actual.
3. Calcular los asientos confirmados del viaje.
4. Restar la cantidad anterior si la reservación está confirmada.
5. Sumar la cantidad nueva si continuará confirmada.
6. Validar la capacidad.
7. Actualizar la reservación.
8. Confirmar la transacción.

### 10.3 Cancelar reservación

1. Iniciar transacción.
2. Actualizar el estado a `CANCELLED`.
3. Confirmar la transacción.

El cálculo de disponibilidad excluirá automáticamente la reservación cancelada.

### 10.4 Modificar capacidad

1. Iniciar transacción.
2. Consultar los asientos confirmados.
3. Validar que la nueva capacidad no sea inferior a los asientos ocupados.
4. Actualizar la capacidad.
5. Confirmar la transacción.

### 10.5 Purgar reservaciones antiguas

La purga deberá ejecutarse de forma segura.

Para cada viaje cuyo periodo de retención haya vencido:

1. Iniciar transacción.
2. Obtener el número de reservaciones confirmadas.
3. Obtener la suma de asientos confirmados.
4. Guardar los valores en `history_reservation_count` y `history_seat_count`.
5. Guardar `history_snapshot_at`.
6. Eliminar las reservaciones del viaje.
7. Confirmar la transacción.

Si ocurre un error, se revertirá toda la operación.

La fecha de vencimiento se calculará usando la fecha del viaje más 14 días calendario. La comparación deberá realizarse de forma consistente utilizando fechas ISO `YYYY-MM-DD`.

La tarea se ejecutará al iniciar la aplicación y podrá repetirse de forma segura.

---

## 11. Política de eliminación

### 11.1 Eliminación de reservaciones

Las reservaciones podrán eliminarse definitivamente mediante:
- Acción manual de la administradora.
- Purga automática por antigüedad.

### 11.2 Eliminación de viajes

No se eliminarán viajes automáticamente por antigüedad.

Los viajes permanecerán como historial.

La eliminación manual de viajes no será una operación ordinaria del MVP. Si se implementa, deberá impedirse cuando existan reservaciones relacionadas que deban conservarse.

### 11.3 Integridad referencial

Se habilitarán las claves foráneas de SQLite en cada conexión.

```sql
PRAGMA foreign_keys = ON;
```

La eliminación de un viaje no deberá provocar pérdidas accidentales de información.

---

## 12. Inicialización de la base de datos

Al iniciar la aplicación:

1. Abrir o crear la base de datos SQLite.
2. Activar las claves foráneas.
3. Crear las tablas si no existen.
4. Crear los índices.
5. Insertar la configuración inicial cuando todavía no exista.
6. Ejecutar la tarea de purga de reservaciones antiguas.
7. Continuar con la carga de la interfaz.

La inicialización deberá ser segura para ejecutarse en cada apertura de la aplicación.

Los valores de configuración existentes nunca deberán sobrescribirse con los valores predeterminados.

---

## 13. Versionado del esquema

La base de datos utilizará `PRAGMA user_version` para controlar las versiones del esquema.

Versión inicial:

`user_version = 1`

Cuando se agreguen o modifiquen tablas o campos en versiones futuras, deberán implementarse migraciones incrementales.

No se deberá eliminar y recrear la base de datos para actualizar el esquema, ya que esto provocaría pérdida de información.

---

## 14. Consideraciones para la implementación

- Utilizar consultas parametrizadas para evitar inyección SQL.
- No construir consultas concatenando datos proporcionados por el usuario.
- Centralizar las consultas en una capa de repositorios.
- Centralizar los cálculos de disponibilidad en la lógica de negocio.
- Utilizar transacciones para operaciones críticas.
- Mantener los importes monetarios como enteros en centavos.
- Mantener las fechas en formato ISO.
- No almacenar datos de pasajeros en una tabla independiente.
- No agregar sincronización ni servicios remotos en el MVP.

---

## 15. Criterios de aceptación de la base de datos

La base de datos se considerará correctamente implementada cuando:

1. Se creen correctamente las cuatro tablas principales.
2. Se puedan registrar y consultar viajes.
3. Se puedan registrar puntos de ruta asociados a un viaje.
4. Se puedan registrar reservaciones asociadas a un viaje.
5. Se respete la integridad de las relaciones.
6. Se calcule correctamente la disponibilidad.
7. No se permita exceder la capacidad mediante operaciones concurrentes o transaccionales.
8. Se puedan cancelar y eliminar reservaciones.
9. Se conserve el resumen histórico antes de la purga.
10. Se eliminen reservaciones vencidas sin eliminar los viajes.
11. La configuración inicial se inserte únicamente cuando corresponda.
12. Los datos permanezcan después de cerrar y volver a abrir la aplicación.

**Fin del documento.**
