export interface EnergyLog {
  id: string;
  mentalEnergyLevel: number;
  physicalEnergyLevel: number;
  notes: string | null;
  timestamp: string;
}

export interface CreateEnergyLogRequest {
  mentalEnergyLevel: number;
  physicalEnergyLevel: number;
  notes: string | null;
  timestamp: string;
}
