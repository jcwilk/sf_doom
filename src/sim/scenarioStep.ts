import type { ScenarioCommand } from '../../scenarios/types.ts';
import type { SimHost } from './host.ts';

export function executeScenarioStep(
  host: SimHost,
  step: ScenarioCommand,
  maxTicks: number,
  ticksRun: { n: number },
): string | null {
  switch (step.cmd) {
    case 'setSeed':
      host.setSeed(step.seed);
      break;
    case 'teleport':
      if (step.area) host.teleportAreaOrPos(step.area);
      else host.teleportXYZ(step.x ?? 0, step.z ?? 0, step.yaw ?? 0, '16th-plaza', step.layer);
      break;
    case 'input':
      for (let i = 0; i < step.ticks; i++) {
        host.setInput({ moveF: step.moveF ?? 0, moveS: step.moveS ?? 0, turn: step.turn ?? 0 });
        host.tickOnce();
        ticksRun.n++;
      }
      break;
    case 'walkTo': {
      host.walkTo(step.waypoint);
      const limit = step.maxTicks ?? maxTicks - ticksRun.n;
      for (let i = 0; i < limit && host.getState().tick < maxTicks; i++) {
        host.tickOnce();
        ticksRun.n++;
        if (!host.isWalkingActive()) break;
      }
      if (host.isWalkingActive()) {
        return `walkTo timeout: ${step.waypoint}`;
      }
      break;
    }
    case 'action':
      host.action(step.name);
      host.tick(3);
      ticksRun.n += 3;
      break;
    case 'tick':
      host.tick(step.n);
      ticksRun.n += step.n;
      break;
    case 'setTimeOfDay':
      host.setTimeOfDay(step.t);
      break;
    case 'setTrainRideSeconds':
      host.rt.trainRideSeconds = step.sec;
      break;
    case 'setTimeScale':
      host.rt.timeScale = step.scale;
      break;
    case 'setYaw':
      host.rt.state.angle = step.yaw;
      break;
    case 'waitEvent': {
      const ok = host.runUntil(
        (ev) => ev.some((e) => e.type === step.type),
        step.timeoutTicks ?? 600,
      );
      if (!ok) return `waitEvent timeout: ${step.type}`;
      ticksRun.n = host.clock.tick;
      break;
    }
    default:
      break;
  }
  return null;
}