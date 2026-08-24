/**
 * The Observatory's contemplative frameworks.
 *
 * Three layers, each doing a job the others cannot:
 *
 *   doctrine  — the rules, named and versioned, each with its rationale and an
 *               honest declaration of how (or whether) it is enforced
 *   schema    — the output contract, which makes several rules unbreakable
 *   guard     — deterministic validation of the finished text against the
 *               computed findings
 *
 * The point of the arrangement is that a rule and its enforcement live next to
 * each other. A framework that exists only as prose inside a prompt cannot be
 * tested, cannot be varied per reading type, and quietly stops being obeyed.
 */

export * from "./doctrine";
export * from "./koshas";
export * from "./voice";
export * from "./schema";
export * from "./guard";
export * from "./compose";
