export type ReservationErrorCode =
  | 'INVALID_RESERVATION_DATA'
  | 'RESERVATION_NOT_FOUND'
  | 'RESERVATION_CAPACITY_EXCEEDED'
  | 'CUSTOM_LOCATIONS_NOT_CONFIRMED'
  | 'INVALID_RESERVATION_ROUTE'
  | 'RESERVATION_TRIP_UNAVAILABLE'
  | 'RESERVATION_EDIT_LOCKED'
  | 'RESERVATION_DELETE_BLOCKED'
  | 'RESERVATION_TRIP_CHANGE_BLOCKED';

export class ReservationError extends Error {
  constructor(
    public readonly code: ReservationErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'ReservationError';
  }
}

export class ReservationNotFoundError extends ReservationError {
  constructor(reservationId: number) {
    super('RESERVATION_NOT_FOUND', `No existe la reservación con identificador ${reservationId}.`);
    this.name = 'ReservationNotFoundError';
  }
}

export class ReservationCapacityError extends ReservationError {
  constructor(
    public readonly requestedSeats: number,
    public readonly availableSeats: number,
  ) {
    super(
      'RESERVATION_CAPACITY_EXCEEDED',
      `La reservación solicita ${requestedSeats} asientos, pero solo quedan ${availableSeats} disponibles.`,
    );
    this.name = 'ReservationCapacityError';
  }
}
