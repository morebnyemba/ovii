import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export interface Beneficiary {
  id: string;
  name: string;
  phone: string;
  createdAt: string;
}

interface BeneficiaryState {
  /** Saved contacts, keyed by the owner's user id so shared devices don't mix lists. */
  byUser: Record<string, Beneficiary[]>;
  add: (userId: string | number, b: Omit<Beneficiary, 'id' | 'createdAt'>) => void;
  remove: (userId: string | number, id: string) => void;
}

/**
 * Saved payees. Stored on this device only — there is no beneficiaries API yet.
 */
export const useBeneficiaryStore = create<BeneficiaryState>()(
  persist(
    (set) => ({
      byUser: {},
      add: (userId, b) =>
        set((state) => {
          const key = String(userId);
          const list = state.byUser[key] ?? [];
          if (list.some((x) => x.phone === b.phone)) return state;
          const item: Beneficiary = {
            ...b,
            id: typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}`,
            createdAt: new Date().toISOString(),
          };
          return { byUser: { ...state.byUser, [key]: [item, ...list] } };
        }),
      remove: (userId, id) =>
        set((state) => {
          const key = String(userId);
          return { byUser: { ...state.byUser, [key]: (state.byUser[key] ?? []).filter((x) => x.id !== id) } };
        }),
    }),
    { name: 'ovii-beneficiaries', storage: createJSONStorage(() => localStorage) }
  )
);
