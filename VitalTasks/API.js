/* =========================================
   VITALTASKS: NAMES IN ONE PLACE
   If a Supabase function or a Firestore collection has a different
   name in your project, change it here. Nothing else needs editing.
========================================= */

import { db } from "./helpers.js";

export { db };

export {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Firestore collections
export const COL = {
  tasks: "tasks",
  submissions: "submissions",
  appeals: "appeals",
};

// Supabase edge functions (each is called with supabaseRequest)
export const FN = {
  createTask: "create-task",
  cancelTask: "cancel-task",
  submitProof: "submit-proof",
  reviewSubmission: "review-submission",
  appeal: "appeal-submission",
  getWallet: "get-wallet",
  adminReviewTask: "admin-review-task",
  adminResolveAppeal: "admin-resolve-appeal",
};

// Turns a Firestore result into a plain list: [{ id, ...fields }]
export function docsToList(snapshot) {
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
}
