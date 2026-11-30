import { PublicUser } from './user.model';

export type ItemStatus = 'AVAILABLE' | 'IN_RECOVERY' | 'RECOVERED' | 'ARCHIVED';

/** FOUND: alguien lo ha encontrado. LOST: alguien lo ha perdido. */
export type ItemType = 'FOUND' | 'LOST';

export interface ItemImage {
  id: number;
  url: string;
  primary: boolean;
  sortOrder: number;
}

export interface ItemSummary {
  id: number;
  title: string;
  type: ItemType;
  typeLabel: string;
  category: string;
  categoryLabel: string;
  status: ItemStatus;
  statusLabel: string;
  city: string;
  province: string;
  locationText: string;
  /** Fecha en la que se encontró o se perdió. */
  foundDate: string;
  createdAt: string;
  latitude: number | null;
  longitude: number | null;
  primaryImageUrl: string | null;
  ownerUsername: string;
  ownerDisplayName: string;
}

export interface ItemDetail {
  id: number;
  title: string;
  description: string;
  type: ItemType;
  typeLabel: string;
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
  /** Solo al crear; el tipo no se puede cambiar después. */
  type?: ItemType;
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
  type?: ItemType | null;
  category?: string | null;
  city?: string | null;
  province?: string | null;
  status?: string | null;
  lat?: number | null;
  lon?: number | null;
  radiusKm?: number | null;
  /** yyyy-MM-dd */
  fromDate?: string | null;
  page?: number;
  size?: number;
  sort?: string;
}

export type ItemSuggestionSource = 'PUBLISHED' | 'COMMON';

export interface ItemSuggestion {
  text: string;
  source: ItemSuggestionSource;
}
