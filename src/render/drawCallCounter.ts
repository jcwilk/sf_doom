/** WebGL draw-call instrumentation (drawElements + drawArrays) per rendered frame. */
export interface DrawCallCounter {
  frameDrawCalls: number;
  totalDrawCalls: number;
  resetFrame: () => void;
}

export function installDrawCallCounter(gl: WebGL2RenderingContext | WebGLRenderingContext): DrawCallCounter {
  let frameDrawCalls = 0;
  let totalDrawCalls = 0;
  const origDrawElements = gl.drawElements.bind(gl);
  const origDrawArrays = gl.drawArrays.bind(gl);
  const origDrawElementsInstanced =
    'drawElementsInstanced' in gl
      ? (gl as WebGL2RenderingContext).drawElementsInstanced.bind(gl)
      : null;
  const origDrawArraysInstanced =
    'drawArraysInstanced' in gl
      ? (gl as WebGL2RenderingContext).drawArraysInstanced.bind(gl)
      : null;

  const bump = () => {
    frameDrawCalls++;
    totalDrawCalls++;
  };

  gl.drawElements = (...args: Parameters<typeof origDrawElements>) => {
    bump();
    return origDrawElements(...args);
  };
  gl.drawArrays = (...args: Parameters<typeof origDrawArrays>) => {
    bump();
    return origDrawArrays(...args);
  };
  if (origDrawElementsInstanced) {
    (gl as WebGL2RenderingContext).drawElementsInstanced = (...args: unknown[]) => {
      bump();
      return (origDrawElementsInstanced as (...a: unknown[]) => unknown)(...args);
    };
  }
  if (origDrawArraysInstanced) {
    (gl as WebGL2RenderingContext).drawArraysInstanced = (...args: unknown[]) => {
      bump();
      return (origDrawArraysInstanced as (...a: unknown[]) => unknown)(...args);
    };
  }

  return {
    get frameDrawCalls() {
      return frameDrawCalls;
    },
    get totalDrawCalls() {
      return totalDrawCalls;
    },
    resetFrame() {
      frameDrawCalls = 0;
    },
  };
}