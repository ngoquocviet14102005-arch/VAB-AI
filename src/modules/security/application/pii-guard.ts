import "server-only";
import type { Source } from "@/modules/rag/application/answer";
import {
  type PiiGuardAdapter,
  type PiiGuardResult,
  type PiiGuardOptions,
  PiiGuardError,
  getPiiGuardAdapter,
  isPresidioAvailable,
  NoopPiiGuardAdapter,
  PresidioPiiGuardAdapter
} from "../infrastructure/presidio-guard";

export {
  type PiiGuardAdapter,
  type PiiGuardResult,
  type PiiGuardOptions,
  PiiGuardError,
  getPiiGuardAdapter,
  isPresidioAvailable,
  NoopPiiGuardAdapter,
  PresidioPiiGuardAdapter
};

export interface OutboundPayload<S extends Source = Source> {
  query: string;
  sources: S[];
  history?: string[];
  attachments?: string[];
}

export interface MaskedOutboundPayload<S extends Source = Source> {
  query: string;
  sources: S[];
  history?: string[];
  attachments?: string[];
  diagnostics: {
    guardEngine: "presidio" | "off";
    fallbackUsed: boolean;
    totalEntitiesDetected: number;
    processingLatencyMs: number;
    entityTypes?: string[];
  };
}

/**
 * Masks text crossing the external provider boundary without mutating
 * canonical stored documents, document IDs, chunk IDs, versions, or citation references.
 *
 * Security Order:
 *   query -> retrieve authorized chunks -> [maskOutboundPayload] -> external provider -> grounding
 */
export async function maskOutboundPayload<S extends Source = Source>(
  guard: PiiGuardAdapter,
  payload: OutboundPayload<S>
): Promise<MaskedOutboundPayload<S>> {
  if (guard.maskBatch) {
    const items: { text: string; apply: (res: PiiGuardResult) => void }[] = [];

    let maskedQuery = payload.query;
    items.push({
      text: payload.query,
      apply: (res) => {
        maskedQuery = res.maskedText;
      }
    });

    const maskedSources: S[] = payload.sources.map((s) => ({ ...s }));
    for (let i = 0; i < payload.sources.length; i++) {
      const s = payload.sources[i];
      items.push({
        text: s.content,
        apply: (res) => {
          maskedSources[i].content = res.maskedText;
        }
      });
      if (s.title) {
        items.push({
          text: s.title,
          apply: (res) => {
            maskedSources[i].title = res.maskedText;
          }
        });
      }
      if (s.heading) {
        items.push({
          text: s.heading,
          apply: (res) => {
            maskedSources[i].heading = res.maskedText;
          }
        });
      }
    }

    let maskedHistory: string[] | undefined;
    if (payload.history?.length) {
      maskedHistory = [...payload.history];
      for (let i = 0; i < payload.history.length; i++) {
        const h = payload.history[i];
        const idx = i;
        items.push({
          text: h,
          apply: (res) => {
            maskedHistory![idx] = res.maskedText;
          }
        });
      }
    }

    let maskedAttachments: string[] | undefined;
    if (payload.attachments?.length) {
      maskedAttachments = [...payload.attachments];
      for (let i = 0; i < payload.attachments.length; i++) {
        const att = payload.attachments[i];
        const idx = i;
        items.push({
          text: att,
          apply: (res) => {
            maskedAttachments![idx] = res.maskedText;
          }
        });
      }
    }

    const batchResults = await guard.maskBatch(items.map((it) => it.text));
    let totalEntitiesDetected = 0;
    let totalLatencyMs = 0;
    const entityTypesSet = new Set<string>();

    for (let i = 0; i < items.length; i++) {
      const res = batchResults[i];
      for (const ent of res.detectedEntities) {
        if (ent.entityType) entityTypesSet.add(ent.entityType);
      }
      totalEntitiesDetected += res.detectedEntities.length;
      totalLatencyMs = Math.max(totalLatencyMs, res.processingLatencyMs);
      items[i].apply(res);
    }

    return {
      query: maskedQuery,
      sources: maskedSources,
      history: maskedHistory,
      attachments: maskedAttachments,
      diagnostics: {
        guardEngine: guard.engineName,
        fallbackUsed: false,
        totalEntitiesDetected,
        processingLatencyMs: Math.round(totalLatencyMs),
        entityTypes: Array.from(entityTypesSet)
      }
    };
  }

  let totalEntitiesDetected = 0;
  let totalLatencyMs = 0;
  const entityTypesSet = new Set<string>();

  // 1. Mask user query
  const queryRes = await guard.mask(payload.query);
  for (const ent of queryRes.detectedEntities) {
    if (ent.entityType) entityTypesSet.add(ent.entityType);
  }
  totalEntitiesDetected += queryRes.detectedEntities.length;
  totalLatencyMs += queryRes.processingLatencyMs;

  // 2. Mask outbound sources
  const maskedSources: S[] = await Promise.all(
    payload.sources.map(async (s) => {
      const contentRes = await guard.mask(s.content);
      for (const ent of contentRes.detectedEntities) {
        if (ent.entityType) entityTypesSet.add(ent.entityType);
      }
      totalEntitiesDetected += contentRes.detectedEntities.length;
      totalLatencyMs += contentRes.processingLatencyMs;

      let maskedTitle = s.title;
      if (s.title) {
        const titleRes = await guard.mask(s.title);
        for (const ent of titleRes.detectedEntities) {
          if (ent.entityType) entityTypesSet.add(ent.entityType);
        }
        maskedTitle = titleRes.maskedText;
        totalEntitiesDetected += titleRes.detectedEntities.length;
      }

      let maskedHeading = s.heading;
      if (s.heading) {
        const hRes = await guard.mask(s.heading);
        for (const ent of hRes.detectedEntities) {
          if (ent.entityType) entityTypesSet.add(ent.entityType);
        }
        maskedHeading = hRes.maskedText;
        totalEntitiesDetected += hRes.detectedEntities.length;
      }

      return {
        ...s,
        content: contentRes.maskedText,
        title: maskedTitle,
        heading: maskedHeading
      };
    })
  );

  // 3. Mask history if present
  let maskedHistory = payload.history;
  if (payload.history?.length) {
    maskedHistory = await Promise.all(
      payload.history.map(async (h) => {
        const res = await guard.mask(h);
        for (const ent of res.detectedEntities) {
          if (ent.entityType) entityTypesSet.add(ent.entityType);
        }
        totalEntitiesDetected += res.detectedEntities.length;
        totalLatencyMs += res.processingLatencyMs;
        return res.maskedText;
      })
    );
  }

  // 4. Mask attachments if present
  let maskedAttachments = payload.attachments;
  if (payload.attachments?.length) {
    maskedAttachments = await Promise.all(
      payload.attachments.map(async (att) => {
        const res = await guard.mask(att);
        for (const ent of res.detectedEntities) {
          if (ent.entityType) entityTypesSet.add(ent.entityType);
        }
        totalEntitiesDetected += res.detectedEntities.length;
        totalLatencyMs += res.processingLatencyMs;
        return res.maskedText;
      })
    );
  }

  return {
    query: queryRes.maskedText,
    sources: maskedSources,
    history: maskedHistory,
    attachments: maskedAttachments,
    diagnostics: {
      guardEngine: guard.engineName,
      fallbackUsed: false,
      totalEntitiesDetected,
      processingLatencyMs: Math.round(totalLatencyMs),
      entityTypes: Array.from(entityTypesSet)
    }
  };
}
