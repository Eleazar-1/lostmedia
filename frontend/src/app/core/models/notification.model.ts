import { ItemSummary } from './item.model';

export type NotificationType = 'MATCH';

export interface AppNotification {
  id: number;
  type: NotificationType;
  read: boolean;
  createdAt: string;
  /** Publicación nueva que ha provocado el aviso. */
  item: ItemSummary;
  /** Publicación propia con la que coincide. */
  relatedItemId: number | null;
  relatedItemTitle: string | null;
}
