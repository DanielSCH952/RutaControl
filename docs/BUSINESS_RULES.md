

# RutaControl
## BUSINESS_RULES.md — Reglas de negocio

**Versión:** 1.0  
**Estado:** Primera versión aprobada para implementación  
**Fecha:** 27 de noviembre de 2026

---

## 1. Propósito

Este documento establece las reglas que controlan el funcionamiento de RutaControl.

Las reglas aquí definidas deberán respetarse en todas las capas de la aplicación. Ninguna validación importante deberá depender exclusivamente de la interfaz gráfica.

La lógica de negocio deberá implementarse de forma independiente de los componentes visuales y del acceso directo a SQLite.

## 2. Reglas de los viajes

### RN-001. Estructura del viaje

Cada viaje representa un recorrido programado para una fecha específica.

Un viaje tendrá:
- Una fecha.
- Una hora general de salida.
- Un origen.
- Un destino.
- Un precio por persona.
- Una capacidad de pasajeros.
- Una ruta ordenada.
- Un estado.

Un viaje no podrá tener múltiples horarios generales de salida. Los horarios de los puntos intermedios serán estimaciones de paso.

### RN-002. Estados del viaje

Los estados permitidos serán:

| Estado | Descripción |
|---|---|
| SCHEDULED | Viaje programado. |
| COMPLETED | Viaje finalizado. |
| CANCELLED | Viaje cancelado. |

Un viaje nuevo deberá crearse con estado `SCHEDULED`.

Los viajes finalizados y cancelados deberán permanecer disponibles para consulta histórica.

### RN-003. Finalización del viaje

La administradora podrá marcar un viaje como finalizado.

Finalizar un viaje no eliminará sus reservaciones ni sus puntos de ruta.

El viaje finalizado dejará de considerarse un viaje próximo.

### RN-004. Cancelación del viaje

Un viaje solamente podrá cancelarse cuando no tenga reservaciones confirmadas.

Las reservaciones previamente canceladas no impedirán cancelar el viaje.

Antes de cancelar, el sistema solicitará confirmación.

Un viaje cancelado no podrá recibir nuevas reservaciones.

### RN-005. Edición del viaje

Cuando un viaje no tenga reservaciones confirmadas, podrán modificarse sus datos generales y su ruta.

Cuando existan reservaciones confirmadas, se aplicarán estas restricciones:

| Campo | ¿Se puede modificar? |
|---|---|
| Fecha | No |
| Hora general de salida | No |
| Origen | No |
| Destino | No |
| Puntos de ruta | No |
| Horarios de paso | No |
| Precio por persona | No |
| Contactos | Sí |
| Observaciones | Sí |
| Capacidad | Sí, con validación |

Las restricciones se aplican a viajes con reservaciones confirmadas. Una reservación cancelada no bloqueará la edición.

### RN-006. Capacidad del viaje

La capacidad representa el número máximo de asientos disponibles para pasajeros.

La capacidad predeterminada inicial será de 15 asientos.

La administradora podrá modificarla en cada viaje.

La capacidad deberá ser un número entero positivo.

No se permitirá establecer una capacidad menor al total de asientos ocupados por reservaciones confirmadas.

### RN-007. Orden de los puntos de ruta

Los puntos deberán conservar un orden secuencial.

El primer punto representará el origen y el último punto representará el destino.

Los puntos intermedios podrán agregarse, modificarse, eliminarse y reordenarse mientras el viaje no tenga reservaciones confirmadas.

Los horarios de paso deberán corresponder al orden de la ruta. Se recomienda validar que no sean anteriores al horario del punto precedente, considerando que los horarios representan el mismo día de viaje.

## 3. Reglas de las reservaciones

### RN-008. Registro de reservación

Toda reservación deberá estar asociada a un viaje existente.

Los datos mínimos requeridos serán:
- Nombre del pasajero.
- Lugar de ascenso.
- Lugar de descenso.
- Cantidad de asientos.
- Precio acordado por persona.

El teléfono y las observaciones serán opcionales.

### RN-009. Confirmación automática

Toda reservación que se registre correctamente quedará en estado `CONFIRMED`.

No existirá un estado pendiente en el MVP.

Una reservación confirmada ocupará asientos inmediatamente.

### RN-010. Estados de reservación

Los únicos estados permitidos serán:

| Estado | Descripción |
|---|---|
| CONFIRMED | Reservación activa que ocupa asientos. |
| CANCELLED | Reservación cancelada que libera asientos. |

### RN-011. Cantidad de asientos

La cantidad de asientos deberá ser un número entero mayor que cero.

Una reservación podrá representar uno o varios asientos.

No se asignarán números individuales de asiento.

### RN-012. Disponibilidad

La disponibilidad se calculará mediante:

`Disponibles = Capacidad - Asientos confirmados`

Solamente se sumarán las reservaciones con estado `CONFIRMED`.

Las reservaciones canceladas no ocuparán asientos.

### RN-013. Validación al registrar

Antes de guardar una reservación, el sistema deberá verificar que la cantidad solicitada no exceda la disponibilidad actual.

Si no existen suficientes asientos, la operación deberá rechazarse.

La validación deberá repetirse dentro de una transacción SQLite para evitar inconsistencias.

### RN-014. Modificación de reservación

La administradora podrá modificar los datos de una reservación confirmada.

Si modifica la cantidad de asientos, el sistema deberá calcular la diferencia respecto a la cantidad anterior.

Solo deberá validar los asientos adicionales cuando la cantidad aumente.

La modificación deberá rechazarse si provoca que se supere la capacidad.

### RN-015. Cancelación de reservación

Al cancelar una reservación:
1. Se solicitará confirmación.
2. Su estado cambiará a `CANCELLED`.
3. Dejará de ocupar asientos.
4. Se conservará el registro durante el periodo de retención.

Una reservación cancelada no deberá volver a ocupar asientos.

### RN-016. Eliminación definitiva

La administradora podrá eliminar definitivamente una reservación.

Esta acción estará destinada principalmente a corregir errores de captura.

Se solicitará confirmación antes de ejecutar la eliminación.

La eliminación definitiva no deberá afectar el cálculo de disponibilidad de manera incorrecta.

## 4. Reglas de ascenso y descenso

### RN-017. Puntos oficiales

Una reservación podrá utilizar puntos existentes en la ruta oficial del viaje.

El lugar de ascenso y el de descenso deberán corresponder a puntos válidos.

### RN-018. Lugares personalizados

La administradora podrá introducir ubicaciones personalizadas para ascenso y descenso.

El sistema deberá solicitar confirmación de la administradora antes de guardar la reservación.

Las ubicaciones personalizadas:
- Se guardarán únicamente dentro de la reservación.
- No modificarán la ruta oficial.
- No se convertirán automáticamente en puntos de ruta.

### RN-019. Orden del recorrido

Cuando ambos lugares correspondan a puntos oficiales, el punto de ascenso deberá encontrarse antes que el punto de descenso en el orden de la ruta.

Cuando existan ubicaciones personalizadas, la administradora será responsable de validar que el recorrido solicitado sea viable.

## 5. Reglas de precios

### RN-020. Precio por persona

Cada viaje tendrá un precio único por persona.

El precio será independiente del punto de ascenso y descenso.

No se calcularán precios diferentes por distancia o tramo recorrido.

### RN-021. Precio de la reservación

Al crear una reservación, el precio por persona se tomará inicialmente del precio configurado en el viaje.

El sistema conservará el precio acordado en la reservación.

Los cambios posteriores al precio del viaje no deberán modificar automáticamente reservaciones existentes.

El total de una reservación podrá calcularse mediante:

`Total = Precio por persona × Cantidad de asientos`

No se implementará control de pagos.

## 6. Reglas de disponibilidad y capacidad

### RN-022. Cambio de capacidad

La capacidad podrá modificarse incluso cuando existan reservaciones confirmadas, siempre que la nueva capacidad no sea inferior al total de asientos ocupados.

Si la nueva capacidad es insuficiente, el sistema deberá:
- Mostrar el total de asientos ocupados.
- Mostrar la nueva capacidad propuesta.
- Impedir guardar el cambio.
- Permitir regresar y modificar o cancelar reservaciones.

### RN-023. Integridad de las reservaciones

Las operaciones que modifiquen la cantidad de asientos, el estado de una reservación o la capacidad del viaje deberán ejecutarse de forma atómica.

Si una operación falla, los datos deberán conservar su estado anterior.

## 7. Reglas para compartir información

### RN-024. Compartir reservación individual

El sistema generará un texto con:
- Fecha del viaje.
- Hora de abordaje.
- Lugar de ascenso.
- Lugar de descenso.
- Nombre del pasajero.
- Cantidad de asientos.
- Precio.

Se utilizará el menú nativo de compartir del dispositivo.

### RN-025. Compartir lista del viaje

El sistema generará un texto con los datos generales del viaje y las reservaciones confirmadas.

Las reservaciones canceladas no deberán aparecer en la lista.

El texto deberá estar organizado en bloques legibles.

### RN-026. Sin integración directa con WhatsApp

RutaControl no utilizará una API de WhatsApp.

El usuario elegirá WhatsApp u otra aplicación compatible desde el menú nativo de compartir.

## 8. Reglas del historial y conservación

### RN-027. Conservación de viajes

Los viajes finalizados y cancelados deberán conservarse en la base de datos como historial.

No se eliminará automáticamente un viaje por antigüedad.

### RN-028. Periodo de retención de reservaciones

Las reservaciones se conservarán hasta 14 días después de la fecha del viaje.

El periodo se contará desde la fecha del viaje, no desde la fecha de creación de la reservación.

La eliminación se ejecutará cuando se abra la aplicación y se realice la tarea de mantenimiento.

No se garantiza una ejecución exacta a medianoche, debido a que el MVP no utiliza procesos de segundo plano.

### RN-029. Resumen histórico

Antes de eliminar las reservaciones antiguas, el sistema deberá conservar en el viaje:
- Total de reservaciones confirmadas.
- Total de asientos confirmados.
- Capacidad del vehículo.
- Fecha.
- Origen.
- Destino.
- Precio por persona.

Los totales históricos deberán considerar las reservaciones confirmadas y no las canceladas.

### RN-030. Privacidad del historial

Una vez eliminadas las reservaciones antiguas, no deberán permanecer en el resumen:
- Nombres de pasajeros.
- Teléfonos.
- Lugares personalizados de ascenso.
- Lugares personalizados de descenso.
- Observaciones individuales.

### RN-031. Purga segura

La actualización del resumen histórico y la eliminación de reservaciones deberán ejecutarse dentro de una transacción.

Si ocurre un error, la operación deberá revertirse para evitar perder información sin conservar el resumen correspondiente.

## 9. Reglas de configuración

### RN-032. Capacidad predeterminada

La configuración general tendrá una capacidad predeterminada inicial de 15 asientos.

Esta capacidad se utilizará al crear nuevos viajes.

Modificarla no deberá cambiar automáticamente la capacidad de viajes existentes.

### RN-033. Teléfonos de contacto

La aplicación permitirá configurar teléfonos de contacto predeterminados.

Al crear un viaje, estos valores podrán utilizarse como datos iniciales y podrán modificarse individualmente.

## 10. Reglas técnicas obligatorias

### RN-034. Funcionamiento offline

Las operaciones principales deberán funcionar sin conexión a internet.

### RN-035. Persistencia local

Los datos se almacenarán en SQLite.

### RN-036. Separación de responsabilidades

Las reglas de negocio no deberán implementarse exclusivamente en pantallas o componentes visuales.

### RN-037. Validación transaccional

La disponibilidad y la capacidad deberán validarse dentro de transacciones de base de datos.

### RN-038. No duplicar cálculos

La disponibilidad deberá calcularse desde una única función o servicio de dominio. No deberán existir fórmulas independientes y potencialmente inconsistentes en distintas pantallas.

---

## 11. Prioridad de implementación

Para entregar el MVP, las reglas se implementarán en este orden:

**Prioridad crítica**
- RN-001 a RN-006: estructura y capacidad de viajes.
- RN-008 a RN-016: reservaciones y disponibilidad.
- RN-022 y RN-023: integridad de capacidad.
- RN-027 a RN-031: historial y purga.

**Prioridad alta**
- RN-007: orden de ruta.
- RN-017 a RN-021: ascenso, descenso y precios.
- RN-024 a RN-026: compartir información.

**Prioridad complementaria**
- RN-032 y RN-033: configuración.
- RN-034 a RN-038: requisitos técnicos transversales.

**Fin del documento.**
