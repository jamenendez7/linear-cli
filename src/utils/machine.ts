import {
  CliError,
  extractGraphQLMessage,
  handleError,
  isClientError,
} from "./errors.ts"

const encoder = new TextEncoder()

type JsonErrorPayload = {
  error: {
    type: string
    message: string
    suggestion?: string
  }
}

export function writeJson(payload: unknown): void {
  Deno.stdout.writeSync(encoder.encode(`${JSON.stringify(payload)}\n`))
}

export function writeJsonError(error: unknown): void {
  const payload: JsonErrorPayload = {
    error: buildJsonError(error),
  }
  Deno.stderr.writeSync(encoder.encode(`${JSON.stringify(payload)}\n`))
}

export function handleCommandError(
  error: unknown,
  options?: { json?: boolean; context?: string },
): never {
  if (options?.json) {
    writeJsonError(error)
    Deno.exit(1)
  }

  handleError(error, options?.context)
}

function buildJsonError(
  error: unknown,
): JsonErrorPayload["error"] {
  if (error instanceof CliError) {
    return {
      type: error.name,
      message: error.userMessage,
      ...(error.suggestion ? { suggestion: error.suggestion } : {}),
    }
  }

  if (isClientError(error)) {
    return {
      type: "GraphQLError",
      message: extractGraphQLMessage(error),
    }
  }

  if (error instanceof Error) {
    return {
      type: error.name || "Error",
      message: error.message,
    }
  }

  return {
    type: "UnknownError",
    message: String(error),
  }
}
