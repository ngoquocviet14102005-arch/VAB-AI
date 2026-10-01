import type { AuthenticatedUser } from "@/modules/auth/domain/types";

export interface RetrievalScope {
  userId: string;
  roleCodes: string[];
  departmentIds: string[];
  activeOnly: true;
  aiProcessingAllowedOnly: true;
  indexReadyOnly: true;
  excludeExpired: true;
}

/** Mandatory pre-semantic-search scope. Future vector stores must accept this contract. */
export function buildRetrievalScope(user: AuthenticatedUser): RetrievalScope {
  return {
    userId: user.id,
    roleCodes: [...user.roles],
    departmentIds: [...user.departmentIds],
    activeOnly: true,
    aiProcessingAllowedOnly: true,
    indexReadyOnly: true,
    excludeExpired: true
  };
}

export { getAuthorizedKnowledgeScope, getRetrievableChunksScope } from "./retrieval-repository";
