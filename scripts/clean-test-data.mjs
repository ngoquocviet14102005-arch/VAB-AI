import postgres from "postgres";

export async function cleanSyntheticTestData(options = { verbose: true }) {
  const url = process.env.DATABASE_URL;
  if (!url) {
    if (options.verbose) console.warn("DATABASE_URL is not set; skipping test data cleanup.");
    return;
  }
  const sql = postgres(url, { max: 1 });

  try {
    // 0. Delete only Phase 5D synthetic delegations created by Playwright.
    const deletedDelegations = await sql`
      delete from temporary_delegations
      where reason like 'E2E Phase 5D %'
      returning id
    `;
    if (options.verbose) {
      console.log(`[Clean] Deleted ${deletedDelegations.length} synthetic delegations.`);
    }

    // 1. Delete citations referencing synthetic E2E test documents
    const syntheticDocIds = sql`select id from documents where title like 'Synthetic E2E SOP %'`;
    await sql`
      delete from case_citations
      where citation_id in (select id from citations where document_id in (${syntheticDocIds}))
    `;
    await sql`
      delete from citations
      where document_id in (${syntheticDocIds})
    `;

    // 2. Delete synthetic E2E documents
    const deletedDocs = await sql`
      delete from documents
      where title like 'Synthetic E2E SOP %'
      returning id, title
    `;
    if (options.verbose) {
      console.log(`[Clean] Deleted ${deletedDocs.length} synthetic E2E documents.`);
    }

    // 3. Delete synthetic test cases
    const deletedCases = await sql`
      delete from cases
      where title = 'E2E identity review' or title like 'Mobile audit %'
      returning id, reference
    `;
    if (options.verbose) {
      console.log(`[Clean] Deleted ${deletedCases.length} synthetic cases.`);
    }

    // 4. Delete empty abandoned conversations (no user messages)
    const deletedEmptyConvs = await sql`
      delete from conversations c
      where not exists (
        select 1 from messages m where m.conversation_id = c.id and m.role = 'USER'
      )
      returning id
    `;
    if (options.verbose) {
      console.log(`[Clean] Deleted ${deletedEmptyConvs.length} empty abandoned conversations.`);
    }

    // 5. Delete synthetic repeated E2E test conversations
    // We target conversations whose title matches automated test questions
    const deletedTestConvs = await sql`
      delete from conversations c
      where c.title in (
        'How do I verify identity evidence?',
        'Bạn có thể làm gì?',
        'Hội thoại mới'
      )
      returning id, title
    `;
    if (options.verbose) {
      console.log(`[Clean] Deleted ${deletedTestConvs.length} synthetic E2E test conversations.`);
    }
  } catch (error) {
    console.error("[Clean] Error during synthetic test cleanup:", error);
  } finally {
    await sql.end({ timeout: 5 });
  }
}

// If executed directly:
if (process.argv[1]?.endsWith("clean-test-data.mjs")) {
  await cleanSyntheticTestData({ verbose: true });
}
