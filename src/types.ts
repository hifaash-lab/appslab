export interface AppItem {
  id: string;
  name: string;
  icon: string; // Lucide icon name, e.g., 'Globe', 'Smartphone', 'Link'
  description: string;
  category: 'super' | 'simple' | 'link' | 'other';
  url: string;
  order: number;
  createdAt: number;
  updatedAt?: number; // Track last modification time
  tags?: string[]; // Multiple tags representing features/functionalities
  color?: string; // App-specific elegant lighter background color
  ratingSum?: number; // Sum of all ratings
  ratingCount?: number; // Number of reviews/ratings
  averageRating?: number; // Calculated average rating (1 to 5)
  viewCount?: number; // Clicks/views tracker
  createdByEmail?: string; // Track who added the app (for owner restrictions)
  createdByUid?: string; // Track creator's auth UID
  isPublic?: boolean; // Whether unauthenticated public users can view
  assignedToAll?: boolean; // Whether all signed-in users can view
  assignedUserEmails?: string[]; // Array of registered user emails assigned to this app
  conversationUrl?: string; // Optional URL for conversation
  superAdminUsername?: string; // Optional super admin username
  superAdminPassword?: string; // Optional super admin password
}

export interface ReviewItem {
  id: string;
  appId: string;
  userId: string;
  userEmail: string;
  userName: string;
  rating: number; // 1-5 stars
  comment: string;
  createdAt: number;
}

export interface UserAccount {
  id: string; // This will be the same as Firestore doc ID (usually their email or uid)
  uid: string; // Firebase Auth UID
  email: string;
  username?: string; // Optional unique username for alternative login
  name: string;
  role: 'admin' | 'developer' | 'staff';
  password: string; // Stored so admins can view/update password and perform admin operations
  createdAt: number;
}

export interface GlobalSettings {
  officeLogo?: string; // image logo URL or base64 data url
  officeName?: string; // e.g. Office Name
  officeAddress?: string; // e.g. Office Address
  customMessage?: string; // e.g. Integrated Application Ecosystem
  messageTextColor?: string; // e.g. hex or tailwind class
  messageBgColor?: string; // e.g. hex or tailwind class
  primaryColor?: string; // e.g. hex primary brand color
  messageTheme?: string; // e.g. 'plain' | 'aurora' | 'sunset' | 'cyber' | 'emerald' | 'electric' | 'gold' | 'royal'
  disablePublicRatingsReviews?: boolean;
  disablePublicViews?: boolean;
  showSimpleOtherDescriptions?: boolean;
}

export interface ActivityLogItem {
  id: string;
  action: 'create' | 'update' | 'delete';
  appId: string;
  appName: string;
  userEmail: string;
  timestamp: number;
}
