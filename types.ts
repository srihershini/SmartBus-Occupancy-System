
export interface PassengerLog {
  id: string;
  timestamp: Date;
  action: 'ENTRY' | 'EXIT';
  currentOccupancy: number;
  source: 'AI' | 'MANUAL';
  vector?: 'INBOUND' | 'OUTBOUND';
  confidence?: number;
}

export interface BusConfig {
  totalSeats: number;
  rows: number;
  cols: number; 
}

export enum ViewMode {
  DASHBOARD = 'DASHBOARD',
  EXTERNAL_DISPLAY = 'EXTERNAL_DISPLAY',
  HARDWARE_CODE = 'HARDWARE_CODE',
  PASSENGER_APP = 'PASSENGER_APP'
}

export interface PriorityRequest {
  id: string;
  type: 'ASSISTANCE' | 'BOARDING' | 'WHEELCHAIR';
  timestamp: Date;
  stopName: string;
  status: 'PENDING' | 'ACKNOWLEDGED';
}
