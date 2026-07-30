# Security Specification & Threat Model (Zero-Trust ABAC)

This security specification outlines the data invariants, threat model, and "Dirty Dozen" malicious test payloads used to harden access rules for the SmartConsult system.

## 1. Data Invariants

1. **User Identity Invariant**: Users may only create, update, or read analysis document records where the `consultantId` matches their authenticated Firebase UID, unless they are granted the `ADMIN` role.
2. **Role Immutability Invariant**: Standard users are forbidden from self-assigning or changing their role to `ADMIN` during creation or update. Privilege escalation must be rejected.
3. **Data Integrity & Type Safety**: Analysis metadata fields (status, clientName, responses) must strictly conform to typed bounds to prevent resource poisoning or denial-of-service via oversized data.
4. **Temporal Consistency**: The platform records metadata matching the consultant and state.

---

## 2. The "Dirty Dozen" Payloads (Threat Matrix)

The following malicious scenarios represent potential vulnerabilities that our security rule set is mathematically guaranteed to prevent:

1. **Self-Escalation Model**: Registering a profile under `/users/{auth.uid}` with `role: "ADMIN"`.
2. **Ghost Fields Injection**: Adding an unwhitelisted field `isPremiumModel: true` on an analysis.
3. **Identity Spoofing (Create)**: Creating a report with `consultantId` pointing to another user.
4. **Identity Hijacking (Update)**: Modifying an existing report's `consultantId` to transfer ownership.
5. **Admin Access Leak**: Unauthorized user attempting to list all items under `/users/`.
6. **Path Variable Poisoning**: Creating documents with multi-kilobyte characters in `analysisId`.
7. **Cross-Tenant Read**: Listing all reports via `list` query without restricted owner context.
8. **Invalid State Transition**: Transitioning status to draft after completion.
9. **Malicious Payload Types**: Submitting raw numbers where arrays/maps are expected (e.g. `answers: "not_a_map"`).
10. **Orphaned Sibling Creation**: Attempting to bypass validations and write standalone nested schema objects.
11. **Spoofed User Registration**: Unauthorized users creating a profile with mismatching `uid` in body.
12. **PII Data Extraction**: Accessing high-contrast users private directory profiles for scraping names.

---

## 3. Real-World Rule Verification Spec

The firestore security rules define global validators `isValidUser` and `isValidAnalysis` to isolate access. No operations outside the specified schema are allowed under any circumstances.
