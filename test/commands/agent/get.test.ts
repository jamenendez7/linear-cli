import { snapshotTest } from "@cliffy/testing"
import { getCommand } from "../../../src/commands/agent/get.ts"
import {
  commonDenoArgs,
  setupMockLinearServer,
} from "../../utils/test-helpers.ts"

await snapshotTest({
  name: "Agent Get Command - Help Text",
  meta: import.meta,
  colors: false,
  args: ["--help"],
  denoArgs: commonDenoArgs,
  async fn() {
    await getCommand.parse()
  },
})

await snapshotTest({
  name: "Agent Get Command - JSON Output",
  meta: import.meta,
  colors: false,
  args: ["AUD-123", "--json"],
  denoArgs: commonDenoArgs,
  async fn() {
    const { cleanup } = await setupMockLinearServer([
      {
        queryName: "GetMinimalIssue",
        variables: { id: "AUD-123" },
        response: {
          data: {
            issue: {
              identifier: "AUD-123",
              title: "Conciliar cuotas obrero patronales",
              url: "https://linear.app/audit/issue/AUD-123",
              state: {
                name: "Audit Review",
              },
            },
          },
        },
      },
    ])

    try {
      await getCommand.parse()
    } finally {
      await cleanup()
    }
  },
})

await snapshotTest({
  name: "Agent Get Command - Missing Issue ID JSON Error",
  meta: import.meta,
  colors: false,
  canFail: true,
  args: ["--json"],
  denoArgs: commonDenoArgs,
  async fn() {
    await getCommand.parse()
  },
})
