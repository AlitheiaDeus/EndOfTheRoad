export const VEHICLES = {
  rusty_tricycle: {
    id: "rusty_tricycle",
    name: "Rusty Tricycle",
    tier: 1,
    fuel_per_area: 0,
    travel_exertion: 8,
    weather_protection: 0.0,
    is_live_in_shelter: false,
    passenger_slots: 4,
    trunk_slots: 3,
    max_integrity: 50,
    max_fuel: 0,
    price: 0,
    desc: "Fallback pedal frame if your ride is wrecked. Exposed to weather; zero fuel needed, heavy effort."
  },
  delivery_moped: {
    id: "delivery_moped",
    name: "Delivery Moped",
    tier: 2,
    fuel_per_area: 6,
    travel_exertion: 2,
    weather_protection: 0.35,
    is_live_in_shelter: false,
    passenger_slots: 4,
    trunk_slots: 5,
    max_integrity: 100,
    max_fuel: 70,
    price: 120,
    desc: "Courier moped with rear delivery box. Nimble and frugal, but exposed overnight."
  },
  live_in_rv: {
    id: "live_in_rv",
    name: "Live-In RV",
    tier: 3,
    fuel_per_area: 13,
    travel_exertion: 1,
    weather_protection: 0.95,
    is_live_in_shelter: true,
    passenger_slots: 6,
    trunk_slots: 18,
    max_integrity: 160,
    max_fuel: 140,
    price: 340,
    supported_mounts: ["roof_solar", "fresh_water_tank", "cabin_galley_toilet"],
    desc: "Insulated mobile shelter. Enables full-ceiling road sleep and internal temperature/bladder care."
  }
};

export const MOUNTS = {
  roof_solar: {
    id: "roof_solar",
    name: "Roof Solar Array",
    price: 75,
    desc: "Reduces RV fuel draw by 2/area and stabilizes cabin warmth/cooling."
  },
  fresh_water_tank: {
    id: "fresh_water_tank",
    name: "Fresh Water Tank",
    price: 60,
    desc: "Restores +12 Hygiene automatically on every RV sleep cycle."
  },
  cabin_galley_toilet: {
    id: "cabin_galley_toilet",
    name: "Cabin Galley & Toilet",
    price: 85,
    desc: "Instant zero-penalty internal bladder relief and +5 bonus Morale on RV sleep."
  }
};
