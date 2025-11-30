import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  GoogleAuthProvider, 
  FacebookAuthProvider, 
  TwitterAuthProvider, 
  signInWithPopup, 
  signOut,
  onAuthStateChanged,
  User,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  addDoc, 
  query, 
  where, 
  orderBy, 
  limit, 
  getDocs,
  increment,
  arrayUnion,
  arrayRemove,
  deleteDoc,
  serverTimestamp
} from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { UserProfile, Post, Hashtag, Comment } from '../types';

// Safe environment variable access
const getEnv = (key: string) => {
  if (typeof process !== 'undefined' && process.env && process.env[key]) return process.env[key];
  if (typeof import.meta !== 'undefined' && (import.meta as any).env && (import.meta as any).env[key]) return (import.meta as any).env[key];
  return undefined;
};

const apiKey = getEnv('FIREBASE_API_KEY') || "AIzaSyDummyKey";
const isDemo = apiKey === "AIzaSyDummyKey";

const firebaseConfig = {
  apiKey: apiKey,
  authDomain: getEnv('AUTH_DOMAIN') || "schoolvoice.firebaseapp.com",
  projectId: getEnv('PROJECT_ID') || "schoolvoice",
  storageBucket: getEnv('STORAGE_BUCKET') || "schoolvoice.appspot.com",
  messagingSenderId: getEnv('MESSAGING_SENDER_ID') || "123456789",
  appId: getEnv('APP_ID') || "1:123456789:web:abcdef"
};

// Initialize Firebase only if not in demo mode (or try to init to see if it works)
let app, auth: any, db: any, storage: any;

if (!isDemo) {
  try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    storage = getStorage(app);
  } catch (e) {
    console.error("Firebase init failed, falling back to demo mode", e);
  }
}

export { auth, db, storage };

// --- MOCK HELPERS (Local Storage) ---
const STORAGE_KEY_USERS = 'sv_mock_users';
const STORAGE_KEY_POSTS = 'sv_mock_posts';
const STORAGE_KEY_HASHTAGS = 'sv_mock_hashtags';
const STORAGE_KEY_SESSION = 'sv_mock_session';

const getMockData = (key: string) => {
  const d = localStorage.getItem(key);
  return d ? JSON.parse(d) : [];
};
const setMockData = (key: string, data: any) => localStorage.setItem(key, JSON.stringify(data));

// --- Auth Services ---

const getEmailFromUsername = (username: string) => {
  const cleanName = username.trim().toLowerCase().replace(/\s+/g, '.');
  return `${cleanName}@schoolvoice.local`;
};

// Wrapper for auth state changes to support Mock Mode
export const subscribeToAuthChanges = (callback: (user: User | null) => void) => {
  if (isDemo) {
    // Check local storage for session
    const session = localStorage.getItem(STORAGE_KEY_SESSION);
    if (session) {
      callback(JSON.parse(session) as User);
    } else {
      callback(null);
    }
    // Simple mock event listener mechanism could be added here if needed for multi-tab
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
};

export const registerWithUsername = async (username: string, password: string) => {
  if (isDemo) {
    // Mock Registration
    const users = getMockData(STORAGE_KEY_USERS);
    if (users.find((u: any) => u.displayName === username)) {
       throw { code: 'auth/email-already-in-use', message: 'Username taken (Demo)' };
    }
    
    const newUser = {
      uid: `mock_${Date.now()}`,
      displayName: username,
      email: getEmailFromUsername(username),
      photoURL: `https://ui-avatars.com/api/?name=${username}&background=random&color=fff`,
      emailVerified: true,
      isAnonymous: false,
      metadata: {},
      providerData: []
    };
    
    users.push({ ...newUser, password }); // Insecure, but it's a mock
    setMockData(STORAGE_KEY_USERS, users);
    
    // Auto login
    localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(newUser));
    
    // Create Profile
    const profile: UserProfile = {
      uid: newUser.uid,
      displayName: username,
      photoURL: newUser.photoURL,
      createdAt: Date.now()
    };
    const profiles = getMockData('sv_mock_profiles') || [];
    profiles.push(profile);
    setMockData('sv_mock_profiles', profiles);

    // Trigger reload to update UI
    window.location.reload(); 
    return newUser as unknown as User;
  }

  const email = getEmailFromUsername(username);
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  const user = userCredential.user;
  const photoURL = `https://ui-avatars.com/api/?name=${username}&background=random&color=fff`;

  await updateProfile(user, { displayName: username, photoURL });

  const newUser: UserProfile = {
    uid: user.uid,
    displayName: username,
    photoURL: photoURL,
    createdAt: Date.now(),
  };
  await setDoc(doc(db, 'users', user.uid), newUser);

  return user;
};

export const loginWithUsername = async (username: string, password: string) => {
  if (isDemo) {
    const users = getMockData(STORAGE_KEY_USERS);
    const valid = users.find((u: any) => u.displayName === username && u.password === password);
    if (valid) {
      const { password, ...safeUser } = valid;
      localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(safeUser));
      window.location.reload();
      return { user: safeUser };
    }
    throw { code: 'auth/wrong-password', message: 'Invalid credentials (Demo)' };
  }

  const email = getEmailFromUsername(username);
  return await signInWithEmailAndPassword(auth, email, password);
};

export const logOut = async () => {
  if (isDemo) {
    localStorage.removeItem(STORAGE_KEY_SESSION);
    window.location.reload();
    return;
  }
  await signOut(auth);
};

export const createUserProfile = async (user: User) => {
  if (isDemo) return; // Handled in register
  const userRef = doc(db, 'users', user.uid);
  const snap = await getDoc(userRef);
  if (!snap.exists()) {
    const newUser: UserProfile = {
      uid: user.uid,
      displayName: user.displayName || 'Student',
      photoURL: user.photoURL || 'https://picsum.photos/200',
      createdAt: Date.now(),
    };
    await setDoc(userRef, newUser);
  }
};

// --- Storage Services ---

export const uploadImage = async (file: File, path: string): Promise<string> => {
  if (isDemo) {
    // Fake upload, return a dummy image or object URL
    // Note: Object URL persists only for session, but good enough for demo
    return new Promise((resolve) => {
        setTimeout(() => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.readAsDataURL(file);
        }, 500);
    });
  }
  const storageRef = ref(storage, `${path}/${Date.now()}_${file.name}`);
  const snapshot = await uploadBytes(storageRef, file);
  return getDownloadURL(snapshot.ref);
};

// --- Firestore Services ---

export const getUserProfile = async (uid: string): Promise<UserProfile | null> => {
  if (isDemo) {
     const profiles = getMockData('sv_mock_profiles') || [];
     return profiles.find((p: any) => p.uid === uid) || null;
  }
  const ref = doc(db, 'users', uid);
  const snap = await getDoc(ref);
  return snap.exists() ? (snap.data() as UserProfile) : null;
};

export const updateUserProfile = async (uid: string, data: Partial<UserProfile>) => {
  if (isDemo) {
    const profiles = getMockData('sv_mock_profiles') || [];
    const idx = profiles.findIndex((p: any) => p.uid === uid);
    if (idx !== -1) {
      profiles[idx] = { ...profiles[idx], ...data };
      setMockData('sv_mock_profiles', profiles);
    }
    return;
  }
  const ref = doc(db, 'users', uid);
  await updateDoc(ref, data);
};

// Hashtags
export const createHashtag = async (tagName: string, schoolName: string, uid: string) => {
  const slug = tagName.toLowerCase().replace(/\s+/g, '');
  const id = slug;
  
  if (isDemo) {
    const tags = getMockData(STORAGE_KEY_HASHTAGS);
    let existing = tags.find((t: any) => t.id === id);
    if (existing) return existing;
    
    const newTag: Hashtag = {
      id, tagName, slug, schoolId: schoolName, creatorUid: uid,
      createdAt: Date.now(), followersCount: 0, postsCount: 0
    };
    tags.push(newTag);
    setMockData(STORAGE_KEY_HASHTAGS, tags);
    return newTag;
  }

  const tagRef = doc(db, 'hashtags', id);
  const snap = await getDoc(tagRef);
  if (snap.exists()) {
    return snap.data() as Hashtag;
  }

  const newTag: Hashtag = {
    id, tagName, slug, schoolId: schoolName, creatorUid: uid,
    createdAt: Date.now(), followersCount: 0, postsCount: 0
  };

  await setDoc(tagRef, newTag);
  return newTag;
};

export const searchHashtags = async (term: string) => {
  if (isDemo) {
     const tags = getMockData(STORAGE_KEY_HASHTAGS);
     return tags.filter((t: any) => t.slug.includes(term.toLowerCase())).slice(0, 10);
  }
  const q = query(
    collection(db, 'hashtags'),
    where('slug', '>=', term.toLowerCase()),
    where('slug', '<=', term.toLowerCase() + '\uf8ff'),
    limit(10)
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => d.data() as Hashtag);
};

export const getTrendingHashtags = async () => {
  if (isDemo) {
    const tags = getMockData(STORAGE_KEY_HASHTAGS);
    return tags.sort((a: any, b: any) => b.postsCount - a.postsCount).slice(0, 5);
  }
  const q = query(collection(db, 'hashtags'), orderBy('postsCount', 'desc'), limit(5));
  const snap = await getDocs(q);
  return snap.docs.map(d => d.data() as Hashtag);
};

export const followHashtag = async (uid: string, tagId: string) => {
  if (isDemo) {
    const follows = getMockData('sv_mock_follows');
    follows.push({ userUid: uid, tagId, createdAt: Date.now() });
    setMockData('sv_mock_follows', follows);
    
    const tags = getMockData(STORAGE_KEY_HASHTAGS);
    const t = tags.find((x: any) => x.id === tagId);
    if(t) { t.followersCount++; setMockData(STORAGE_KEY_HASHTAGS, tags); }
    return;
  }
  const followRef = doc(db, 'follows', `${uid}_hashtag_${tagId}`);
  await setDoc(followRef, { userUid: uid, tagId, createdAt: Date.now() });
  await updateDoc(doc(db, 'hashtags', tagId), { followersCount: increment(1) });
};

export const unfollowHashtag = async (uid: string, tagId: string) => {
  if (isDemo) {
    let follows = getMockData('sv_mock_follows');
    follows = follows.filter((f: any) => !(f.userUid === uid && f.tagId === tagId));
    setMockData('sv_mock_follows', follows);
    
    const tags = getMockData(STORAGE_KEY_HASHTAGS);
    const t = tags.find((x: any) => x.id === tagId);
    if(t) { t.followersCount = Math.max(0, t.followersCount - 1); setMockData(STORAGE_KEY_HASHTAGS, tags); }
    return;
  }
  const followRef = doc(db, 'follows', `${uid}_hashtag_${tagId}`);
  await deleteDoc(followRef);
  await updateDoc(doc(db, 'hashtags', tagId), { followersCount: increment(-1) });
};

export const checkIsFollowing = async (uid: string, tagId: string) => {
  if (isDemo) {
    const follows = getMockData('sv_mock_follows');
    return !!follows.find((f: any) => f.userUid === uid && f.tagId === tagId);
  }
  const followRef = doc(db, 'follows', `${uid}_hashtag_${tagId}`);
  const snap = await getDoc(followRef);
  return snap.exists();
};

// Posts
export const createPost = async (uid: string, text: string, images: string[], hashtag: Hashtag, userInfo: UserProfile) => {
  const postData: Omit<Post, 'id'> = {
    authorUid: uid,
    authorName: userInfo.displayName,
    authorPhotoURL: userInfo.photoURL,
    text,
    images,
    hashtagId: hashtag.id,
    hashtagName: hashtag.tagName,
    createdAt: Date.now(),
    likesCount: 0,
    commentsCount: 0,
    likedBy: []
  };

  if (isDemo) {
    const posts = getMockData(STORAGE_KEY_POSTS);
    const newPost = { id: `mock_post_${Date.now()}`, ...postData };
    posts.unshift(newPost);
    setMockData(STORAGE_KEY_POSTS, posts);

    const tags = getMockData(STORAGE_KEY_HASHTAGS);
    const t = tags.find((x: any) => x.id === hashtag.id);
    if(t) { t.postsCount++; setMockData(STORAGE_KEY_HASHTAGS, tags); }
    return newPost;
  }

  const docRef = await addDoc(collection(db, 'posts'), postData);
  await updateDoc(doc(db, 'hashtags', hashtag.id), { postsCount: increment(1) });
  return { id: docRef.id, ...postData };
};

export const getPostsByHashtag = async (tagId: string) => {
  if (isDemo) {
    const posts = getMockData(STORAGE_KEY_POSTS);
    return posts.filter((p: any) => p.hashtagId === tagId);
  }
  const q = query(collection(db, 'posts'), where('hashtagId', '==', tagId), orderBy('createdAt', 'desc'), limit(20));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as Post));
};

export const getFeedPosts = async (uid: string) => {
  if (isDemo) {
    return getMockData(STORAGE_KEY_POSTS).slice(0, 20);
  }
  // Simplified feed logic
  const q = query(collection(db, 'posts'), orderBy('createdAt', 'desc'), limit(20));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as Post));
};

export const toggleLikePost = async (postId: string, uid: string, isLiked: boolean) => {
  if (isDemo) {
    const posts = getMockData(STORAGE_KEY_POSTS);
    const post = posts.find((p: any) => p.id === postId);
    if (post) {
      if (isLiked) {
        post.likesCount--;
        post.likedBy = post.likedBy.filter((id: string) => id !== uid);
      } else {
        post.likesCount++;
        if (!post.likedBy) post.likedBy = [];
        post.likedBy.push(uid);
      }
      setMockData(STORAGE_KEY_POSTS, posts);
    }
    return;
  }
  const postRef = doc(db, 'posts', postId);
  if (isLiked) {
    await updateDoc(postRef, { likesCount: increment(-1), likedBy: arrayRemove(uid) });
  } else {
    await updateDoc(postRef, { likesCount: increment(1), likedBy: arrayUnion(uid) });
  }
};

export const deletePost = async (postId: string) => {
    if (isDemo) {
        let posts = getMockData(STORAGE_KEY_POSTS);
        posts = posts.filter((p: any) => p.id !== postId);
        setMockData(STORAGE_KEY_POSTS, posts);
        return;
    }
    await deleteDoc(doc(db, 'posts', postId));
};

export const addComment = async (postId: string, uid: string, userInfo: UserProfile, text: string) => {
    if (isDemo) {
        const comments = getMockData(`sv_mock_comments_${postId}`) || [];
        comments.push({
            id: `cmt_${Date.now()}`, postId, authorUid: uid, 
            authorName: userInfo.displayName, authorPhotoURL: userInfo.photoURL,
            text, createdAt: Date.now()
        });
        setMockData(`sv_mock_comments_${postId}`, comments);
        return;
    }
    await addDoc(collection(db, 'comments'), {
        postId, authorUid: uid, authorName: userInfo.displayName,
        authorPhotoURL: userInfo.photoURL, text, createdAt: Date.now()
    });
    await updateDoc(doc(db, 'posts', postId), { commentsCount: increment(1) });
};

export const getComments = async (postId: string) => {
    if (isDemo) {
        return getMockData(`sv_mock_comments_${postId}`) || [];
    }
    const q = query(collection(db, 'comments'), where('postId', '==', postId), orderBy('createdAt', 'asc'));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as Comment));
};
