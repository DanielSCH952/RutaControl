export type TripErrorCode =
  | 'INVALID_TRIP_DATA'
  | 'TRIP_NOT_FOUND'
  | 'TRIP_EDIT_LOCKED'
  | 'TRIP_CANCELLATION_BLOCKED'
  | 'INSUFFICIENT_CAPACITY';

export class TripError extends Error {
  constructor(
    public readonly code: TripErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'TripError';
  }
}

export class TripNotFoundError extends TripError {
  constructor(tripId: number) {
    super('TRIP_NOT_FOUND', `No existe el viaje con identificador ${tripId}.`);
    this.name = 'TripNotFoundError';
  }
}

export class TripCapacityError extends TripError {
  constructor(
    public readonly occupiedSeats: number,
    public readonly proposedCapacity: number,
  ) {
    super(
      'INSUFFICIENT_CAPACITY',
      `La capacidad propuesta (${proposedCapacity}) es menor que los asientos ocupados (${occupiedSeats}).`,
    );
    this.name = 'TripCapacityError';
  }
}
