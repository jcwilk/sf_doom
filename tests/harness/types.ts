export type GameEventName =
  | 'mission.started'
  | 'train.boarded'
  | 'train.arrived:24th'
  | 'photo.taken:mural'
  | 'photo.taken:plaza'
  | 'collectible.picked:ticket'
  | 'collectible.noted:sign'
  | 'hazard.hit:zombie'
  | 'map.opened'
  | 'map.closed'
  | 'mission.completed'
  | 'tod.changed'
  | 'photo.blocked';

export type ScenarioStep =
  | { type: 'reset'; seed?: number }
  | { type: 'wait'; ms: number }
  | { type: 'tick'; dt: number; times: number }
  | { type: 'setInput'; input: Record<string, number | boolean> }
  | { type: 'action'; name: 'interact' | 'photo' | 'toggleMap' }
  | {
      type: 'teleport';
      map: '16th-plaza' | 'bart-car';
      x: number;
      y: number;
      angle?: number;
    }
  | { type: 'setTimeScale'; scale: number }
  | { type: 'setTrainRideSeconds'; sec: number }
  | { type: 'setTimeOfDay'; t: number }
  | { type: 'screenshot'; name: string }
  | { type: 'waitForEvent'; event: GameEventName; timeoutMs?: number }
  | { type: 'dismissStart' }
  | { type: 'assertLayout' }
  | { type: 'assertMessagePhoneNoOverlap' }
  | { type: 'assertMessageFitsBar' }
  | { type: 'assertMapOpaque' }
  | { type: 'setAngle'; angle: number }
  | { type: 'assertEventAbsent'; event: GameEventName }
  | { type: 'touchDrag'; dy: number; dx?: number; frames?: number; frameMs?: number }
  | { type: 'assertMoved'; minDist: number }
  | { type: 'approach'; x: number; y: number; maxSteps?: number; within?: number }
  | { type: 'walkTo'; waypoint: string; maxTicks?: number };

export interface ScenarioDef {
  id: string;
  title: string;
  viewports: string[];
  expectEvents: GameEventName[];
  steps: ScenarioStep[];
}

export interface ViewportDef {
  id: string;
  width: number;
  height: number;
  deviceScaleFactor: number;
}

export interface ScenarioRunResult {
  scenarioId: string;
  viewportId: string;
  pass: boolean;
  missingEvents: GameEventName[];
  eventsSeen: GameEventName[];
  screenshots: { name: string; path: string }[];
  layoutErrors?: string[];
  error?: string;
}

export interface PlaytestSummary {
  generatedAt: string;
  pass: boolean;
  runs: ScenarioRunResult[];
}