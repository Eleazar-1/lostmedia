import { PublicUser } from './user.model';

export type ItemStatus = 'AVAILABLE' | 'IN_RECOVERY' | 'RECOVERED' | 'ARCHIVED';

export interface ItemImage {
  id: number;
  url: string;
  primary: boolean;
  sortOrder: number;
}

export interface ItemSummary {
  id: number;
  title: string;
  category: string;
  categoryLabel: string;
  status: ItemStatus;
  statusLabel: string;
  city: string;
  province: string;
  locationText: string;
  foundDate: string;
  createdAt: string;
  primaryImageUrl: string | null;
  ownerUsername: string;
  ownerDisplayName: string;
}

export interface ItemDetail {
  id: number;
  title: string;
  description: string;
  category: string;
  categoryLabel: string;
  status: ItemStatus;
  statusLabel: string;
  locationText: string;
  city: string;
  province: string;
  foundDate: string;
  latitude: number | null;
  longitude: number | null;
  createdAt: string;
  updatedAt: string;
  images: ItemImage[];
  owner: PublicUser;
}

export interface ItemFormData {
  title: string;
  description: string;
  category: string;
  locationText: string;
  city: string;
  province: string;
  foundDate: string;
  latitude: number | null;
  longitude: number | null;
}

export interface ItemSearchParams {
  keyword?: string | null;
  category?: string | null;
  city?: string | null;
  province?: string | null;
  status?: string | null;
  page?: number;
  size?: number;
  sort?: string;
}
