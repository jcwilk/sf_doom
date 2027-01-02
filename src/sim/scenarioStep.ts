import type { ScenarioCommand } from '../../scenarios/types.ts';
import type { SimHost } from './host.ts';

export function executeScenarioStep(
  host: SimHost,
  step: ScenarioCommand,
  maxTicks: number,
  ticksRun: { n: number },
  onTick?: () => void,
): string | null {
  switch (step.cmd) {
    case 'setSeed':
      host.setSeed(step.seed);
      break;
    case 'teleport':
      if (step.area) host.teleportAreaOrPos(step.area);
      else host.teleportXYZ(step.x ?? 0, step.z ?? 0, step.yaw ?? 0, '16th-plaza', step.layer);
      break;
    case 'input': {
      const snap = host.getState();
      const probe = { px: snap.px, pz: snap.pz, angle: snap.yaw };
      const inp = {
        moveF: step.moveF ?? 0,
        moveS: step.moveS ?? 0,
        turn: step.turn ?? 0,
        run: step.run ?? false,
      };
      for (let i = 0; i < step.ticks; i++) {
        host.setInput(inp);
        host.tickOnce();
        onTick?.();
        ticksRun.n++;
      }
      host.setInput({ moveF: 0, moveS: 0, turn: 0, run: false });
      host.assertInputAxes(inp, probe);
      break;
    }
    case 'assertRunSpeed':
      host.assertRunSpeed(step.ticks);
      ticksRun.n = host.getState().tick;
      break;
    case 'walkTo': {
      host.walkTo(step.waypoint);
      const limit = step.maxTicks ?? maxTicks - ticksRun.n;
      for (let i = 0; i < limit && host.getState().tick < maxTicks; i++) {
        host.tickOnce();
        onTick?.();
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
      for (let i = 0; i < 3; i++) {
        host.tickOnce();
        onTick?.();
        ticksRun.n++;
      }
      break;
    case 'tick':
      for (let i = 0; i < step.n; i++) {
        host.tickOnce();
        onTick?.();
        ticksRun.n++;
      }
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
    case 'requireLayer': {
      for (let i = 0; i < step.ticks && host.getState().tick < maxTicks; i++) {
        host.tickOnce();
        onTick?.();
        ticksRun.n++;
        if (host.rt.state.layer !== step.layer) {
          return `requireLayer: expected ${step.layer} at tick ${host.getState().tick}, got ${host.rt.state.layer}`;
        }
      }
      break;
    }
    default:
      break;
  }
  return null;
}