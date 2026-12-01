import { act, create, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer';

import { ReservationForm } from '@/features/reservations/components/ReservationForm';
import { createReservationFormDefaults } from '@/features/reservations/utils/reservation-form';
import { getTripAvailability } from '@/features/trips/utils/trip-availability';
import { makeRoutePoints } from '@/testing/trip-form-test.helpers';
import { makeTrip } from '@/testing/trip-test.helpers';

let renderer: ReactTestRenderer | undefined;

afterEach(() => {
  act(() => {
    renderer?.unmount();
  });
  renderer = undefined;
});

function setup(onSubmit: jest.Mock) {
  const trip = makeTrip();
  const routePoints = makeRoutePoints();
  const snapshot = {
    trip,
    routePoints,
    reservations: [],
    ...getTripAvailability(trip, []),
  };
  act(() => {
    renderer = create(
      <ReservationForm
        initialValues={createReservationFormDefaults(trip, routePoints)}
        onSubmit={onSubmit}
        tripSnapshot={snapshot}
      />,
    );
  });
}

function input(testID: string): ReactTestInstance {
  const element = renderer?.root
    .findAllByProps({ testID })
    .filter((candidate) => typeof candidate.props.onChangeText === 'function')
    .at(-1);
  if (!element) {
    throw new Error(`No se encontró ${testID}`);
  }
  return element;
}

function submitButton(): ReactTestInstance {
  const element = renderer?.root
    .findAllByProps({ testID: 'reservation-form-submit' })
    .filter((candidate) => typeof candidate.props.onPress === 'function')
    .at(-1);
  if (!element) {
    throw new Error('No se encontró el botón de guardado');
  }
  return element;
}

describe('ReservationForm', () => {
  it('presenta errores de validación y no envía datos incompletos', async () => {
    const onSubmit = jest.fn();
    setup(onSubmit);

    await act(async () => submitButton().props.onPress());

    expect(onSubmit).not.toHaveBeenCalled();
    expect(JSON.stringify(renderer?.toJSON())).toContain('El nombre del pasajero es obligatorio.');
  });

  it('envía los valores válidos una sola vez y bloquea el botón mientras guarda', async () => {
    let finishSubmission: (() => void) | undefined;
    const pendingSubmission = new Promise<void>((resolve) => {
      finishSubmission = resolve;
    });
    const onSubmit = jest.fn().mockReturnValue(pendingSubmission);
    setup(onSubmit);
    act(() => {
      input('reservation-passenger-input').props.onChangeText('Ana Pérez');
    });

    await act(async () => {
      submitButton().props.onPress();
      await Promise.resolve();
    });
    await act(async () => {
      submitButton().props.onPress();
      await Promise.resolve();
    });

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ passengerName: 'Ana Pérez' }));
    expect(submitButton().props.accessibilityState).toMatchObject({ disabled: true, busy: true });

    await act(async () => {
      finishSubmission?.();
      await pendingSubmission;
    });
    expect(submitButton().props.accessibilityState).toMatchObject({ disabled: false, busy: false });
  });

  it('muestra el error devuelto por la regla de capacidad', async () => {
    const onSubmit = jest
      .fn()
      .mockRejectedValue(new Error('La reservación solicita 4 asientos, pero solo quedan 2 disponibles.'));
    setup(onSubmit);
    act(() => {
      input('reservation-passenger-input').props.onChangeText('Ana Pérez');
    });

    await act(async () => submitButton().props.onPress());

    expect(JSON.stringify(renderer?.toJSON())).toContain('solo quedan 2 disponibles');
  });
});