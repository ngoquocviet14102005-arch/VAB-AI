/**
 * Phase 5A — Organization Hierarchy Helpers
 *
 * Cycle-safe traversal helpers for the org unit tree.
 * Pure functions, no I/O, no database imports.
 */

import type { OrgUnitNode } from "./types";

/**
 * Build a lookup map from an array of org unit nodes.
 * O(n) construction; use for repeated queries on the same tree snapshot.
 */
export function buildOrgUnitMap(units: readonly OrgUnitNode[]): Map<string, OrgUnitNode> {
  const map = new Map<string, OrgUnitNode>();
  for (const unit of units) map.set(unit.id, unit);
  return map;
}

/**
 * Get all ancestors (parent chain) of an org unit, from immediate parent to root.
 * Cycle-safe: stops if a visited ID is revisited.
 *
 * @param unitId  - The org unit to start from.
 * @param unitMap - Pre-built lookup map of all org units.
 * @returns Array of ancestor OrgUnitNodes, closest parent first.
 */
export function getAncestors(unitId: string, unitMap: Map<string, OrgUnitNode>): OrgUnitNode[] {
  const visited = new Set<string>();
  const ancestors: OrgUnitNode[] = [];
  let current = unitMap.get(unitId);
  while (current?.parentId) {
    if (visited.has(current.parentId)) break; // cycle protection
    visited.add(current.parentId);
    const parent = unitMap.get(current.parentId);
    if (!parent) break;
    ancestors.push(parent);
    current = parent;
  }
  return ancestors;
}

/**
 * Get all descendants (children, grandchildren, etc.) of an org unit.
 * Cycle-safe: stops if a visited ID is revisited.
 *
 * @param unitId  - The root of the subtree.
 * @param unitMap - Pre-built lookup map of all org units.
 * @returns Array of all descendant OrgUnitNodes.
 */
export function getDescendants(unitId: string, unitMap: Map<string, OrgUnitNode>): OrgUnitNode[] {
  const visited = new Set<string>();
  const queue = [unitId];
  const descendants: OrgUnitNode[] = [];
  while (queue.length) {
    const current = queue.shift()!;
    if (visited.has(current)) continue; // cycle protection
    visited.add(current);
    for (const unit of unitMap.values()) {
      if (unit.parentId === current && !visited.has(unit.id)) {
        descendants.push(unit);
        queue.push(unit.id);
      }
    }
  }
  return descendants;
}

/**
 * Returns the set of all descendant IDs (not including the root itself).
 */
export function getDescendantIds(unitId: string, unitMap: Map<string, OrgUnitNode>): Set<string> {
  return new Set(getDescendants(unitId, unitMap).map((u) => u.id));
}

/**
 * Returns true if candidateId is a descendant of rootId.
 * Cycle-safe.
 */
export function isDescendant(
  candidateId: string,
  rootId: string,
  unitMap: Map<string, OrgUnitNode>
): boolean {
  if (candidateId === rootId) return false; // self is not a descendant
  const visited = new Set<string>();
  let current = unitMap.get(candidateId);
  while (current?.parentId) {
    if (visited.has(current.parentId)) return false; // cycle protection
    visited.add(current.parentId);
    if (current.parentId === rootId) return true;
    current = unitMap.get(current.parentId);
  }
  return false;
}

/**
 * Evaluates whether a user's orgUnitId passes an org scope check against
 * a set of allowed org unit IDs, given the policy's includeDescendants setting.
 *
 * @param userOrgUnitId      - The org unit the user belongs to.
 * @param allowedOrgUnitIds  - Org units the policy permits.
 * @param includeDescendants - If true, descendants of allowed units also pass.
 * @param unitMap            - Pre-built org unit lookup map.
 */
export function matchesOrgScope(
  userOrgUnitId: string,
  allowedOrgUnitIds: readonly string[],
  includeDescendants: boolean,
  unitMap: Map<string, OrgUnitNode>
): boolean {
  if (allowedOrgUnitIds.includes(userOrgUnitId)) return true;
  if (!includeDescendants) return false;
  // Check whether userOrgUnitId is a descendant of any allowed unit
  for (const allowedId of allowedOrgUnitIds) {
    if (isDescendant(userOrgUnitId, allowedId, unitMap)) return true;
  }
  return false;
}
