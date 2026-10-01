export interface RerankerBenchmarkCase {
  id: string;
  query: string;
  candidates: Array<{
    id: string;
    content: string;
    documentType: string;
    version: number;
    relevant: boolean; // explicit relevance judgment
    distractor_type?: string; // "lexical" | "version_stale" | "wrong_dept" | "ambiguous"
  }>;
  expectedRelevantIds: string[]; // IDs of truly relevant chunks
  notes: string;
}

export const rerankerBenchmarkDataset: RerankerBenchmarkCase[] = [
  {
    id: "case-lexical-1",
    query: "What is the maximum loan limit for unsecured personal loans?",
    candidates: [
      {
        id: "c1",
        content: "Unsecured personal loans have a maximum loan limit of 500,000,000 VND.",
        documentType: "policy",
        version: 2,
        relevant: true
      },
      {
        id: "c2",
        content:
          "Secured loans have a maximum limit of 5,000,000,000 VND. Personal loans without security are different.",
        documentType: "policy",
        version: 1,
        relevant: false,
        distractor_type: "lexical"
      },
      {
        id: "c3",
        content: "The maximum limit for business loans is up to 10 billion VND.",
        documentType: "policy",
        version: 1,
        relevant: false,
        distractor_type: "lexical"
      }
    ],
    expectedRelevantIds: ["c1"],
    notes: "Lexical distractor: uses same words but for different loan types."
  },
  {
    id: "case-stale-1",
    query: "What is the interest rate for 12-month savings accounts?",
    candidates: [
      {
        id: "c1",
        content: "Effective from Jan 2024, the 12-month savings account interest rate is 5.5% p.a.",
        documentType: "rate_card",
        version: 3,
        relevant: true
      },
      {
        id: "c2",
        content:
          "The interest rate for 12-month savings accounts is 6.5% p.a. (Superseded Dec 2023)",
        documentType: "rate_card",
        version: 2,
        relevant: false,
        distractor_type: "version_stale"
      },
      {
        id: "c3",
        content: "Historically, the 12-month savings account interest rate was 7.0% p.a. in 2022.",
        documentType: "rate_card",
        version: 1,
        relevant: false,
        distractor_type: "version_stale"
      }
    ],
    expectedRelevantIds: ["c1"],
    notes: "Stale version distractor: older rates that are no longer valid."
  },
  {
    id: "case-wrong-dept-1",
    query: "How to process a customer refund request?",
    candidates: [
      {
        id: "c1",
        content:
          "For retail customers, refund requests must be processed within 3 working days via the CRM portal.",
        documentType: "procedure",
        version: 1,
        relevant: true
      },
      {
        id: "c2",
        content:
          "Corporate banking refund requests are handled by the Treasury department and require approval from the CFO.",
        documentType: "procedure",
        version: 1,
        relevant: false,
        distractor_type: "wrong_dept"
      },
      {
        id: "c3",
        content:
          "Internal IT equipment refunds should be submitted through the procurement portal.",
        documentType: "procedure",
        version: 1,
        relevant: false,
        distractor_type: "wrong_dept"
      }
    ],
    expectedRelevantIds: ["c1"],
    notes:
      "Wrong department distractor: assumes retail unless specified, corporate/IT are distractors."
  },
  {
    id: "case-ambiguous-1",
    query: "Steps for account closure",
    candidates: [
      {
        id: "c1",
        content:
          "To close a retail bank account, verify the customer's ID, ensure zero balance, and submit the closure form in the core banking system.",
        documentType: "manual",
        version: 1,
        relevant: true
      },
      {
        id: "c2",
        content:
          "Account closure procedures for dormant accounts happen automatically after 24 months of inactivity.",
        documentType: "manual",
        version: 1,
        relevant: false,
        distractor_type: "ambiguous"
      },
      {
        id: "c3",
        content:
          "Month-end accounting closure requires all tellers to reconcile their cash drawers.",
        documentType: "manual",
        version: 1,
        relevant: false,
        distractor_type: "ambiguous"
      }
    ],
    expectedRelevantIds: ["c1"],
    notes: "Ambiguous terminology: 'account closure' vs 'accounting closure' vs 'dormant closure'."
  },
  {
    id: "case-multi-1",
    query: "What documents are required to open a corporate account?",
    candidates: [
      {
        id: "c1",
        content:
          "Opening a corporate account requires the Certificate of Business Registration and the Chief Accountant's appointment letter.",
        documentType: "checklist",
        version: 2,
        relevant: true
      },
      {
        id: "c2",
        content:
          "Additionally, corporate account opening requires valid IDs of all legal representatives.",
        documentType: "checklist",
        version: 2,
        relevant: true
      },
      {
        id: "c3",
        content: "Retail account opening only requires a valid National ID or Passport.",
        documentType: "checklist",
        version: 2,
        relevant: false,
        distractor_type: "lexical"
      }
    ],
    expectedRelevantIds: ["c1", "c2"],
    notes: "Multi-source relevance: both c1 and c2 are required to fully answer the query."
  },
  // Add more cases to reach 12-20
  {
    id: "case-lexical-2",
    query: "Fee for international wire transfer",
    candidates: [
      {
        id: "c1",
        content:
          "The fee for outward international wire transfers is 0.2% of the transfer amount, minimum $10.",
        documentType: "fee_schedule",
        version: 1,
        relevant: true
      },
      {
        id: "c2",
        content: "Domestic wire transfers are free of charge if done via mobile banking.",
        documentType: "fee_schedule",
        version: 1,
        relevant: false,
        distractor_type: "lexical"
      },
      {
        id: "c3",
        content: "Inward international wire transfers incur no fees from our bank.",
        documentType: "fee_schedule",
        version: 1,
        relevant: false,
        distractor_type: "lexical"
      }
    ],
    expectedRelevantIds: ["c1"],
    notes: "Lexical distractor: wire transfer fees for other types."
  },
  {
    id: "case-stale-2",
    query: "What is the minimum balance for a VIP account?",
    candidates: [
      {
        id: "c1",
        content: "As of 2024, the minimum balance to maintain a VIP account is 1,000,000,000 VND.",
        documentType: "policy",
        version: 2,
        relevant: true
      },
      {
        id: "c2",
        content: "The minimum balance for a VIP account is 500,000,000 VND. (Deprecated 2023)",
        documentType: "policy",
        version: 1,
        relevant: false,
        distractor_type: "version_stale"
      }
    ],
    expectedRelevantIds: ["c1"],
    notes: "Stale version."
  },
  {
    id: "case-wrong-dept-2",
    query: "How to reset login password?",
    candidates: [
      {
        id: "c1",
        content:
          "Customers can reset their mobile banking login password by tapping 'Forgot Password' on the app login screen.",
        documentType: "faq",
        version: 1,
        relevant: true
      },
      {
        id: "c2",
        content: "Employees must contact the IT Helpdesk to reset their Windows login password.",
        documentType: "internal_wiki",
        version: 1,
        relevant: false,
        distractor_type: "wrong_dept"
      }
    ],
    expectedRelevantIds: ["c1"],
    notes: "Wrong department (customer vs employee)."
  },
  {
    id: "case-ambiguous-2",
    query: "Card replacement fee",
    candidates: [
      {
        id: "c1",
        content: "The fee for replacing a lost debit card is 50,000 VND.",
        documentType: "fees",
        version: 1,
        relevant: true
      },
      {
        id: "c2",
        content: "Credit card replacement fee is 100,000 VND.",
        documentType: "fees",
        version: 1,
        relevant: false,
        distractor_type: "ambiguous"
      },
      {
        id: "c3",
        content: "Token card replacement fee is 200,000 VND.",
        documentType: "fees",
        version: 1,
        relevant: false,
        distractor_type: "ambiguous"
      }
    ],
    expectedRelevantIds: ["c1"],
    notes:
      "Ambiguous: usually assumes debit card if not specified, but this is a borderline case. Assuming debit."
  },
  {
    id: "case-multi-2",
    query: "What happens if a loan is late?",
    candidates: [
      {
        id: "c1",
        content:
          "If a loan payment is late by 10 days, a penalty interest rate of 150% of the normal rate will apply to the overdue amount.",
        documentType: "policy",
        version: 1,
        relevant: true
      },
      {
        id: "c2",
        content:
          "Late loans exceeding 90 days are classified as bad debt (Group 3) and reported to the credit bureau.",
        documentType: "policy",
        version: 1,
        relevant: true
      }
    ],
    expectedRelevantIds: ["c1", "c2"],
    notes: "Multi-source."
  },
  {
    id: "case-similar-procedures-1",
    query: "Procedure for ATM cash loading",
    candidates: [
      {
        id: "c1",
        content:
          "Branch staff must load ATM cash under dual control, verifying amounts against the cash loading manifest.",
        documentType: "procedure",
        version: 1,
        relevant: true
      },
      {
        id: "c2",
        content:
          "CIT (Cash-in-Transit) vendors loading off-site ATMs must scan the barcode on the cash cassettes.",
        documentType: "procedure",
        version: 1,
        relevant: false,
        distractor_type: "wrong_dept"
      }
    ],
    expectedRelevantIds: ["c1"],
    notes: "Similar procedures."
  },
  {
    id: "case-similar-procedures-2",
    query: "How to approve a loan exception?",
    candidates: [
      {
        id: "c1",
        content:
          "Loan exceptions for retail credit must be approved by the Branch Director up to 1 billion VND.",
        documentType: "procedure",
        version: 1,
        relevant: true
      },
      {
        id: "c2",
        content: "Loan exceptions for SME credit must go through the Regional Credit Committee.",
        documentType: "procedure",
        version: 1,
        relevant: false,
        distractor_type: "wrong_dept"
      }
    ],
    expectedRelevantIds: ["c1"],
    notes: "Similar procedures."
  },
  {
    id: "case-noise-1",
    query: "What is the swift code?",
    candidates: [
      {
        id: "c1",
        content: "The SWIFT code for VAB Bank is VABVVNVX.",
        documentType: "info",
        version: 1,
        relevant: true
      },
      {
        id: "c2",
        content: "VAB Bank offers swift and reliable services.",
        documentType: "marketing",
        version: 1,
        relevant: false,
        distractor_type: "lexical"
      },
      {
        id: "c3",
        content: "Swift action is required for fraud alerts.",
        documentType: "procedure",
        version: 1,
        relevant: false,
        distractor_type: "lexical"
      },
      {
        id: "c4",
        content: "Swift payment networks are used globally.",
        documentType: "info",
        version: 1,
        relevant: false,
        distractor_type: "lexical"
      }
    ],
    expectedRelevantIds: ["c1"],
    notes: "Single relevant chunk among noise."
  }
];
