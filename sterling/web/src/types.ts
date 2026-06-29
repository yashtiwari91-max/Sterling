// The shape of the Sterling finance document. The UI is the source of truth
// for this structure; these types describe it for the storage/API layers.

export interface Txn {
  id: string;
  date: string;        // YYYY-MM-DD
  amount: number;
  category: string;
  source?: string;     // income
  merchant?: string;   // expense
  method?: string;
  notes?: string;
}

export interface Investments {
  pension: any[];
  sipp: any[];
  isa: any[];
  gia: any[];
  crypto: any[];
  savings: any[];
}

export interface Bill { id: string; name: string; amount: number; dueDay: number; category?: string; }
export interface Goal { id: string; name: string; target: number; saved: number; deadline?: string; }

export interface FinanceDoc {
  income: Txn[];
  expenses: Txn[];
  investments: Investments;
  budgets: Record<string, number>;
  bills: Bill[];
  goals: Goal[];
  customExpenseCategories: string[];
  settings: { theme: "dark" | "light" };
  _sample?: boolean;
}

export interface User { id: string; email: string; createdAt: string; }
