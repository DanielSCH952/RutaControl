import type { NewReservation, Reservation } from '@/domain/entities/reservation';

export interface ReservationRepository {
  create(reservation: NewReservation): Promise<Reservation>;
  findById(reservationId: number): Promise<Reservation | null>;
  findByTripId(tripId: number): Promise<Reservation[]>;
  save(reservation: Reservation): Promise<Reservation>;
  delete(reservationId: number): Promise<void>;
}
