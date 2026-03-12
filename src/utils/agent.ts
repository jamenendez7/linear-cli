import { gql } from "../__codegen__/gql.ts"
import type { IssueFilter } from "../__codegen__/graphql.ts"
import { getGraphQLClient } from "./graphql.ts"
import { getIssueIdentifier, getTeamKey, getWorkflowStates } from "./linear.ts"
import { CliError, NotFoundError, ValidationError } from "./errors.ts"

export type MinimalIssue = {
  identifier: string
  title: string
  status: string
  url: string
}

export type CommentResult = {
  identifier: string
  commentId: string
  url: string
}

export async function requireIssueIdentifier(
  providedId: string | undefined,
): Promise<string> {
  const identifier = await getIssueIdentifier(providedId)
  if (!identifier) {
    throw new ValidationError(
      "Issue ID is required",
      { suggestion: "Provide an issue ID like 'AUD-123'." },
    )
  }
  return identifier
}

export function requireTeamKey(
  providedTeamKey?: string,
): string {
  const teamKey = providedTeamKey || getTeamKey()
  if (!teamKey) {
    throw new ValidationError(
      "Team key is required",
      {
        suggestion: "Use --team or configure team_id in .linear.toml.",
      },
    )
  }
  return teamKey
}

export async function getMinimalIssue(
  issueId: string,
): Promise<MinimalIssue> {
  const query = gql(/* GraphQL */ `
    query GetMinimalIssue($id: String!) {
      issue(id: $id) {
        identifier
        title
        url
        state {
          name
        }
      }
    }
  `)

  const client = getGraphQLClient()
  const data = await client.request(query, { id: issueId })
  if (!data.issue) {
    throw new NotFoundError("Issue", issueId)
  }

  return mapIssue(data.issue)
}

export async function listIssuesByStatus(
  teamKey: string,
  status: string,
  limit?: number,
): Promise<MinimalIssue[]> {
  const workflowState = await getWorkflowStateByExactName(teamKey, status)
  const query = gql(/* GraphQL */ `
    query ListIssuesByWorkflowStatus($filter: IssueFilter!, $first: Int) {
      issues(filter: $filter, first: $first) {
        nodes {
          identifier
          title
          url
          state {
            name
          }
        }
      }
    }
  `)

  const filter: IssueFilter = {
    team: { key: { eq: teamKey } },
    state: { id: { eq: workflowState.id } },
  }

  const client = getGraphQLClient()
  const data = await client.request(query, {
    filter,
    first: limit,
  })

  return (data.issues?.nodes || [])
    .map(mapIssue)
    .sort((a, b) => a.identifier.localeCompare(b.identifier))
}

export async function moveIssueToStatus(
  issueId: string,
  status: string,
): Promise<MinimalIssue> {
  const teamKey = extractTeamKey(issueId)
  const workflowState = await getWorkflowStateByExactName(teamKey, status)

  const mutation = gql(/* GraphQL */ `
    mutation MoveIssueToWorkflowStatus($id: String!, $stateId: String!) {
      issueUpdate(id: $id, input: { stateId: $stateId }) {
        success
        issue {
          identifier
          title
          url
          state {
            name
          }
        }
      }
    }
  `)

  const client = getGraphQLClient()
  const data = await client.request(mutation, {
    id: issueId,
    stateId: workflowState.id,
  })

  if (!data.issueUpdate.success) {
    throw new CliError("Issue move failed")
  }

  if (!data.issueUpdate.issue) {
    throw new CliError("Issue move failed - no issue returned")
  }

  return mapIssue(data.issueUpdate.issue)
}

export async function addCommentToIssue(
  issueId: string,
  message: string,
): Promise<CommentResult> {
  const trimmedMessage = message.trim()
  if (!trimmedMessage) {
    throw new ValidationError(
      "Comment message cannot be empty",
      { suggestion: "Provide a non-empty comment message." },
    )
  }

  const mutation = gql(/* GraphQL */ `
    mutation AddAgentComment($issueId: String!, $body: String!) {
      commentCreate(input: { issueId: $issueId, body: $body }) {
        success
        comment {
          id
          url
        }
      }
    }
  `)

  const client = getGraphQLClient()
  const data = await client.request(mutation, {
    issueId,
    body: trimmedMessage,
  })

  if (!data.commentCreate.success) {
    throw new CliError("Comment creation failed")
  }

  if (!data.commentCreate.comment) {
    throw new CliError("Comment creation failed - no comment returned")
  }

  return {
    identifier: issueId,
    commentId: data.commentCreate.comment.id,
    url: data.commentCreate.comment.url,
  }
}

async function getWorkflowStateByExactName(
  teamKey: string,
  status: string,
): Promise<{ id: string; name: string }> {
  const trimmedStatus = status.trim()
  if (!trimmedStatus) {
    throw new ValidationError(
      "Status is required",
      { suggestion: "Provide an exact workflow status name." },
    )
  }

  const states = await getWorkflowStates(teamKey)
  const match = states.find((state) =>
    state.name.toLowerCase() === trimmedStatus.toLowerCase()
  )

  if (!match) {
    throw new ValidationError(
      `Workflow status not found: ${status}`,
      {
        suggestion: `Available statuses: ${
          states.map((state) => state.name).join(", ")
        }`,
      },
    )
  }

  return {
    id: match.id,
    name: match.name,
  }
}

function extractTeamKey(issueId: string): string {
  const match = issueId.match(/^([A-Z0-9]+)-[1-9][0-9]*$/i)
  if (!match) {
    throw new ValidationError(
      `Invalid issue ID: ${issueId}`,
      { suggestion: "Use an issue ID like 'AUD-123'." },
    )
  }

  return match[1].toUpperCase()
}

function mapIssue(issue: {
  identifier: string
  title: string
  url: string
  state: { name: string }
}): MinimalIssue {
  return {
    identifier: issue.identifier,
    title: issue.title,
    status: issue.state.name,
    url: issue.url,
  }
}
