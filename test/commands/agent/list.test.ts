import { snapshotTest } from "@cliffy/testing"
import { listCommand } from "../../../src/commands/agent/list.ts"
import {
  commonDenoArgs,
  setupMockLinearServer,
} from "../../utils/test-helpers.ts"

await snapshotTest({
  name: "Agent List Command - Help Text",
  meta: import.meta,
  colors: false,
  args: ["--help"],
  denoArgs: commonDenoArgs,
  async fn() {
    await listCommand.parse()
  },
})

await snapshotTest({
  name: "Agent List Command - JSON Output",
  meta: import.meta,
  colors: false,
  args: ["--status", "Audit Review", "--team", "AUD", "--json"],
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
                    id: "state-prd",
                    name: "PRD Ready",
                    type: "unstarted",
                    position: 1,
                  },
                  {
                    id: "state-audit",
                    name: "Audit Review",
                    type: "started",
                    position: 2,
                  },
                ],
              },
            },
          },
        },
      },
      {
        queryName: "ListIssuesByWorkflowStatus",
        variables: {
          filter: {
            team: { key: { eq: "AUD" } },
            state: { id: { eq: "state-audit" } },
          },
          first: 50,
        },
        response: {
          data: {
            issues: {
              nodes: [
                {
                  identifier: "AUD-200",
                  title: "Validar diferencias SUA vs nomina",
                  url: "https://linear.app/audit/issue/AUD-200",
                  state: { name: "Audit Review" },
                },
                {
                  identifier: "AUD-103",
                  title: "Revisar CFDI de nomina",
                  url: "https://linear.app/audit/issue/AUD-103",
                  state: { name: "Audit Review" },
                },
              ],
            },
          },
        },
      },
    ])

    try {
      await listCommand.parse()
    } finally {
      await cleanup()
    }
  },
})

await snapshotTest({
  name: "Agent List Command - Unknown Status JSON Error",
  meta: import.meta,
  colors: false,
  canFail: true,
  args: ["--status", "Missing", "--team", "AUD", "--json"],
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
                    id: "state-prd",
                    name: "PRD Ready",
                    type: "unstarted",
                    position: 1,
                  },
                  {
                    id: "state-audit",
                    name: "Audit Review",
                    type: "started",
                    position: 2,
                  },
                ],
              },
            },
          },
        },
      },
    ])

    try {
      await listCommand.parse()
    } finally {
      await cleanup()
    }
  },
})
