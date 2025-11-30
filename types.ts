export interface UserProfile {
  uid: string;
  displayName: string;
  photoURL: string;
  bio?: string;
  schoolId?: string; // Storing school Name for simplicity in this demo
  schoolName?: string;
  createdAt: number;
}

export interface Hashtag {
  id: string;
  tagName: string;
  slug: string; // normalized lowercase
  schoolId?: string;
  creatorUid: string;
  createdAt: number;
  followersCount: number;
  postsCount: number;
}

export interface Post {
  id: string;
  authorUid: string;
  authorName: string; // Denormalized for easier display
  authorPhotoURL: string; // Denormalized
  text: string;
  images: string[];
  hashtagId: string;
  hashtagName: string;
  createdAt: number;
  likesCount: number;
  commentsCount: number;
  likedBy: string[]; // Array of UIDs who liked
}

export interface Comment {
  id: string;
  postId: string;
  authorUid: string;
  authorName: string;
  authorPhotoURL: string;
  text: string;
  createdAt: number;
}

export interface Follow {
  userUid: string;
  tagId: string;
  createdAt: number;
}
