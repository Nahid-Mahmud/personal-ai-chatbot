import { OpenRouterError } from "./callOpenRouter";

const NETWORK_ERROR_PATTERN =
  /failed to fetch|networkerror|load failed|fetch failed|network request failed|econnrefused|enotfound|etimedout|err_network/i;

function isNetworkError(error: unknown): boolean {
  if (error instanceof TypeError) {
    return true;
  }
  if (error instanceof Error && NETWORK_ERROR_PATTERN.test(error.message)) {
    return true;
  }
  return false;
}

/**
 * Maps raw transport, API, and provider errors into user-safe messages
 * without leaking internal error strings or stack details to the UI.
 */
export function getFriendlyErrorMessage(error: unknown, isLocalAi: boolean, hasAttachments = false): string {
  if (isNetworkError(error)) {
    return isLocalAi
      ? "Could not connect to your local Ollama server. Please make sure Ollama is running and try again."
      : "Unable to reach the AI service right now. Please check your connection and try again.";
  }

  if (error instanceof OpenRouterError) {
    if (error.status === 413) {
      return "The attached files are too large to send together. Try fewer or smaller attachments.";
    }
    if (error.status === 404 && hasAttachments) {
      return "No compatible multimodal model is currently available on the free tier. Please try again shortly.";
    }
    if (error.status === 429) {
      return "Too many requests right now on the free tier. Please wait a moment and try again.";
    }
    if (error.status === 400) {
      return hasAttachments
        ? "Your message or attachment couldn't be processed. Try a different file or rephrase your prompt."
        : "Your request couldn't be processed. Please rephrase your message and try again.";
    }
    if (error.status === 401 || error.status === 403 || error.status === 500) {
      return "The AI service is temporarily unavailable. Please try again later.";
    }
    if (error.status && error.status >= 500) {
      return "The AI provider is having trouble responding right now. Please try again shortly.";
    }
    return "Something went wrong while getting a response. Please try again.";
  }

  if (isLocalAi) {
    return "The selected local model couldn't respond right now. Please verify it is available in Ollama and try again.";
  }

  return "Sorry, something went wrong while generating a response. Please try again.";
}
