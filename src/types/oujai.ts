export type Department = 'ER' | 'ICU' | 'GW';

export type OperationalBedState =
  | 'AVAILABLE'
  | 'OCCUPIED'
  | 'RESERVED'
  | 'CLEANING'
  | 'MAINTENANCE';

export type SensorSignalState =
  | 'OCCUPIED_SIGNAL'
  | 'EMPTY_SIGNAL'
  | 'SENSOR_FAULT';

export type UserRole = 'Admin' | 'Bed Manager' | 'Nurse' | 'Doctor' | 'Viewer';

export interface BedDTO {
  bed_id: string;
  department: Department;
  operational_state: OperationalBedState;
  sensor_state: SensorSignalState;
  active_episode_id?: string | null;
  pos_x: number;
  pos_z: number;
}

export interface ForecastPointDTO {
  target_timestamp_utc: string;
  department: Department;
  capacity: number;
  predicted_occupied_beds: number;
  lower_ci_90: number;
  upper_ci_90: number;
  baseline_occupied_beds: number;
}
