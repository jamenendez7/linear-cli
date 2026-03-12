import { snapshotTest } from "@cliffy/testing"
import { commentCommand } from "../../../src/commands/agent/comment.ts"
import {
  commonDenoArgs,
  setupMockLinearServer,
} from "../../utils/test-helpers.ts"

await snapshotTest({
  name: "Agent Comment Command - Help Text",
  meta: import.meta,
  colors: false,
  args: ["--help"],
  denoArgs: commonDenoArgs,
  async fn() {
    await commentCommand.parse()
  },
})

await snapshotTest({
  name: "Agent Comment Command - JSON Output",
  meta: import.meta,
  colors: false,
  args: ["AUD-123", "Validado por auditoria", "--json"],
  denoArgs: commonDenoArgs,
  async fn() {
    const { cleanup } = await setupMockLinearServer([
      {
        queryName: "AddAgentComment",
        variables: {
          issueId: "AUD-123",
          body: "Validado por auditoria",
        },
        response: {
          data: {
            commentCreate: {
              success: true,
              comment: {
                id: "comment-123",
                url: "https://linear.app/audit/issue/AUD-123#comment-123",
              },
            },
          },
        },
      },
    ])

    try {
      await commentCommand.parse()
    } finally {
      await cleanup()
    }
  },
})

await snapshotTest({
  name: "Agent Comment Command - Missing Message JSON Error",
  meta: import.meta,
  colors: false,
  canFail: true,
  args: ["AUD-123", "--json"],
  denoArgs: commonDenoArgs,
  async fn() {
    await commentCommand.parse()
  },
})
