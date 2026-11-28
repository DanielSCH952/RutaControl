import type { SQLiteDatabase } from 'expo-sqlite';

const INITIAL_SCHEMA_SQL = `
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

CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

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
`;

export const initialMigration = {
  version: 1,
  async up(database: SQLiteDatabase): Promise<void> {
    await database.execAsync(INITIAL_SCHEMA_SQL);
  },
};
