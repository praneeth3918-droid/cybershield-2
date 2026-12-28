/**
 * Deterministic Log ID Citation Validator for CyberShield 2.0.
 * Verifies every cited log ID against the original JSON logs for the active
 * scenario before the Evidence Auditor is ever invoked.
 */
export function verifyLogCitations(citedIds, scenarioLogs) {
  const validLogMap = new Map(
    Array.isArray(scenarioLogs)
      ? scenarioLogs.map((log) => [String(log.id).trim().toUpperCase(), log])
      : []
  );

  const uniqueCited = Array.from(
    new Set(
      (Array.isArray(citedIds) ? citedIds : [])
        .map((id) => String(id).trim().toUpperCase())
        .filter(Boolean)
    )
  );

  const verifiedIds = [];
  const invalidIds = [];

  for (const id of uniqueCited) {
    if (validLogMap.has(id)) {
      verifiedIds.push(id);
    } else {
      invalidIds.push(id);
    }
  }

  return {
    allValid: invalidIds.length === 0,
    totalCited: uniqueCited.length,
    verifiedCount: verifiedIds.length,
    invalidCount: invalidIds.length,
    verifiedIds,
    invalidIds,
  };
}
