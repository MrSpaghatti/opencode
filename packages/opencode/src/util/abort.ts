/**
 * Creates an AbortController that automatically aborts after a timeout.
 *
 * Uses bind() instead of arrow functions to avoid capturing the surrounding
 * scope in closures. Arrow functions like `() => controller.abort()` capture
 * request bodies and other large objects, preventing GC for the timer lifetime.
 *
 * @param ms Timeout in milliseconds
 * @returns Object with controller, signal, and clearTimeout function
 */
export function abortAfter(ms: number) {
  const controller = new AbortController()
  const id = setTimeout(controller.abort.bind(controller), ms)
  return {
    controller,
    signal: controller.signal,
    clearTimeout: () => globalThis.clearTimeout(id),
  }
}

/**
 * Combines multiple AbortSignals with a timeout.
 *
 * @param ms Timeout in milliseconds
 * @param signals Additional signals to combine
 * @returns Combined signal that aborts on timeout or when any input signal aborts
 */
export function abortAfterAny(ms: number, ...signals: AbortSignal[]) {
  const timeout = abortAfter(ms)
  const signal = abortAny([timeout.signal, ...signals])
  return {
    signal,
    clearTimeout: timeout.clearTimeout,
  }
}

/**
 * Creates a combined AbortSignal without leaking memory for long-lived input signals.
 *
 * Native AbortSignal.any() in Bun can create memory leaks when mixing short-lived
 * and long-lived signals, as the composite signal attaches event listeners to all
 * input signals.
 */
export function abortAny(signals: AbortSignal[]): AbortSignal {
  if (signals.length === 0) {
    return new AbortController().signal
  }
  if (signals.length === 1) {
    return signals[0]
  }

  // If any are already aborted, return one of those
  const aborted = signals.find((s) => s.aborted)
  if (aborted) {
    return aborted
  }

  const controller = new AbortController()

  // Custom listeners that can be detached
  const abortHandlers: (() => void)[] = []

  // Detach all listeners when the composite signal aborts to free memory
  const cleanup = () => {
    for (let i = 0; i < signals.length; i++) {
      signals[i].removeEventListener("abort", abortHandlers[i])
    }
  }

  for (const signal of signals) {
    const handler = () => {
      cleanup()
      controller.abort(signal.reason)
    }
    abortHandlers.push(handler)
    signal.addEventListener("abort", handler, { once: true })
  }

  return controller.signal
}
