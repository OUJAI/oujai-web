export type Department = 'ER' | 'ICU' | 'GW';

export type BedStatus =
  | 'Available'
  | 'Reserved'
  | 'Occupied'
  | 'Unavailable'
  | 'CLEANING'
  | 'MAINTENANCE';

export interface BedDTO {
  /** Integer primary key from the approved physical database schema. */
  bed_id: number;
  /** Human-readable identifier sourced from bed.bed_number (for example ER-01). */
  bed_code: string;
  department_code: Department;
  status: BedStatus;
  room_number: string;
  floor: number;
}

/** Forecast values are API output data; they are not persisted in the approved 13-table schema. */
export interface ForecastPointDTO {
  target_timestamp_utc: string;
  department: Department;
  capacity: number;
  predicted_occupied_beds: number;
  lower_ci_90: number;
  upper_ci_90: number;
  baseline_occupied_beds: number;
}
