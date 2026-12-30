const activeLlmControllers = new Set<AbortController>();
const activeClassifierControllers = new Set<AbortController>();

export function registerCloudLlmController(controller: AbortController): () => void {
  activeLlmControllers.add(controller);
  return () => {
    activeLlmControllers.delete(controller);
  };
}

export function registerCloudClassifierController(controller: AbortController): () => void {
  activeClassifierControllers.add(controller);
  return () => {
    activeClassifierControllers.delete(controller);
  };
}

/**
 * Aborts all in-flight cloud LLM requests immediately (including `job-research`).
 */
export function abortAllCloudLlmRequests(
  reason = 'LLM local ativado: chamada cloud em andamento foi cancelada.',
): number {
  const count = activeLlmControllers.size;
  for (const controller of activeLlmControllers) {
    if (!controller.signal.aborted) {
      controller.abort(new DOMException(reason, 'AbortError'));
    }
  }
  activeLlmControllers.clear();
  return count;
}

/**
 * Aborts all in-flight cloud classifier requests immediately.
 */
export function abortAllCloudClassifierRequests(
  reason = 'Classificador local ativado: chamada cloud em andamento foi cancelada.',
): number {
  const count = activeClassifierControllers.size;
  for (const controller of activeClassifierControllers) {
    if (!controller.signal.aborted) {
      controller.abort(new DOMException(reason, 'AbortError'));
    }
  }
  activeClassifierControllers.clear();
  return count;
}

export function createLinkedAbortController(externalSignal?: AbortSignal): {
  cleanup: () => void;
  controller: AbortController;
} {
  const controller = new AbortController();
  if (!externalSignal) {
    return { cleanup: () => {}, controller };
  }
  if (externalSignal.aborted) {
    controller.abort(externalSignal.reason);
    return { cleanup: () => {}, controller };
  }
  const onExternalAbort = () => {
    controller.abort(externalSignal.reason);
  };
  externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  return {
    cleanup: () => externalSignal.removeEventListener('abort', onExternalAbort),
    controller,
  };
}
