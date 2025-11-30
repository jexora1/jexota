import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import Layout from '../components/Layout';
import PostCard from '../components/PostCard';
import { useAuth } from '../services/authContext';
import { getPostsByHashtag, followHashtag, unfollowHashtag, checkIsFollowing, searchHashtags } from '../services/firebase';
import { Post, Hashtag } from '../types';

const HashtagPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [tagData, setTagData] = useState<Hashtag | null>(null);
  const [following, setFollowing] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      if (!id) return;
      setLoading(true);
      
      // Fetch Tag Metadata (Mocking lookup by search since we don't have getTagById directly exported cleanly)
      // In prod, use getDoc(doc(db, 'hashtags', id))
      // Here using a search hack or assume id is correct
      const fetchedPosts = await getPostsByHashtag(id);
      setPosts(fetchedPosts);

      if (user) {
        const isFollow = await checkIsFollowing(user.uid, id);
        setFollowing(isFollow);
      }
      
      // Mock tag data update from first post or generic if empty
      if (fetchedPosts.length > 0) {
        setTagData({
            id: id,
            tagName: fetchedPosts[0].hashtagName,
            slug: id,
            creatorUid: '',
            createdAt: 0,
            followersCount: 0, // Would need real fetch
            postsCount: fetchedPosts.length
        } as Hashtag);
      } else {
         setTagData({ id: id, tagName: id, slug: id } as any);
      }
      setLoading(false);
    };
    init();
  }, [id, user]);

  const toggleFollow = async () => {
    if (!user || !id) return;
    if (following) {
      await unfollowHashtag(user.uid, id);
    } else {
      await followHashtag(user.uid, id);
    }
    setFollowing(!following);
  };

  if (loading) return <Layout><div>Loading...</div></Layout>;

  return (
    <Layout>
      <div className="bg-brand-600 rounded-xl p-8 text-center text-white mb-8 shadow-lg shadow-brand-500/40 relative overflow-hidden">
        <div className="relative z-10">
          <h1 className="text-3xl font-extrabold mb-2">#{tagData?.tagName || id}</h1>
          <p className="opacity-80 mb-6">{posts.length} Posts</p>
          <button 
            onClick={toggleFollow}
            className={`px-8 py-2 rounded-full font-bold transition-all shadow-md ${
              following 
                ? 'bg-white text-brand-600 hover:bg-gray-100' 
                : 'bg-gray-900 text-white hover:bg-gray-800'
            }`}
          >
            {following ? 'Following' : 'Follow'}
          </button>
        </div>
        {/* Decorative circle */}
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-white opacity-10 rounded-full"></div>
        <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-white opacity-10 rounded-full"></div>
      </div>

      <div className="space-y-6">
        {posts.length > 0 ? (
          posts.map(post => (
             <PostCard key={post.id} post={post} />
          ))
        ) : (
          <div className="text-center py-10 text-gray-500">
            No posts here yet. Be the first to post!
          </div>
        )}
      </div>
    </Layout>
  );
};

export default HashtagPage;
