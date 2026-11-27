

# RutaControl
## Especificación de requisitos de software (PROJECT_SPEC.md)

**Versión:** 1.0  
**Estado:** Borrador para revisión  
**Fecha:** 25 de noviembre de 2026  
**Plataforma:** Aplicación móvil Android/iOS  
**Tecnologías previstas:** React Native, Expo y TypeScript

---

## 1. Introducción

### 1.1 Propósito

RutaControl es una aplicación móvil diseñada para facilitar la administración de viajes compartidos realizados en una combi.

Su propósito es centralizar el registro de viajes, la administración de reservaciones, el control de disponibilidad de asientos y la generación de información para compartir con los pasajeros mediante WhatsApp.

La aplicación busca sustituir los controles manuales que actualmente se realizan mediante conversaciones y anotaciones, reduciendo errores y facilitando la consulta de información.

Este documento define los requisitos funcionales y no funcionales que deberán cumplirse durante el desarrollo del producto.

### 1.2 Descripción general

RutaControl será utilizada principalmente por una sola persona: la administradora de los viajes.

La administradora podrá registrar un viaje, definir su ruta y horarios, registrar reservaciones y consultar cuántos lugares siguen disponibles.

Los pasajeros no necesitarán instalar la aplicación ni crear una cuenta. La comunicación con ellos continuará realizándose mediante WhatsApp y otros medios externos.

BlaBlaCar continuará utilizándose como herramienta complementaria. RutaControl no sustituirá ni se integrará con BlaBlaCar durante el MVP.

### 1.3 Objetivos del proyecto

- Centralizar la información de los viajes.
- Registrar y consultar reservaciones de manera sencilla.
- Calcular automáticamente la disponibilidad de asientos.
- Evitar reservaciones que excedan la capacidad del vehículo.
- Facilitar el envío de información individual y grupal por WhatsApp.
- Mantener un historial resumido de viajes anteriores.
- Permitir el funcionamiento sin conexión a internet.

---

## 2. Alcance del proyecto

### 2.1 Funcionalidades incluidas en el MVP

El producto inicial incluirá:

1. Registro, consulta, edición y cancelación de viajes.
2. Administración de puntos de ruta y horarios estimados.
3. Registro, consulta, edición y cancelación de reservaciones.
4. Control automático de disponibilidad.
5. Validación de capacidad del vehículo.
6. Compartir reservaciones individuales mediante texto.
7. Compartir la lista de reservaciones activas de un viaje.
8. Consulta del historial de viajes.
9. Configuración de capacidad predeterminada y teléfonos de contacto.
10. Eliminación automática de reservaciones antiguas y conservación del resumen histórico de los viajes.
11. Funcionamiento local sin conexión a internet.

### 2.2 Funcionalidades fuera del MVP

Las siguientes funcionalidades no serán implementadas inicialmente:

- Integración con la API de WhatsApp.
- Integración automática con BlaBlaCar.
- Aplicación o portal para pasajeros.
- Registro de múltiples administradores.
- Sincronización entre varios dispositivos.
- Backend o servidor remoto.
- Control de pagos y adeudos.
- Asignación de números de asiento.
- Generación automática de imágenes promocionales.
- Inteligencia artificial integrada en la aplicación.
- Notificaciones automáticas a pasajeros.

La arquitectura deberá permitir incorporar funcionalidades futuras sin tener que reconstruir completamente el sistema.

---

## 3. Usuarios y actores

### 3.1 Administradora

Es la usuaria principal y única responsable de operar la aplicación.

Podrá:

- Crear y administrar viajes.
- Registrar reservaciones.
- Consultar disponibilidad.
- Modificar o cancelar reservaciones.
- Compartir información.
- Consultar el historial.
- Modificar configuraciones generales.

### 3.2 Pasajeros

Son actores externos que no interactúan directamente con la aplicación.

La administradora registra sus reservaciones y comparte con ellos la información correspondiente.

No tendrán cuentas ni permisos dentro de RutaControl.

---

## 4. Conceptos principales del sistema

### 4.1 Viaje

Representa un recorrido programado para una fecha determinada.

Cada viaje tendrá:

- Una fecha.
- Una hora general de salida.
- Un origen.
- Un destino.
- Un precio único por persona.
- Una capacidad de pasajeros.
- Una secuencia ordenada de puntos de ruta.
- Horarios estimados de paso.
- Teléfonos de contacto.
- Observaciones.
- Un estado.

Un viaje tendrá una sola salida general. Los horarios de los puntos intermedios representan horas estimadas de paso, no salidas independientes.

### 4.2 Punto de ruta

Es una ubicación que forma parte del recorrido oficial del viaje.

Cada punto tendrá:

- Nombre.
- Dirección o referencia.
- Hora estimada de paso.
- Orden dentro de la ruta.
- Tipo: origen, intermedio o destino.

Los puntos deberán conservar su orden dentro del recorrido.

### 4.3 Reservación

Representa el registro de uno o varios asientos solicitados por un pasajero para un viaje.

Cada reservación tendrá:

- Nombre del pasajero.
- Teléfono opcional.
- Lugar de ascenso.
- Lugar de descenso.
- Hora de abordaje.
- Cantidad de asientos.
- Precio acordado por persona.
- Observaciones.
- Estado.

Las reservaciones se asociarán directamente con un viaje.

No existirá un catálogo independiente de pasajeros reutilizables en el MVP.

### 4.4 Lugares personalizados

Una reservación podrá utilizar puntos oficiales de la ruta o ubicaciones personalizadas.

Una ubicación personalizada será un texto introducido por la administradora.

Estas ubicaciones no se agregarán automáticamente a la ruta oficial. La administradora deberá validar que el lugar sea aceptable antes de guardar la reservación.

### 4.5 Disponibilidad

La disponibilidad representa la cantidad de asientos libres en un viaje.

Se calculará mediante:

**Asientos disponibles = Capacidad del viaje − Asientos de reservaciones confirmadas**

Las reservaciones canceladas no ocuparán asientos.

---

## 5. Requisitos funcionales

### 5.1 Gestión de viajes

**RF-001. Crear viaje**

El sistema deberá permitir registrar un nuevo viaje.

La información requerida incluirá:

- Origen.
- Destino.
- Fecha.
- Hora general de salida.
- Precio por persona.
- Capacidad del vehículo.
- Puntos de ruta.
- Horarios estimados de paso.

Los teléfonos de contacto y las observaciones podrán ser opcionales.

**Criterio de aceptación:** La administradora podrá guardar un viaje válido y consultarlo posteriormente desde el listado de viajes.

**RF-002. Consultar viajes**

El sistema deberá mostrar los viajes registrados, permitiendo identificar los próximos viajes y consultar los anteriores.

**Criterio de aceptación:** La administradora podrá visualizar un listado de viajes con su fecha, origen, destino, estado y disponibilidad cuando corresponda.

**RF-003. Consultar detalle del viaje**

El sistema deberá mostrar toda la información de un viaje, incluyendo su ruta, horarios, capacidad, reservaciones y disponibilidad.

**Criterio de aceptación:** Al seleccionar un viaje, la administradora podrá consultar sus datos completos y acceder a sus reservaciones.

**RF-004. Editar viaje**

El sistema deberá permitir modificar los datos de un viaje.

Cuando existan reservaciones activas, determinados campos podrán quedar bloqueados para evitar inconsistencias.

**Criterio de aceptación:** El sistema deberá validar las modificaciones y evitar cambios que invaliden las reservaciones existentes.

**RF-005. Cancelar viaje**

El sistema deberá permitir cancelar un viaje cuando cumpla las condiciones de negocio establecidas.

**Criterio de aceptación:** El sistema deberá impedir la cancelación cuando existan reservaciones que deban resolverse previamente y deberá solicitar confirmación antes de cancelar.

**RF-006. Administrar puntos de ruta**

El sistema deberá permitir agregar, editar, eliminar y reordenar puntos de ruta.

Cada punto deberá contar con un nombre, una referencia y una hora estimada de paso.

**Criterio de aceptación:** La ruta deberá mostrarse en el orden definido por la administradora.

### 5.2 Gestión de reservaciones

**RF-007. Registrar reservación**

El sistema deberá permitir registrar una reservación asociada a un viaje.

La administradora deberá ingresar el nombre del pasajero, lugar de ascenso, lugar de descenso y cantidad de asientos.

El teléfono será opcional.

**Criterio de aceptación:** Al guardar una reservación válida, esta quedará confirmada automáticamente y ocupará los asientos correspondientes.

**RF-008. Consultar reservaciones**

El sistema deberá mostrar las reservaciones asociadas a un viaje.

La información deberá incluir nombre, cantidad de asientos, lugar de ascenso, lugar de descenso, precio y estado.

**Criterio de aceptación:** La administradora podrá consultar todas las reservaciones del viaje y distinguir las confirmadas de las canceladas.

**RF-009. Editar reservación**

El sistema deberá permitir modificar los datos de una reservación.

**Criterio de aceptación:** Al modificar la cantidad de asientos, el sistema deberá validar que el viaje conserve disponibilidad suficiente.

**RF-010. Cancelar reservación**

El sistema deberá permitir cancelar una reservación sin eliminar inmediatamente su registro.

**Criterio de aceptación:** Una reservación cancelada dejará de ocupar asientos y conservará sus datos mientras permanezca dentro del periodo de retención.

**RF-011. Eliminar reservación definitivamente**

El sistema deberá permitir eliminar definitivamente una reservación cuando la administradora lo solicite.

Esta acción estará orientada principalmente a corregir errores de captura.

**Criterio de aceptación:** El sistema solicitará confirmación antes de eliminar definitivamente el registro.

### 5.3 Disponibilidad y capacidad

**RF-012. Calcular disponibilidad**

El sistema deberá calcular automáticamente los asientos disponibles de cada viaje.

**Criterio de aceptación:** La disponibilidad deberá actualizarse al registrar, modificar o cancelar una reservación.

**RF-013. Validar capacidad**

El sistema no deberá permitir que las reservaciones confirmadas excedan la capacidad del vehículo.

**Criterio de aceptación:** Si se intenta registrar una reservación que exceda los lugares disponibles, el sistema deberá rechazarla e informar cuántos asientos quedan.

La validación deberá realizarse en la lógica de negocio y protegerse mediante transacciones de SQLite, no únicamente desde la interfaz.

**RF-014. Modificar capacidad**

El sistema deberá permitir modificar la capacidad de un viaje.

**Criterio de aceptación:** No se permitirá guardar una capacidad inferior al número de asientos ocupados por reservaciones confirmadas.

Si la capacidad propuesta genera un exceso, el sistema deberá advertirlo y solicitar que la administradora modifique o cancele reservaciones antes de guardar.

### 5.4 Compartir información

**RF-015. Compartir reservación individual**

El sistema deberá generar un texto con la información de una reservación para compartirlo mediante el menú nativo del dispositivo.

El texto incluirá:

- Fecha del viaje.
- Hora de abordaje.
- Lugar de ascenso.
- Lugar de descenso.
- Nombre del pasajero.
- Cantidad de asientos.
- Precio.

**Criterio de aceptación:** La administradora podrá abrir el menú de compartir del teléfono y seleccionar WhatsApp u otra aplicación compatible.

**RF-016. Compartir lista de reservaciones**

El sistema deberá generar un texto con todas las reservaciones activas de un viaje.

La información incluirá los datos generales del viaje y un bloque por pasajero.

**Criterio de aceptación:** El texto deberá ser legible, mostrar únicamente reservaciones activas y poder compartirse mediante el menú nativo del dispositivo.

### 5.5 Historial

**RF-017. Consultar historial**

El sistema deberá conservar un historial resumido de los viajes finalizados y cancelados.

**Criterio de aceptación:** La administradora podrá consultar viajes anteriores aunque sus reservaciones ya hayan sido eliminadas por la política de retención.

**RF-018. Conservar resumen histórico**

El sistema deberá conservar los siguientes datos del viaje:

- Fecha.
- Origen.
- Destino.
- Precio por persona.
- Capacidad del vehículo.
- Total de asientos reservados.
- Total de reservaciones.

No deberán conservarse en el historial resumido los nombres, teléfonos ni ubicaciones personalizadas de los pasajeros.

**Criterio de aceptación:** Después de la purga de reservaciones, el viaje seguirá apareciendo en el historial con sus datos resumidos.

### 5.6 Configuración

**RF-019. Configuración general**

El sistema deberá permitir configurar:

- Capacidad predeterminada del vehículo.
- Teléfonos de contacto predeterminados.

**Criterio de aceptación:** Los valores configurados deberán utilizarse como valores iniciales al crear nuevos viajes, sin impedir que se modifiquen individualmente.

### 5.7 Conservación y eliminación automática

**RF-020. Purga automática de reservaciones antiguas**

El sistema deberá eliminar automáticamente las reservaciones que hayan superado el periodo de retención establecido.

La política propuesta es de 14 días después de la fecha del viaje.

Antes de eliminar las reservaciones, el sistema deberá conservar los datos agregados necesarios para el historial.

**Criterio de aceptación:** Al abrir la aplicación, el sistema deberá comprobar si existen reservaciones que hayan superado el periodo de retención y eliminarlas de forma segura, conservando el resumen histórico del viaje.

La purga deberá ejecutarse dentro de una transacción de base de datos.

---

## 6. Reglas de negocio

**RN-001.** Un viaje tendrá una sola hora general de salida y una secuencia ordenada de puntos de ruta.

**RN-002.** Las reservaciones se asociarán directamente con un viaje.

**RN-003.** Toda reservación guardada correctamente quedará confirmada automáticamente.

**RN-004.** Una reservación confirmada ocupará inmediatamente la cantidad de asientos registrada.

**RN-005.** Una reservación cancelada liberará los asientos correspondientes.

**RN-006.** La disponibilidad será calculada a partir de la capacidad del viaje y las reservaciones confirmadas.

**RN-007.** No se permitirá exceder la capacidad del vehículo.

**RN-008.** La capacidad inicial sugerida será de 15 asientos, pero podrá configurarse globalmente y modificarse por viaje.

**RN-009.** El precio será único por persona e independiente del tramo recorrido.

**RN-010.** Cada reservación conservará el precio acordado al momento de su registro.

**RN-011.** Los lugares personalizados no modificarán automáticamente la ruta oficial.

**RN-012.** La administradora será responsable de validar los lugares personalizados.

**RN-013.** Los viajes finalizados y cancelados conservarán un historial resumido.

**RN-014.** Las reservaciones podrán cancelarse o eliminarse definitivamente.

**RN-015.** La eliminación definitiva de una reservación requerirá confirmación.

**RN-016.** La reducción de capacidad no podrá provocar que los asientos confirmados superen la capacidad nueva.

**RN-017.** No se implementará control de pagos ni asignación de números de asiento.

**RN-018.** Las reservaciones antiguas serán eliminadas conforme a la política de retención, sin eliminar el resumen histórico del viaje.

---

## 7. Flujos principales de operación

### 7.1 Crear un viaje

1. La administradora abre el módulo de viajes.
2. Selecciona la opción de crear viaje.
3. Introduce los datos generales.
4. Define la capacidad del vehículo.
5. Agrega los puntos de ruta en orden.
6. Define los horarios estimados de paso.
7. Guarda el viaje.
8. El sistema valida la información y registra el viaje.

### 7.2 Registrar una reservación

1. La administradora selecciona un viaje.
2. Accede a la sección de reservaciones.
3. Selecciona registrar reservación.
4. Introduce los datos del pasajero.
5. Selecciona el lugar de ascenso y descenso.
6. Si utiliza ubicaciones personalizadas, confirma que son válidas.
7. Introduce la cantidad de asientos.
8. El sistema valida la disponibilidad.
9. La reservación se guarda como confirmada.
10. La disponibilidad se actualiza automáticamente.

### 7.3 Cancelar una reservación

1. La administradora selecciona una reservación.
2. Selecciona cancelar.
3. El sistema solicita confirmación.
4. La reservación cambia a estado cancelado.
5. Los asientos vuelven a estar disponibles.

### 7.4 Compartir información de un pasajero

1. La administradora abre una reservación.
2. Selecciona compartir.
3. El sistema genera el texto correspondiente.
4. Se abre el menú nativo de compartir.
5. La administradora selecciona WhatsApp u otra aplicación.

### 7.5 Compartir lista de reservaciones

1. La administradora abre el detalle del viaje.
2. Selecciona compartir lista.
3. El sistema obtiene las reservaciones confirmadas.
4. Genera un texto organizado.
5. Abre el menú nativo de compartir.

### 7.6 Consultar historial

1. La administradora accede al módulo de historial.
2. El sistema muestra viajes anteriores.
3. La administradora selecciona un viaje.
4. El sistema presenta el resumen histórico disponible.

---

## 8. Validaciones generales

El sistema deberá validar:

- Que la fecha del viaje sea válida.
- Que los campos obligatorios estén completos.
- Que la hora de salida sea válida.
- Que los puntos de ruta tengan un orden definido.
- Que las cantidades de asientos sean números enteros positivos.
- Que el precio sea un valor numérico válido y no negativo.
- Que la capacidad sea un número entero positivo.
- Que la cantidad de asientos reservados no exceda la capacidad.
- Que el lugar de ascenso y descenso estén definidos.
- Que los lugares personalizados hayan sido confirmados por la administradora.
- Que las modificaciones de reservaciones mantengan la disponibilidad.
- Que las operaciones de cancelación y eliminación requieran confirmación cuando corresponda.

---

## 9. Requisitos no funcionales

### RNF-001. Plataforma

La aplicación deberá desarrollarse con React Native y Expo utilizando TypeScript.

### RNF-002. Funcionamiento sin conexión

La aplicación deberá funcionar sin conexión a internet.

Las operaciones principales de viajes, reservaciones, consultas y disponibilidad deberán ejecutarse localmente.

### RNF-003. Persistencia de datos

La información deberá almacenarse localmente mediante SQLite utilizando `expo-sqlite`.

### RNF-004. Arquitectura

La lógica de negocio y el acceso a datos deberán mantenerse separados de la interfaz gráfica.

Las reglas de disponibilidad y capacidad no deberán depender exclusivamente de componentes visuales.

### RNF-005. Integridad de datos

Las operaciones que involucren cambios relacionados deberán ejecutarse mediante transacciones para evitar registros inconsistentes.

### RNF-006. Usabilidad

La interfaz deberá ser sencilla, clara y adecuada para una persona que necesita registrar y consultar información rápidamente.

### RNF-007. Rendimiento

Las consultas y operaciones locales deberán responder de manera fluida para el volumen esperado de viajes y reservaciones de una sola administradora.

### RNF-008. Privacidad

Los datos de los pasajeros deberán mantenerse localmente y no enviarse a servidores externos en el MVP.

### RNF-009. Compatibilidad

La aplicación deberá desarrollarse para dispositivos móviles compatibles con Expo, priorizando Android como plataforma inicial si no se define otra necesidad.

### RNF-010. Mantenimiento

El código deberá organizarse por módulos y responsabilidades, facilitando futuras ampliaciones.

---

## 10. Consideraciones técnicas iniciales

Tecnologías propuestas:

- React Native.
- Expo.
- TypeScript.
- Expo Router.
- SQLite mediante `expo-sqlite`.
- React Hook Form para formularios.
- Zod para validación de datos.

La aplicación no requerirá backend, autenticación ni sincronización en el MVP.

La estructura interna deberá contemplar módulos independientes para:

- Viajes.
- Puntos de ruta.
- Reservaciones.
- Disponibilidad.
- Historial.
- Configuración.
- Compartir información.

La base de datos y las reglas de negocio deberán poder probarse sin depender de la interfaz.

---

## 11. Funcionalidades futuras

Las siguientes posibilidades se consideran para versiones posteriores:

- Generación de textos promocionales mediante inteligencia artificial.
- Generación de prompts para crear imágenes promocionales.
- Integración con servicios de generación de imágenes.
- Exportación y restauración de respaldos.
- Reportes de ocupación y actividad de viajes.
- Sincronización entre dispositivos.
- Gestión de múltiples administradores.
- Integraciones con plataformas externas.

Estas funcionalidades no deberán retrasar ni complicar el desarrollo del MVP.

---

## 12. Supuestos y decisiones pendientes de validación

Los siguientes puntos deberán confirmarse antes de cerrar la especificación:

**DP-001. Periodo de retención**

Se propone eliminar reservaciones 14 días después de la fecha del viaje. Debe confirmarse que el periodo se cuenta desde la fecha del viaje y no desde la fecha de registro.

**DP-002. Cancelación de viajes**

Se debe confirmar si un viaje puede cancelarse cuando existen reservaciones canceladas, pero ninguna reservación activa. La propuesta es permitirlo cuando no existan reservaciones confirmadas.

**DP-003. Edición de viajes con reservaciones**

Se propone bloquear fecha, hora, origen, destino, ruta, horarios de paso y precio cuando existan reservaciones activas. Los contactos y observaciones podrán modificarse. La capacidad seguirá su propia validación.

**DP-004. Precio de reservación**

Se propone que el precio de cada reservación tome inicialmente el precio por persona del viaje, pero pueda conservarse como dato independiente para mantener el historial.

**DP-005. Teléfono del pasajero**

Se considera opcional. Debe confirmarse si se requiere como dato obligatorio.

**DP-006. Cálculos del historial**

Se propone conservar los totales de reservaciones y asientos confirmados del viaje, excluyendo las reservaciones canceladas. Debe confirmarse si se desean estadísticas adicionales.

**DP-007. Respaldo de información**

La primera versión no contempla respaldo automático. Al ser una aplicación local, la pérdida o daño del dispositivo podría provocar la pérdida de información. Se recomienda considerar exportación y restauración manual en una versión posterior.

---

## 13. Criterios generales de aceptación del MVP

El MVP se considerará funcional cuando:

1. La administradora pueda crear y consultar viajes.
2. Pueda definir puntos de ruta y horarios estimados.
3. Pueda registrar reservaciones asociadas a cada viaje.
4. El sistema calcule correctamente los asientos disponibles.
5. No sea posible superar la capacidad del vehículo.
6. Pueda modificar y cancelar reservaciones.
7. Pueda compartir reservaciones individuales.
8. Pueda compartir la lista de reservaciones activas.
9. Pueda consultar viajes anteriores mediante su resumen histórico.
10. Las reservaciones antiguas se eliminen de acuerdo con la política de retención.
11. La aplicación funcione sin conexión a internet.
12. Los datos permanezcan almacenados localmente después de cerrar y volver a abrir la aplicación.

---

## 14. Control de versiones

| Versión | Fecha | Descripción |
|---|---|---|
| 1.0 | 25/11/2026 | Primera versión de la especificación de requisitos. |

**Fin del documento.**
