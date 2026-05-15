export type GoalStatus = 'active' | 'completed' | 'cancelled';

export interface Goal {
  id: string;
  userId: string;
  name: string;
  description?: string;
  targetAmount: number;
  currentAmount: number;
  deadline: Date | string;
  status: GoalStatus;
  icon: string;
  color: string;
  createdAt: Date;
}
