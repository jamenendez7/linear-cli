import { snapshotTest } from "@cliffy/testing"
import { moveCommand } from "../../../src/commands/agent/move.ts"
import {
  commonDenoArgs,
  setupMockLinearServer,
} from "../../utils/test-helpers.ts"

await snapshotTest({
  name: "Agent Move Command - Help Text",
  meta: import.meta,
  colors: false,
  args: ["--help"],
  denoArgs: commonDenoArgs,
  async fn() {
    await moveCommand.parse()
  },
})

await snapshotTest({
  name: "Agent Move Command - JSON Output",
  meta: import.meta,
  colors: false,
  args: ["AUD-123", "Hardening", "--json"],
  denoArgs: commonDenoArgs,
  async fn() {
    const { cleanup } = await setupMockLinearServer([
      {
        queryName: "GetWorkflowStates",
        variables: { teamKey: "AUD" },
        response: {
          data: {
            team: {
              states: {
                nodes: [
                  {
                    id: "state-hardening",
                    name: "Hardening",
                    type: "started",
                    position: 5,
                  },
                ],
              },
            },
          },
        },
      },
      {
        queryName: "MoveIssueToWorkflowStatus",
        variables: {
          id: "AUD-123",
          stateId: "state-hardening",
        },
        response: {
          data: {
            issueUpdate: {
              success: true,
              issue: {
                identifier: "AUD-123",
                title: "Consolidar layout de conciliacion",
                url: "https://linear.app/audit/issue/AUD-123",
                state: {
                  name: "Hardening",
                },
              },
            },
          },
        },
      },
    ])

    try {
      await moveCommand.parse()
    } finally {
      await cleanup()
    }
  },
})

await snapshotTest({
  name: "Agent Move Command - Missing Status JSON Error",
  meta: import.meta,
  colors: false,
  canFail: true,
  args: ["AUD-123", "--json"],
  denoArgs: commonDenoArgs,
  async fn() {
    await moveCommand.parse()
  },
})
