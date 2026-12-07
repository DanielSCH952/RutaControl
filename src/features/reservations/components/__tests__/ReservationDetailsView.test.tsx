import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { ReservationCard } from '@/features/reservations/components/ReservationCard';
import { ReservationDetailsView } from '@/features/reservations/components/ReservationDetailsView';
import { getTripAvailability } from '@/features/trips/utils/trip-availability';
import { makeReservation, makeRoutePoints } from '@/testing/trip-form-test.helpers';
import { makeTrip } from '@/testing/trip-test.helpers';

let renderer: ReactTestRenderer | undefined;

afterEach(() => {
  act(() => renderer?.unmount());
  renderer = undefined;
});

function tripSnapshot(reservation = makeReservation()) {
  const trip = makeTrip();
  const reservations = [reservation];
  return {
    trip,
    routePoints: makeRoutePoints(),
    reservations,
    ...getTripAvailability(trip, reservations),
  };
}

describe('componentes de reservaciones', () => {
  it('presenta una tarjeta y abre su detalle', () => {
    const onPress = jest.fn();
    act(() => {
      renderer = create(
        <ReservationCard
          reservation={makeReservation()}
          routePoints={makeRoutePoints()}
          onPress={onPress}
        />,
      );
    });
    expect(JSON.stringify(renderer?.toJSON())).toContain('Ana Pérez');
    expect(JSON.stringify(renderer?.toJSON())).toContain('Confirmada');
    act(() => renderer?.root.findByProps({ testID: 'open-reservation-1' }).props.onPress());
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('muestra el viaje y permite cancelar una reservación confirmada', () => {
    const reservation = makeReservation();
    const onCancel = jest.fn();
    act(() => {
      renderer = create(
        <ReservationDetailsView
          cancelling={false}
          error={null}
          onCancel={onCancel}
          onShare={jest.fn()}
          reservation={reservation}
          tripSnapshot={tripSnapshot(reservation)}
        />,
      );
    });
    const content = JSON.stringify(renderer?.toJSON());
    expect(content).toContain('Huejutla → Pachuca');
    expect(content).toContain('13');
    act(() => renderer?.root.findByProps({ testID: 'cancel-reservation-button' }).props.onPress());
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('oculta la cancelación y explica la liberación cuando ya está cancelada', () => {
    const reservation = makeReservation({ status: 'CANCELLED' });
    act(() => {
      renderer = create(
        <ReservationDetailsView
          cancelling={false}
          error={null}
          onCancel={jest.fn()}
          onShare={jest.fn()}
          reservation={reservation}
          tripSnapshot={tripSnapshot(reservation)}
        />,
      );
    });
    expect(renderer?.root.findAllByProps({ testID: 'cancel-reservation-button' })).toHaveLength(0);
    expect(JSON.stringify(renderer?.toJSON())).toContain('ya no ocupan capacidad');
  });
});