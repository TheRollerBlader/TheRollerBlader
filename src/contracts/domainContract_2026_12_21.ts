export interface ProfileAutomationMetadata {
  version: string;
  lastSynced: string;
  activeArchetype: string;
  status: 'active' | 'pending' | 'deprecated';
}

export interface DeveloperProfileContract {
  id: string;
  handle: string;
  repository: string;
  metadata: ProfileAutomationMetadata;
  tags: string[];
}

export function validateProfileContract(data: unknown): data is DeveloperProfileContract {
  if (typeof data !== 'object' || data === null) {
    return false;
  }
  const candidate = data as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.handle === 'string' &&
    typeof candidate.repository === 'string' &&
    typeof candidate.metadata === 'object' &&
    candidate.metadata !== null &&
    Array.isArray(candidate.tags)
  );
}
